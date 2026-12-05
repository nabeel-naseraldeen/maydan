import type { Seat } from '../game';
import type { CardId } from './cards';
import type { Meld } from './melds';

export interface RoundResult {
  /** null: the stock ran out with no winner. */
  winner: Seat | null;
  hand: boolean;
  scores: [number, number];
  /** Cards each player still held, shown on the result screen. */
  left: [CardId[], CardId[]];
}

/** What just happened, for sounds and short status lines. */
export type HandEvent =
  | { kind: 'deal' }
  | { kind: 'draw'; seat: Seat; from: 'stock' | 'discard' }
  | { kind: 'undoTake'; seat: Seat }
  | { kind: 'turn'; seat: Seat; melded: boolean; discard: CardId | null; auto: boolean }
  | { kind: 'roundEnd'; result: RoundResult }
  | { kind: 'matchEnd' };

export type HandPhase = 'lobby' | 'playing' | 'roundEnd' | 'ended';

/** The full match, held only by the device that runs it. */
export interface HandState {
  game: 'hand';
  phase: HandPhase;
  names: [string, string];
  round: number;
  starter: Seat;
  turn: Seat;
  /** Host clock time the current turn (or the round pause) ends. */
  deadline: number;
  stock: CardId[];
  /** Bottom first; the last card is the top. */
  discard: CardId[];
  hands: [CardId[], CardId[]];
  table: Meld[];
  opened: [boolean, boolean];
  /** The current player has drawn (or is the starter on the round's first turn). */
  drawn: boolean;
  /** Discard taken this turn, which must be used before the turn ends. */
  taken: CardId | null;
  /** Card drawn this turn, discarded for the player on a timeout. */
  lastDrawn: CardId | null;
  totals: [number, number];
  results: RoundResult[];
  rematch: [boolean, boolean];
  nextMeldId: number;
  event: HandEvent | null;
}

/** One turn's plays, checked as a whole. */
export interface TurnPlay {
  /** New melds; `low` puts a free joker on the low end of a run. */
  melds: { cards: CardId[]; low?: boolean }[];
  layoffs: { meld: number; cards: CardId[] }[];
  swaps: { meld: number; card: CardId }[];
  discard: CardId | null;
}

export type HandIntent =
  | { type: 'draw'; from: 'stock' | 'discard' }
  | { type: 'undoTake' }
  | ({ type: 'endTurn' } & TurnPlay)
  | { type: 'rematch' };

export type RejectReason =
  | 'phase'
  | 'not_your_turn'
  | 'must_draw'
  | 'already_drew'
  | 'empty_discard'
  | 'not_in_hand'
  | 'bad_meld'
  | 'bad_layoff'
  | 'bad_swap'
  | 'not_opened'
  | 'opening_short'
  | 'take_unused'
  | 'take_useless'
  | 'joker_unused'
  | 'must_discard'
  | 'no_discard_needed';
