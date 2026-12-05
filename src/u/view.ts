import type { Seat } from '../game';
import type { UCardId, UColour } from './cards';
import type { UEvent, UPhase, URoundResult, UState } from './state';

/**
 * What one seat may see: its own hand, the top discard, the colour to match
 * and counts. Never the opponent's cards or the stock order.
 */
export interface UView {
  game: 'u';
  seat: Seat;
  phase: UPhase;
  names: [string, string];
  round: number;
  turn: Seat;
  deadline: number;
  hand: UCardId[];
  opponentCount: number;
  stockCount: number;
  discardTop: UCardId | null;
  discardCount: number;
  colour: UColour;
  needColour: boolean;
  hasDrawn: boolean;
  /** The card this seat drew this turn (only its own). */
  drawn: UCardId | null;
  called: [boolean, boolean];
  catchable: Seat | null;
  totals: [number, number];
  rounds: number;
  results: URoundResult[];
  rematch: [boolean, boolean];
  event: UEvent | null;
  seq: number;
}

export function uViewFor(s: UState, seat: Seat): UView {
  const opp: Seat = seat === 0 ? 1 : 0;
  const mine = s.turn === seat;
  return {
    game: 'u',
    seat,
    phase: s.phase,
    names: s.names,
    round: s.round,
    turn: s.turn,
    deadline: s.deadline,
    hand: s.hands[seat],
    opponentCount: s.hands[opp].length,
    stockCount: s.stock.length,
    discardTop: s.discard.length ? s.discard[s.discard.length - 1] : null,
    discardCount: s.discard.length,
    colour: s.colour,
    needColour: s.needColour,
    hasDrawn: s.hasDrawn,
    drawn: mine ? s.drawn : null,
    called: s.called,
    catchable: s.catchable,
    totals: s.totals,
    rounds: s.rounds,
    results: s.results,
    rematch: s.rematch,
    event: s.event,
    seq: s.seq,
  };
}
