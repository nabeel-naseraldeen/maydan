import { reduce, type Action, type GameState, type Seat } from '../game';
import type { Bank } from '../content/bank';
import { fillBoard } from '../content/select';
import { seededRandom } from '../content/rng';

/** What a player can ask for; the host stamps time and validates the seat. */
export type Intent =
  | { type: 'pickCategory'; categoryId: string }
  | { type: 'openTile'; col: number; row: number }
  | { type: 'answer'; option: number }
  | { type: 'useLifeline'; kind: 'removeTwo' | 'double' | 'timeCut' }
  | { type: 'rematch' }
  | { type: 'setName'; name: string };

export const REVEAL_MS = 3500;

export interface HostOptions {
  bank: Bank;
  /** Recently seen question ids of both players. */
  seen: () => Set<string>;
  now?: () => number;
  random?: () => number;
}

/**
 * Runs the authoritative copy of a match: applies intents through the reducer
 * and drives time-based steps (timeouts, reveal pause, board building).
 */
export class HostEngine {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<(s: GameState) => void>();
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    public state: GameState,
    private readonly opts: HostOptions,
  ) {
    this.now = opts.now ?? Date.now;
    this.random = opts.random ?? seededRandom((Math.random() * 2 ** 32) >>> 0);
  }

  subscribe(fn: (s: GameState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Apply an intent from the player in `seat`. Returns true if the state changed. */
  intent(seat: Seat, intent: Intent): boolean {
    const now = this.now();
    let action: Action;
    switch (intent.type) {
      case 'pickCategory':
        action = { type: 'pickCategory', seat, categoryId: intent.categoryId };
        break;
      case 'openTile':
        action = { type: 'openTile', seat, col: intent.col, row: intent.row, now };
        break;
      case 'answer':
        action = { type: 'answer', seat, option: intent.option, now };
        break;
      case 'useLifeline':
        action = { type: 'useLifeline', seat, kind: intent.kind, now };
        break;
      case 'rematch':
        action = { type: 'rematch' };
        break;
      case 'setName':
        action = { type: 'setName', seat, name: intent.name };
        break;
      default:
        return false;
    }
    return this.apply(action);
  }

  /** Replace the state wholesale (e.g. resuming from a snapshot). */
  load(state: GameState): void {
    this.state = state;
    this.afterChange();
  }

  apply(action: Action): boolean {
    const next = reduce(this.state, action);
    if (next === this.state) return false;
    this.state = next;
    this.afterChange();
    return true;
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.listeners.clear();
  }

  private schedule(ms: number, fn: () => void) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(fn, Math.max(0, ms));
  }

  private afterChange() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const s = this.state;
    for (const fn of this.listeners) fn(s);

    if (s.phase === 'building') {
      const columns = fillBoard(this.opts.bank, s.picks, this.opts.seen(), this.random);
      this.apply({ type: 'setBoard', columns });
    } else if (s.phase === 'question' && s.active) {
      const deadline = s.active.deadline;
      this.schedule(deadline - this.now() + 50, () =>
        this.apply({ type: 'timeout', now: this.now() }),
      );
    } else if (s.phase === 'reveal') {
      this.schedule(REVEAL_MS, () => this.apply({ type: 'continue' }));
    }
  }
}
