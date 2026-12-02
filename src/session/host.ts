import {
  configOf,
  reduce,
  type Action,
  type GameState,
  type LifelineKind,
  type Question,
  type Seat,
} from '../game';
import { chooseQuestion, shuffleOptions } from '../content/select';
import type { Bank } from '../content/bank';
import { fillBoard } from '../content/select';
import { seededRandom } from '../content/rng';

/** What a player can ask for; the host stamps time and validates the seat. */
export type Intent =
  | { type: 'pickCategory'; categoryId: string }
  | { type: 'openTile'; col: number; row: number }
  /** `at`: when the player tapped, on the host's clock (used to order buzzer answers). */
  | { type: 'answer'; option: number; option2?: number; at?: number }
  | { type: 'chooseLifelines'; kinds: LifelineKind[] }
  | { type: 'useLifeline'; kind: LifelineKind }
  | { type: 'rematch' }
  | { type: 'setName'; name: string };

export const REVEAL_MS = 3500;
/** Buzzer mode: answers arriving within this window of the first are ordered by tap time. */
export const BUZZ_WINDOW_MS = 400;
/** A tap time may not claim to be earlier than this before its arrival. */
export const MAX_TAP_LEAD_MS = 2000;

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
  private buzz: { seat: Seat; option: number; at: number; now: number }[] = [];
  private buzzTimer: ReturnType<typeof setTimeout> | null = null;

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
        if (this.state.active?.stage === 'buzz') {
          this.queueBuzz(seat, intent.option, intent.at ?? now, now);
          return true;
        }
        action = { type: 'answer', seat, option: intent.option, option2: intent.option2, now };
        break;
      case 'useLifeline': {
        const replacement = intent.kind === 'swap' ? this.swapQuestion() : undefined;
        if (intent.kind === 'swap' && !replacement) return false;
        action = { type: 'useLifeline', seat, kind: intent.kind, now, replacement };
        break;
      }
      case 'chooseLifelines':
        action = { type: 'chooseLifelines', seat, kinds: intent.kinds };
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

  /**
   * Buzzer answers are held briefly and applied in the order they were tapped, so a guest's
   * network delay does not decide who was first.
   */
  private queueBuzz(seat: Seat, option: number, at: number, now: number) {
    const tapped = Math.min(now, Math.max(at, now - MAX_TAP_LEAD_MS));
    this.buzz.push({ seat, option, at: tapped, now });
    if (this.buzzTimer) return;
    this.buzzTimer = setTimeout(() => {
      this.buzzTimer = null;
      const answers = this.buzz.sort((x, y) => x.at - y.at);
      this.buzz = [];
      for (const a of answers)
        this.apply({ type: 'answer', seat: a.seat, option: a.option, now: a.now });
    }, BUZZ_WINDOW_MS);
  }

  /** A different question for the open tile: same category and points, not on the board. */
  swapQuestion(): Question | undefined {
    const a = this.state.active;
    if (!a) return undefined;
    const tile = this.state.columns[a.col].tiles[a.row];
    const onBoard = new Set(this.state.columns.flatMap((c) => c.tiles.map((t) => t.question.id)));
    const pool = this.opts.bank.questions.filter(
      (q) =>
        q.category === tile.question.category && q.points === tile.points && !onBoard.has(q.id),
    );
    if (!pool.length) return undefined;
    return shuffleOptions(chooseQuestion(pool, this.opts.seen(), this.random), this.random);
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
    if (this.buzzTimer) clearTimeout(this.buzzTimer);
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
      const columns = fillBoard(
        this.opts.bank,
        s.picks,
        this.opts.seen(),
        this.random,
        configOf(s).tiers,
      );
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
