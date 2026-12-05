import type { Seat } from '../game';
import {
  newLobby,
  viewFor,
  type HandIntent,
  type HandState,
  type HandView,
  type RejectReason,
} from '../hand';
import type { NetMessage, RoomBackend, RoomChannel } from '../net/types';
import { HandHostEngine, type HandHostOptions } from './handHost';
import { HOST_GRACE_MS, MAX_RESENDS, RESEND_MS } from './online';
import { ReactionHub, type Reaction } from './reactions';

export interface HandSnapshot {
  view: HandView | null;
  version: number;
  seat: Seat;
  code: string;
  opponentConnected: boolean;
  paused: boolean;
  /** The host lost the full match (new device or cleared data). */
  lost: boolean;
  /** The last move the rules rejected, shown to the player. */
  reject: { reason: RejectReason; id: number } | null;
  error: unknown;
}

const STORE_PREFIX = 'maydan.hand.';

/** The host keeps the full match on its own device; it never goes to the server. */
export function saveFullState(code: string, state: HandState, version: number): void {
  try {
    localStorage.setItem(STORE_PREFIX + code, JSON.stringify({ state, version }));
  } catch {
    // storage full or blocked: the match still runs, it just cannot resume
  }
}

export function loadFullState(code: string): { state: HandState; version: number } | null {
  try {
    const raw = localStorage.getItem(STORE_PREFIX + code);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v?.state?.game === 'hand' ? v : null;
  } catch {
    return null;
  }
}

/**
 * One device's side of a Saudi Hand room. The host (seat 0) runs the match and
 * sends the guest only the guest's view; the guest sends moves.
 */
export class HandOnlineController {
  private channel: RoomChannel | null = null;
  private engine: HandHostEngine | null = null;
  private listeners = new Set<(s: HandSnapshot) => void>();
  private closed = false;
  private offset = 0;
  private bestRtt = Infinity;
  /** Increasing across reloads, so the host never mistakes a new move for a resend. */
  private nextIntent = Date.now() * 1000;
  private lastGuestIntent = 0;
  private rejectId = 0;
  private pending: { id: number; intent: HandIntent; version: number; tries: number } | null = null;
  private resendTimer: ReturnType<typeof setTimeout> | null = null;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reactions = new ReactionHub(
    () => this.snap.seat,
    (m) => this.channel?.send(m),
  );
  snap: HandSnapshot;

  constructor(
    private readonly backend: RoomBackend,
    code: string,
    seat: Seat,
    view: HandView | null,
    version: number,
    private readonly opts: { name: string; host?: HandHostOptions },
  ) {
    this.snap = {
      view: seat === 1 ? view : null,
      version,
      seat,
      code,
      opponentConnected: false,
      paused: false,
      lost: false,
      reject: null,
      error: null,
    };
    if (seat === 0) {
      const saved = loadFullState(code);
      if (saved) {
        this.engine = new HandHostEngine(saved.state, opts.host);
        this.snap = { ...this.snap, version: Math.max(version, saved.version) };
      } else {
        const lobby = newLobby([opts.name, '']);
        this.engine = new HandHostEngine(lobby, opts.host);
        // a match was under way but this device no longer has it
        if (view && view.phase !== 'lobby') {
          this.engine.load({ ...lobby, names: view.names, phase: 'ended', totals: view.totals });
          this.snap = { ...this.snap, lost: true };
        }
      }
      this.snap = { ...this.snap, view: viewFor(this.engine.state, 0) };
    }
  }

