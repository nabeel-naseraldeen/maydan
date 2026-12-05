import type { Seat } from '../game';
import type { UCardId, UColour } from './cards';

export interface URoundResult {
  winner: Seat;
  points: number;
  /** Cards each player still held. */
  left: [UCardId[], UCardId[]];
}

/** What just happened, for motion, sounds and short status lines. */
export type UEvent =
  | { kind: 'deal' }
  | { kind: 'play'; seat: Seat; card: UCardId; colour: UColour; hit: 0 | 2 | 4 }
  | { kind: 'draw'; seat: Seat; count: number; why: 'draw' | 'start' | 'catch' | 'timeout' }
  | { kind: 'pass'; seat: Seat }
  | { kind: 'colour'; seat: Seat; colour: UColour }
  | { kind: 'call'; seat: Seat }
  | { kind: 'catch'; seat: Seat; target: Seat }
  | { kind: 'roundEnd'; result: URoundResult };

export type UPhase = 'lobby' | 'playing' | 'roundEnd' | 'ended';

/** The full match, held only by the device that runs it. */
export interface UState {
  game: 'u';
  phase: UPhase;
  names: [string, string];
  round: number;
  starter: Seat;
  turn: Seat;
  deadline: number;
  stock: UCardId[];
  /** Bottom first; the last card is the top. */
  discard: UCardId[];
  hands: [UCardId[], UCardId[]];
  /** The colour to match. */
  colour: UColour;
  /** The round started on a wild: the starter must choose the colour first. */
  needColour: boolean;
  /** The current player has drawn this turn. */
  hasDrawn: boolean;
  /** The card drawn this turn: the only card they may still play. */
  drawn: UCardId | null;
  called: [boolean, boolean];
  /** A player left with one card who did not call «واحدة!». */
  catchable: Seat | null;
  totals: [number, number];
  /** Rounds in the match, or 0 to play until someone reaches the target. */
  rounds: number;
  results: URoundResult[];
  rematch: [boolean, boolean];
  event: UEvent | null;
  /** Counts events, so a repeated event (two draws in a row) is still new. */
  seq: number;
}

export type UIntent =
  | { type: 'play'; card: UCardId; colour?: UColour }
  | { type: 'draw' }
  | { type: 'pass' }
  | { type: 'colour'; colour: UColour }
  | { type: 'call' }
  | { type: 'catch' }
  | { type: 'rematch' };

export type URejectReason =
  | 'phase'
  | 'not_your_turn'
  | 'not_in_hand'
  | 'no_match'
  | 'need_colour'
  | 'choose_colour'
  | 'wild4_has_colour'
  | 'already_drew'
  | 'must_draw'
  | 'only_drawn'
  | 'cannot_call'
  | 'cannot_catch';
