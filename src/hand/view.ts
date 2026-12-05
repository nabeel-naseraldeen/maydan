import type { Seat } from '../game';
import type { CardId } from './cards';
import type { Meld } from './melds';
import type { HandEvent, HandPhase, HandState, RoundResult } from './state';

/**
 * What one seat may see: its own hand, the table, the top discard and
 * counts. Never the opponent's cards or the stock order.
 */
export interface HandView {
  game: 'hand';
  seat: Seat;
  phase: HandPhase;
  names: [string, string];
  round: number;
  turn: Seat;
  deadline: number;
  hand: CardId[];
  opponentCount: number;
  stockCount: number;
  discardTop: CardId | null;
  discardCount: number;
  table: Meld[];
  opened: [boolean, boolean];
  drawn: boolean;
  taken: CardId | null;
  totals: [number, number];
  results: RoundResult[];
  rematch: [boolean, boolean];
  event: HandEvent | null;
}

export function viewFor(s: HandState, seat: Seat): HandView {
  const opp: Seat = seat === 0 ? 1 : 0;
  const mine = s.turn === seat;
  return {
    game: 'hand',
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
    table: s.table,
    opened: s.opened,
    drawn: s.drawn,
    taken: mine ? s.taken : null,
    totals: s.totals,
    results: s.results,
    rematch: s.rematch,
    event: s.event,
  };
}