  subscribe(fn: (s: HandSnapshot) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  subscribeReactions(fn: (r: Reaction) => void): () => void {
    return this.reactions.subscribe(fn);
  }

  react(emoji: string): boolean {
    return this.reactions.react(emoji);
  }

  hostNow = (): number => Date.now() + (this.snap.seat === 0 ? 0 : this.offset);

  async start(): Promise<void> {
    try {
      this.channel = await this.backend.connect(this.snap.code, this.snap.seat, {
        onMessage: (m) => this.onMessage(m),
        onPresence: (seats) => this.onPresence(seats),
        onReady: () => this.resync(),
      });
    } catch (err) {
      this.set({ error: err ?? new Error('connect failed') });
      return;
    }
    if (this.closed) return this.channel.close();
    if (this.engine) {
      this.engine.subscribe((s) => this.publish(s));
      this.engine.load(this.engine.state);
      if (this.snap.lost) this.channel.send({ t: 'handLost' });
      else this.publish(this.engine.state);
    } else {
      this.hello();
      this.pingTimer = setInterval(() => this.channel?.send({ t: 'ping', at: Date.now() }), 5000);
    }
  }

  /** Make a move for this device's seat. */
  send(intent: HandIntent): void {
    if (this.snap.paused) return;
    if (this.engine) {
      const reason = this.engine.intent(0, intent);
      if (reason) this.set({ reject: { reason, id: ++this.rejectId } });
      return;
    }
    const id = this.nextIntent++;
    this.pending = { id, intent, version: this.snap.version, tries: 0 };
    this.channel?.send({ t: 'handIntent', id, intent });
    this.scheduleResend();
  }

  /** Host only: start over after the full match was lost. */
  newMatch(): void {
    if (!this.engine) return;
    this.set({ lost: false });
    this.engine.restart();
  }

  resync(): void {
    if (this.closed) return;
    if (this.engine) {
      if (this.snap.lost) this.channel?.send({ t: 'handLost' });
      else this.sendView();
    } else this.hello();
  }

  close(): void {
    this.closed = true;
    for (const t of [this.resendTimer, this.pauseTimer]) if (t) clearTimeout(t);
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.engine?.dispose();
    this.channel?.close();
    this.listeners.clear();
    this.reactions.clear();
  }

  private set(patch: Partial<HandSnapshot>) {
    this.snap = { ...this.snap, ...patch };
    for (const fn of this.listeners) fn(this.snap);
  }

  private hello() {
    this.channel?.send({ t: 'handHello', name: this.opts.name });
    this.channel?.send({ t: 'ping', at: Date.now() });
  }

  /** Host: every new state gets a version; the guest's view goes out and to the server. */
  private publish(state: HandState) {
    const version = this.snap.version + 1;
    saveFullState(this.snap.code, state, version);
    this.set({ view: viewFor(state, 0), version });
    this.sendView();
    this.backend.saveSnapshot(this.snap.code, viewFor(state, 1), version).catch(() => {
      // a later snapshot will carry the progress
    });
  }

  private sendView() {
    if (!this.engine) return;
    this.channel?.send({
      t: 'handView',
      view: viewFor(this.engine.state, 1),
      version: this.snap.version,
      sentAt: Date.now(),
    });
  }

  private scheduleResend() {
    if (this.resendTimer) clearTimeout(this.resendTimer);
    this.resendTimer = setTimeout(() => {
      this.resendTimer = null;
      const p = this.pending;
      if (!p || this.closed) return;
      if (p.tries >= MAX_RESENDS) {
        this.pending = null;
        return;
      }
      p.tries++;
      this.channel?.send({ t: 'handIntent', id: p.id, intent: p.intent });
      this.scheduleResend();
    }, RESEND_MS);
  }

  private clearPending() {
    this.pending = null;
    if (this.resendTimer) clearTimeout(this.resendTimer);
    this.resendTimer = null;
  }

  private onMessage(m: NetMessage) {
    if (m.t === 'react') return this.reactions.receive(m);
    if (this.engine) {
      switch (m.t) {
        case 'handHello': {
          const name =
            (typeof m.name === 'string' && m.name.trim().slice(0, 24)) || 'اللاعب الثاني';
          if (this.engine.state.phase === 'lobby') {
            this.engine.start([this.engine.state.names[0], name]);
          } else {
            this.engine.setName(1, name);
            this.resync();
          }
          break;
        }
        case 'handIntent': {
          if (!Number.isInteger(m.id) || !m.intent || typeof m.intent !== 'object') return;
          // a resend of a move already handled: just re-announce the state
          if (m.id <= this.lastGuestIntent) return this.sendView();
          this.lastGuestIntent = m.id;
          const reason = this.engine.intent(1, m.intent);
          if (reason) this.channel?.send({ t: 'handReject', id: m.id, reason });
          break;
        }
        case 'ping':
          this.channel?.send({ t: 'pong', at: m.at, hostAt: Date.now() });
          break;
      }
      return;
    }
    switch (m.t) {
      case 'handView':
        if (m.version > this.snap.version)
          this.set({ view: m.view, version: m.version, lost: false });
        if (this.pending && m.version > this.pending.version) this.clearPending();
        if (this.bestRtt === Infinity) this.offset = m.sentAt - Date.now();
        break;
      case 'handReject':
        if (this.pending?.id === m.id) this.clearPending();
        this.set({ reject: { reason: m.reason, id: ++this.rejectId } });
        break;
      case 'handLost':
        this.set({ lost: true });
        break;
      case 'pong': {
        const rtt = Date.now() - m.at;
        if (rtt < this.bestRtt) {
          this.bestRtt = rtt;
          this.offset = m.hostAt - (m.at + rtt / 2);
        }
        break;
      }
    }
  }

  private onPresence(seats: Seat[]) {
    const other: Seat = this.snap.seat === 0 ? 1 : 0;
    const connected = seats.includes(other);
    const was = this.snap.opponentConnected;
    this.set({ opponentConnected: connected });
    if (this.snap.seat !== 1) return;
    if (connected) {
      if (this.pauseTimer) clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
      if (this.snap.paused || !was) {
        this.set({ paused: false });
        this.hello();
      }
    } else if (!this.pauseTimer && !this.snap.paused) {
      this.pauseTimer = setTimeout(() => {
        this.pauseTimer = null;
        if (!this.snap.opponentConnected) this.set({ paused: true });
      }, HOST_GRACE_MS);
    }
  }
}
