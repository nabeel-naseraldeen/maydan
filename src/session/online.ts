import { createGame, type GameState, type Seat } from '../game';
import type { Bank } from '../content/bank';
import { recentlySeen } from '../content/seen';
import { HostEngine, type Intent } from './host';
import type { NetMessage, RoomBackend, RoomChannel } from '../net/types';
import { cleanText, MAX_EMOJI, MAX_LABEL, parsePackKey } from './voicePack';
import { packClip } from './voicePackStore';
import { voiceLine } from './voiceLines';

/** How long the host may be gone before the guest is told the match is paused. */
export const HOST_GRACE_MS = 5000;
/** How long the guest waits for the host to reflect a move before sending it again. */
export const RESEND_MS = 1500;
export const MAX_RESENDS = 5;
/** Quick reactions a player can send, and how often. */
export const REACTIONS = ['👏', '😂', '😮', '🔥', '😢', '🤔'] as const;
export const REACTION_GAP_MS = 1000;
/** Voice lines last up to ~3 s, so they are spaced further apart. */
export const VOICE_GAP_MS = 2500;

/** An emoji reaction, a voice line key (`v:<id>`) or a voice pack key (`p:<pack>/<clip>`). */
export function isReaction(key: string): boolean {
  return (
    (REACTIONS as readonly string[]).includes(key) ||
    voiceLine(key) !== null ||
    parsePackKey(key) !== null
  );
}

export interface Reaction {
  seat: Seat;
  emoji: string;
  id: number;
  /** Pack clips only: what the bubble shows, so players without the pack see it too. */
  icon?: string;
  label?: string;
}

export interface OnlineSnapshot {
  state: GameState | null;
  version: number;
  seat: Seat;
  code: string;
  opponentConnected: boolean;
  paused: boolean;
  /** The error that stopped the connection, if any. */
  error: unknown;
}

/**
 * One device's side of an online room. The host (seat 0) runs the HostEngine and is the
 * single source of truth; the guest (seat 1) sends intents and renders the host's state.
 */
