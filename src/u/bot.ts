import type { Seat } from '../game';
import { canPlay, colourOf, isWild, kindOf, numberOf, type UCardId } from './cards';
import { bestColour } from './reducer';
import type { UIntent, UState } from './state';

/** How often the computer remembers to call «واحدة!». */
export const BOT_CALL_RATE = 0.9;
/** How often it catches a player who forgot. */
export const BOT_CATCH_RATE = 0.7;

/** The cards `seat` may play right now. */
export function playableCards(s: UState, seat: Seat): UCardId[] {
  const top = s.discard[s.discard.length - 1];
  const hand = s.hands[seat];
  const pool = s.hasDrawn ? (s.drawn !== null ? [s.drawn] : []) : hand;
  return pool.filter((c) => canPlay(c, hand, top, s.colour));
}

/** Which card the computer would play, or null to draw or pass. */
export function botPick(s: UState, seat: Seat): UCardId | null {
  const cards = playableCards(s, seat);
  if (!cards.length) return null;
  const hand = s.hands[seat];
  if (hand.length === 1) return cards[0];
  const oppCount = s.hands[seat === 0 ? 1 : 0].length;
  if (oppCount <= 3) {
    const attack = ['draw2', 'wild4', 'skip', 'reverse'] as const;
    for (const k of attack) {
      const c = cards.find((x) => kindOf(x) === k);
      if (c !== undefined) return c;
    }
  }
  const held = (col: number) => hand.filter((c) => colourOf(c) === col).length;
  const natural = cards
    .filter((c) => !isWild(c))
    .sort((a, b) => {
      const byColour = held(colourOf(b)!) - held(colourOf(a)!);
      if (byColour) return byColour;
      const na = numberOf(a);
      const nb = numberOf(b);
      if ((na === null) !== (nb === null)) return na === null ? 1 : -1; // numbers before actions
      return (nb ?? 0) - (na ?? 0); // shed high numbers first
    });
  if (natural.length) return natural[0];
  return cards.find((c) => kindOf(c) === 'wild') ?? cards[0];
}

/** The computer's next step on its turn. `random` decides whether it remembers to call. */
export function botUStep(s: UState, seat: Seat, random: () => number): UIntent {
  const hand = s.hands[seat];
  if (s.needColour) return { type: 'colour', colour: bestColour(hand) };
  if (hand.length === 2 && !s.called[seat] && botPick(s, seat) !== null && random() < BOT_CALL_RATE)
    return { type: 'call' };
  const card = botPick(s, seat);
  if (card !== null) {
    const rest = hand.filter((c) => c !== card);
    return isWild(card)
      ? { type: 'play', card, colour: bestColour(rest.length ? rest : hand) }
      : { type: 'play', card };
  }
  return s.hasDrawn ? { type: 'pass' } : { type: 'draw' };
}
