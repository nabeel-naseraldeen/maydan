import type { Seat } from '../game';
import type { NetMessage, RoomBackend, RoomChannel, RoomState } from '../net/types';
import { HOST_GRACE_MS, MAX_RESENDS, RESEND_MS } from './online';
import { ReactionHub, type Reaction } from './reactions';
import { driveBot, type BotBrain } from './botDriver';

/** How long the other player may be gone before the computer plays for them. */
export const STAND_IN_MS = 8000;

/** The parts every card match state and view share. */
export interface CardMatch {
  game: string;
  phase: 'lobby' | 'playing' | 'roundEnd' | 'ended';
  names: [string, string];
  totals: [number, number];
  deadline: number;
}

export type CardStep<S, R> = { ok: true; state: S } | { ok: false; reason: R };

/**
 * One card game for the shared card room: its rules engine, its per-seat view
 * and the names it uses on the wire and in storage.
 */
export interface CardGame<S extends CardMatch, V extends CardMatch, I, R extends string> {
  tag: string;
  /** Realtime message names (Hand keeps its original names). */
  msg: { view: string; intent: string; reject: string; lost: string; hello: string };
  /** localStorage prefix for the host's full match. */
  store: string;
  newLobby(names: [string, string]): S;
  start(s: S, random: () => number, now: number): S;
  apply(s: S, seat: Seat, intent: I, random: () => number, now: number): CardStep<S, R>;
  timeout(s: S, random: () => number, now: number): S;
  nextRound(s: S, random: () => number, now: number): S;
  viewFor(s: S, seat: Seat): V;
  random: () => number;
  /** The computer player, to stand in for a guest who left. */
  bot?: () => BotBrain<S, I>;
  /** Match settings carried by the room's stored lobby view (U's number of rounds). */
  fromView?(v: V): Partial<S>;
}

export interface TableHostOptions {
  now?: () => number;
  random?: () => number;
}

/**
 * Runs the authoritative card match on the host device: applies moves,
 * plays a timed-out turn, and deals the next round after the result pause.
 */
export class TableHostEngine<S extends CardMatch, I, R extends string> {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<(s: S) => void>();
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    private readonly game: CardGame<S, CardMatch, I, R>,
    public state: S,
    opts: TableHostOptions = {},
  ) {
    this.now = opts.now ?? Date.now;
    this.random = opts.random ?? game.random;
  }

  subscribe(fn: (s: S) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Replace the state (start or resume) and restart timers without announcing. */
  load(state: S): void {
    this.state = state;
    this.schedule();
  }

  /** Start the match once both players are seated. */
  start(names: [string, string]): void {
    if (this.state.phase !== 'lobby') return;
    this.commit(this.game.start({ ...this.state, names }, this.random, this.now()));
  }

  /** A fresh match with the same players (after the host lost the old one). */
  restart(): void {
    this.commit(this.game.start(this.state, this.random, this.now()));
  }

  setName(seat: Seat, name: string): void {
    if (this.state.names[seat] === name) return;
    const names: [string, string] = [...this.state.names];
    names[seat] = name;
    this.commit({ ...this.state, names });
  }

  /** Apply a move; returns the reason if the rules reject it. */
  intent(seat: Seat, intent: I): R | null {
    const r = this.game.apply(this.state, seat, intent, this.random, this.now());
    if (!r.ok) return r.reason;
    this.commit(r.state);
    return null;
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.listeners.clear();
  }

  private commit(s: S) {
    this.state = s;
    this.schedule();
    for (const fn of this.listeners) fn(s);
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const s = this.state;
    if ((s.phase !== 'playing' && s.phase !== 'roundEnd') || !s.deadline) return;
    this.timer = setTimeout(() => this.tick(), Math.max(0, s.deadline - this.now()));
  }

  private tick() {
    this.timer = null;
    const s = this.state;
    if (this.now() < s.deadline) return this.schedule();
    if (s.phase === 'playing') this.commit(this.game.timeout(s, this.random, this.now()));
    else if (s.phase === 'roundEnd') this.commit(this.game.nextRound(s, this.random, this.now()));
  }
}

export interface TableSnapshot<V, R> {
  view: V | null;
  version: number;
  seat: Seat;
  code: string;
  opponentConnected: boolean;
  paused: boolean;
  /** The host lost the full match (new device or cleared data). */
  lost: boolean;
  /** The last move the rules rejected, shown to the player. */
  reject: { reason: R; id: number } | null;
  error: unknown;
  /** Host only: the guest left and the computer is playing for them until they return. */
  standIn?: boolean;
}