export class OnlineController {
  private channel: RoomChannel | null = null;
  private engine: HostEngine | null = null;
  private guestSeen = new Set<string>();
  private listeners = new Set<(s: OnlineSnapshot) => void>();
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  /** Estimated host clock minus local clock (guest only); never under-estimates host time. */
  private offset = 0;
  private bestRtt = Infinity;
  /** Best estimate of host clock minus local clock (midpoint of the fastest ping). */
  private midOffset = 0;
  private reactionListeners = new Set<(r: Reaction) => void>();
  private lastReaction = 0;
  private reactionId = 0;
  /** Guest move not yet reflected in a newer host state. */
  private pending: { intent: Intent; version: number; tries: number } | null = null;
  private resendTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private onVisible = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') this.resync();
  };
  snap: OnlineSnapshot;

  constructor(
    private readonly backend: RoomBackend,
    code: string,
    seat: Seat,
    state: GameState | null,
    version: number,
    private readonly opts: { bank: Bank; name: string },
  ) {
    this.snap = {
      state,
      version,
      seat,
      code,
      opponentConnected: false,
      paused: false,
      error: null,
    };
  }

  subscribe(fn: (s: OnlineSnapshot) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  hostNow = (): number => Date.now() + (this.snap.seat === 0 ? 0 : this.offset);

  async start(): Promise<void> {
    const { seat, code } = this.snap;
    try {
      this.channel = await this.backend.connect(code, seat, {
        onMessage: (m) => this.onMessage(m),
        onPresence: (seats) => this.onPresence(seats),
        onReady: () => this.resync(),
      });
    } catch (err) {
      this.set({ error: err ?? new Error('connect failed') });
      return;
    }
    if (this.closed) return this.channel.close();
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', this.onVisible);
    if (seat === 0) {
      const initial = this.snap.state ?? createGame(this.opts.bank.categories.map((c) => c.id));
      this.engine = new HostEngine(initial, {
        bank: this.opts.bank,
        seen: () => new Set([...recentlySeen(), ...this.guestSeen]),
      });
      this.engine.subscribe((s) => this.publish(s));
      // (Re)start timers and announce the current state.
      this.engine.load(initial);
    } else {
      this.hello();
      // keep refining the clock estimate used for buzzer timing
      this.pingTimer = setInterval(() => this.channel?.send({ t: 'ping', at: Date.now() }), 5000);
    }
  }

  /** Host-clock time used to order buzzer answers fairly. */
  fairNow = (): number => Date.now() + (this.snap.seat === 0 ? 0 : this.midOffset);

  subscribeReactions(fn: (r: Reaction) => void): () => void {
    this.reactionListeners.add(fn);
    return () => this.reactionListeners.delete(fn);
  }

  /** Send a quick reaction (at most one per REACTION_GAP_MS); returns false if rate-limited. */
  react(emoji: string): boolean {
    if (!isReaction(emoji)) return false;
    const clip = parsePackKey(emoji) ? packClip(emoji) : null;
    if (parsePackKey(emoji) && !clip) return false;
    const now = Date.now();
    const gap = voiceLine(emoji) || clip ? VOICE_GAP_MS : REACTION_GAP_MS;
    if (now - this.lastReaction < gap) return false;
    this.lastReaction = now;
    const meta = clip ? { icon: clip.emoji, label: clip.label } : {};
    this.channel?.send({ t: 'react', seat: this.snap.seat, emoji, ...meta });
    this.showReaction(this.snap.seat, emoji, meta);
    return true;
  }

  private showReaction(seat: Seat, emoji: string, meta: { icon?: string; label?: string } = {}) {
    const r: Reaction = { seat, emoji, id: ++this.reactionId, ...meta };
    for (const fn of this.reactionListeners) fn(r);
  }

  send(seat: Seat, intent: Intent): void {
    if (seat !== this.snap.seat || this.snap.paused) return;
    if (intent.type === 'answer') intent = { ...intent, at: this.fairNow() };
    if (this.engine) {
      this.engine.intent(0, intent);
      return;
    }
    this.pending = { intent, version: this.snap.version, tries: 0 };
    this.channel?.send({ t: 'intent', intent });
    this.scheduleResend();
  }

  /** Re-send the guest's move until a newer host state shows it was received. */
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
      this.channel?.send({ t: 'intent', intent: p.intent });
      this.scheduleResend();
    }, RESEND_MS);
  }

  /** After a suspend or reconnect: the guest asks for the latest state, the host re-announces it. */
  resync(): void {
    if (this.closed) return;
    if (this.engine) {
      const { state, version } = this.snap;
      if (state) this.channel?.send({ t: 'state', state, version, sentAt: Date.now() });
    } else {
      this.hello();
    }
  }

  close(): void {
    this.closed = true;
    if (this.pauseTimer) clearTimeout(this.pauseTimer);
    if (this.resendTimer) clearTimeout(this.resendTimer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (typeof document !== 'undefined')
      document.removeEventListener('visibilitychange', this.onVisible);
    this.engine?.dispose();
    this.channel?.close();
    this.listeners.clear();
    this.reactionListeners.clear();
  }

  private set(patch: Partial<OnlineSnapshot>) {
    this.snap = { ...this.snap, ...patch };
    for (const fn of this.listeners) fn(this.snap);
  }

  private hello() {
    this.channel?.send({ t: 'hello', name: this.opts.name, seen: recentlySeen() });
    this.channel?.send({ t: 'ping', at: Date.now() });
  }

  /** Host: broadcast and persist every new state with an increasing version. */
  private publish(state: GameState) {
    const version = this.snap.version + 1;
    this.set({ state, version });
    this.channel?.send({ t: 'state', state, version, sentAt: Date.now() });
    this.backend.saveSnapshot(this.snap.code, state, version).catch(() => {
      // a later snapshot will carry the progress
    });
  }

  private onMessage(m: NetMessage) {
    if (m.t === 'react') {
      const other: Seat = this.snap.seat === 0 ? 1 : 0;
      if (typeof m.emoji !== 'string' || !isReaction(m.emoji)) return;
      if (parsePackKey(m.emoji)) {
        const icon = cleanText(m.icon, MAX_EMOJI);
        const label = cleanText(m.label, MAX_LABEL);
        if (!icon || !label) return;
        this.showReaction(other, m.emoji, { icon, label });
      } else this.showReaction(other, m.emoji);
      return;
    }
    if (this.engine) {
      // host side
      switch (m.t) {
        case 'intent':
          this.engine.intent(1, m.intent);
          break;
        case 'hello':
          this.guestSeen = new Set(m.seen);
          if (!this.engine.intent(1, { type: 'setName', name: m.name || 'اللاعب الثاني' })) {
            this.publish(this.engine.state);
          }
          break;
        case 'ping':
          this.channel?.send({ t: 'pong', at: m.at, hostAt: Date.now() });
          break;
      }
      return;
    }
    // guest side
    if (m.t === 'state') {
      if (m.version > this.snap.version) this.set({ state: m.state, version: m.version });
      if (this.pending && m.version > this.pending.version) {
        this.pending = null;
        if (this.resendTimer) clearTimeout(this.resendTimer);
        this.resendTimer = null;
      }
      if (this.bestRtt === Infinity) this.offset = m.sentAt - Date.now() + 1000;
    } else if (m.t === 'pong') {
      const rtt = Date.now() - m.at;
      if (rtt < this.bestRtt) {
        this.bestRtt = rtt;
        // hostAt was read somewhere between our send and receive: hostAt - at is an
        // upper bound of the offset, so the guest's countdown can only run short, never long.
        this.offset = m.hostAt - m.at;
        this.midOffset = m.hostAt - (m.at + rtt / 2);
      }
    }
  }

  private onPresence(seats: Seat[]) {
    const other: Seat = this.snap.seat === 0 ? 1 : 0;
    const connected = seats.includes(other);
    const wasConnected = this.snap.opponentConnected;
    this.set({ opponentConnected: connected });
    if (this.snap.seat !== 1) return;
    if (connected) {
      if (this.pauseTimer) clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
      if (this.snap.paused || !wasConnected) {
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

/** The room this device last played in, for offering a rejoin. */
export interface SavedRoom {
  code: string;
  at: number;
}
const ROOM_KEY = 'maydan.room';
const DAY = 24 * 60 * 60 * 1000;

export function saveRoom(code: string): void {
  try {
    localStorage.setItem(ROOM_KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    // ignore
  }
}

export function savedRoom(): SavedRoom | null {
  try {
    const r = JSON.parse(localStorage.getItem(ROOM_KEY) ?? 'null') as SavedRoom | null;
    return r && typeof r.code === 'string' && typeof r.at === 'number' ? r : null;
  } catch {
    return null;
  }
}

export function forgetRoom(): void {
  try {
    localStorage.removeItem(ROOM_KEY);
  } catch {
    // ignore
  }
}

export const roomLikelyExpired = (r: SavedRoom, now = Date.now()) => now - r.at > DAY;
