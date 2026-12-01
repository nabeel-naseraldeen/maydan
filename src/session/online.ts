import { createGame, type GameState, type Seat } from '../game';
import type { Bank } from '../content/bank';
import { recentlySeen } from '../content/seen';
import { HostEngine, type Intent } from './host';
import type { NetMessage, RoomBackend, RoomChannel } from '../net/types';

/** How long the host may be gone before the guest is told the match is paused. */
export const HOST_GRACE_MS = 5000;

export interface OnlineSnapshot {
  state: GameState | null;
  version: number;
  seat: Seat;
  code: string;
  opponentConnected: boolean;
  paused: boolean;
  error: string | null;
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
      });
    } catch {
      this.set({ error: 'connect' });
      return;
    }
    if (this.closed) return this.channel.close();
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
    }
  }

  send(seat: Seat, intent: Intent): void {
    if (seat !== this.snap.seat || this.snap.paused) return;
    if (this.engine) this.engine.intent(0, intent);
    else this.channel?.send({ t: 'intent', intent });
  }

  close(): void {
    this.closed = true;
    if (this.pauseTimer) clearTimeout(this.pauseTimer);
    this.engine?.dispose();
    this.channel?.close();
    this.listeners.clear();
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
      if (this.bestRtt === Infinity) this.offset = m.sentAt - Date.now() + 1000;
    } else if (m.t === 'pong') {
      const rtt = Date.now() - m.at;
      if (rtt < this.bestRtt) {
        this.bestRtt = rtt;
        // hostAt was read somewhere between our send and receive: hostAt - at is an
        // upper bound of the offset, so the guest's countdown can only run short, never long.
        this.offset = m.hostAt - m.at;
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
