import type { Seat } from '../game';
import {
  applyIntent,
  cryptoRandom,
  dealRound,
  startMatch,
  timeoutTurn,
  type HandIntent,
  type HandState,
  type RejectReason,
} from '../hand';

export interface HandHostOptions {
  now?: () => number;
  random?: () => number;
}

/**
 * Runs the authoritative Saudi Hand match on the host device: applies moves,
 * plays a timed-out turn, and deals the next round after the result pause.
 */
export class HandHostEngine {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<(s: HandState) => void>();
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    public state: HandState,
    opts: HandHostOptions = {},
  ) {
    this.now = opts.now ?? Date.now;
    this.random = opts.random ?? cryptoRandom;
  }

  subscribe(fn: (s: HandState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Replace the state (start or resume) and restart timers without announcing. */
  load(state: HandState): void {
    this.state = state;
    this.schedule();
  }

  /** Start the match once both players are seated. */
  start(names: [string, string]): void {
    if (this.state.phase !== 'lobby') return;
    this.commit(startMatch({ ...this.state, names }, this.random, this.now()));
  }

  /** A fresh match with the same players (after the host lost the old one). */
  restart(): void {
    this.commit(startMatch(this.state, this.random, this.now()));
  }

  setName(seat: Seat, name: string): void {
    if (this.state.names[seat] === name) return;
    const names: [string, string] = [...this.state.names];
    names[seat] = name;
    this.commit({ ...this.state, names });
  }

  /** Apply a move; returns the reason if the rules reject it. */
  intent(seat: Seat, intent: HandIntent): RejectReason | null {
    const r = applyIntent(this.state, seat, intent, this.random, this.now());
    if (!r.ok) return r.reason;
    this.commit(r.state);
    return null;
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.listeners.clear();
  }

  private commit(s: HandState) {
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
    if (s.phase === 'playing') this.commit(timeoutTurn(s, this.random, this.now()));
    else if (s.phase === 'roundEnd') this.commit(dealRound(s, this.random, this.now()));
  }
}