/** The host keeps the full match on its own device; it never goes to the server. */
export function saveTableState(prefix: string, code: string, state: unknown, version: number) {
  try {
    localStorage.setItem(prefix + code, JSON.stringify({ state, version }));
  } catch {
    // storage full or blocked: the match still runs, it just cannot resume
  }
}

export function loadTableState<S>(
  prefix: string,
  tag: string,
  code: string,
): { state: S; version: number } | null {
  try {
    const raw = localStorage.getItem(prefix + code);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v?.state?.game === tag ? v : null;
  } catch {
    return null;
  }
}

/** A message by name, for the game's own message names. */
type AnyMsg = { t: string; [k: string]: unknown };

/**
 * One device's side of a card room. The host (seat 0) runs the match and
 * sends the guest only the guest's view; the guest sends moves.
 */
export class TableOnlineController<S extends CardMatch, V extends CardMatch, I, R extends string> {
  private channel: RoomChannel | null = null;
  private engine: TableHostEngine<S, I, R> | null = null;
  private listeners = new Set<(s: TableSnapshot<V, R>) => void>();
  private closed = false;
  private offset = 0;
  private bestRtt = Infinity;
  /** Increasing across reloads, so the host never mistakes a new move for a resend. */
  private nextIntent = Date.now() * 1000;
  private lastGuestIntent = 0;
  private rejectId = 0;
  private pending: { id: number; intent: I; version: number; tries: number } | null = null;
  private resendTimer: ReturnType<typeof setTimeout> | null = null;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private standInTimer: ReturnType<typeof setTimeout> | null = null;
  private stopStandIn: (() => void) | null = null;
  private reactions = new ReactionHub(
    () => this.snap.seat,
    (m) => this.channel?.send(m),
  );
  snap: TableSnapshot<V, R>;

  constructor(
    private readonly game: CardGame<S, V, I, R>,
    private readonly backend: RoomBackend,
    code: string,
    seat: Seat,
    view: V | null,
    version: number,
    private readonly opts: { name: string; host?: TableHostOptions },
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
      const saved = loadTableState<S>(game.store, game.tag, code);
      if (saved) {
        this.engine = new TableHostEngine(game, saved.state, opts.host);
        this.snap = { ...this.snap, version: Math.max(version, saved.version) };
      } else {
        const lobby = {
          ...game.newLobby([opts.name, '']),
          ...(view && game.fromView ? game.fromView(view) : {}),
        };
        this.engine = new TableHostEngine(game, lobby, opts.host);
        // a match was under way but this device no longer has it
        if (view && view.phase !== 'lobby') {
          this.engine.load({ ...lobby, names: view.names, phase: 'ended', totals: view.totals });
          this.snap = { ...this.snap, lost: true };
        }
      }
      this.snap = { ...this.snap, view: game.viewFor(this.engine.state, 0) };
    }
  }

  subscribe(fn: (s: TableSnapshot<V, R>) => void): () => void {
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
      if (this.snap.lost) this.post({ t: this.game.msg.lost });
      else this.publish(this.engine.state);
    } else {
      this.hello();
      this.pingTimer = setInterval(() => this.channel?.send({ t: 'ping', at: Date.now() }), 5000);
    }
  }

  /** Make a move for this device's seat. */
  send(intent: I): void {
    if (this.snap.paused) return;
    if (this.engine) {
      const reason = this.engine.intent(0, intent);
      if (reason) this.set({ reject: { reason, id: ++this.rejectId } });
      return;
    }
    const id = this.nextIntent++;
    this.pending = { id, intent, version: this.snap.version, tries: 0 };
    this.post({ t: this.game.msg.intent, id, intent });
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
      if (this.snap.lost) this.post({ t: this.game.msg.lost });
      else this.sendView();
    } else this.hello();
  }

  close(): void {
    this.closed = true;
    for (const t of [this.resendTimer, this.pauseTimer, this.standInTimer]) if (t) clearTimeout(t);
    this.stopStandIn?.();
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.engine?.dispose();
    this.channel?.close();
    this.listeners.clear();
    this.reactions.clear();
  }

  private post(m: AnyMsg) {
    this.channel?.send(m as unknown as NetMessage);
  }

  private set(patch: Partial<TableSnapshot<V, R>>) {
    this.snap = { ...this.snap, ...patch };
    for (const fn of this.listeners) fn(this.snap);
  }

  private hello() {
    this.post({ t: this.game.msg.hello, name: this.opts.name });
    this.channel?.send({ t: 'ping', at: Date.now() });
  }

  /** Host: every new state gets a version; the guest's view goes out and to the server. */
  private publish(state: S) {
    const version = this.snap.version + 1;
    saveTableState(this.game.store, this.snap.code, state, version);
    this.set({ view: this.game.viewFor(state, 0), version });
    this.sendView();
    const guest = this.game.viewFor(state, 1) as unknown as RoomState;
    this.backend.saveSnapshot(this.snap.code, guest, version).catch(() => {
      // a later snapshot will carry the progress
    });
  }

  private sendView() {
    if (!this.engine) return;
    this.post({
      t: this.game.msg.view,
      view: this.game.viewFor(this.engine.state, 1),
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
      this.post({ t: this.game.msg.intent, id: p.id, intent: p.intent });
      this.scheduleResend();
    }, RESEND_MS);
  }

  private clearPending() {
    this.pending = null;
    if (this.resendTimer) clearTimeout(this.resendTimer);
    this.resendTimer = null;
  }

  private onMessage(raw: NetMessage) {
    if (raw.t === 'react') return this.reactions.receive(raw);
    const m = raw as unknown as AnyMsg;
    const msg = this.game.msg;
    if (this.engine) {
      if (m.t === msg.hello) {
        const name = (typeof m.name === 'string' && m.name.trim().slice(0, 24)) || 'اللاعب الثاني';
        if (this.engine.state.phase === 'lobby') {
          this.engine.start([this.engine.state.names[0], name]);
        } else {
          this.engine.setName(1, name);
          this.resync();
        }
      } else if (m.t === msg.intent) {
        const id = m.id as number;
        if (!Number.isInteger(id) || !m.intent || typeof m.intent !== 'object') return;
        // a resend of a move already handled: just re-announce the state
        if (id <= this.lastGuestIntent) return this.sendView();
        this.lastGuestIntent = id;
        const reason = this.engine.intent(1, m.intent as I);
        if (reason) this.post({ t: msg.reject, id, reason });
      } else if (raw.t === 'ping') {
        this.channel?.send({ t: 'pong', at: raw.at, hostAt: Date.now() });
      }
      return;
    }
    if (m.t === msg.view) {
      const version = m.version as number;
      if (version > this.snap.version) this.set({ view: m.view as V, version, lost: false });
      if (this.pending && version > this.pending.version) this.clearPending();
      if (this.bestRtt === Infinity) this.offset = (m.sentAt as number) - Date.now();
    } else if (m.t === msg.reject) {
      if (this.pending?.id === m.id) this.clearPending();
      this.set({ reject: { reason: m.reason as R, id: ++this.rejectId } });
    } else if (m.t === msg.lost) {
      this.set({ lost: true });
    } else if (raw.t === 'pong') {
      const rtt = Date.now() - raw.at;
      if (rtt < this.bestRtt) {
        this.bestRtt = rtt;
        this.offset = raw.hostAt - (raw.at + rtt / 2);
      }
    }
  }

  private onPresence(seats: Seat[]) {
    const other: Seat = this.snap.seat === 0 ? 1 : 0;
    const connected = seats.includes(other);
    const was = this.snap.opponentConnected;
    this.set({ opponentConnected: connected });
    if (this.snap.seat === 0) return this.hostPresence(connected);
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

  /** Host: the computer plays for a guest who has been gone a while, until they return. */
  private hostPresence(connected: boolean) {
    if (connected) {
      if (this.standInTimer) clearTimeout(this.standInTimer);
      this.standInTimer = null;
      if (this.stopStandIn) {
        this.stopStandIn();
        this.stopStandIn = null;
        this.set({ standIn: false });
      }
      return;
    }
    const brain = this.game.bot;
    if (!brain || !this.engine || this.stopStandIn || this.standInTimer) return;
    this.standInTimer = setTimeout(() => {
      this.standInTimer = null;
      const engine = this.engine;
      if (this.closed || this.snap.opponentConnected || !engine) return;
      if (engine.state.phase === 'lobby') return;
      this.stopStandIn = driveBot(engine, brain(), { rematch: false });
      this.set({ standIn: true });
    }, STAND_IN_MS);
  }
}
