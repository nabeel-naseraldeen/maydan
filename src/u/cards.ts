/**
 * 108 cards. Coloured cards are `colour * 25 + index`: index 0 is the 0,
 * 1–18 two of each 1–9, 19–20 skip, 21–22 reverse, 23–24 +2.
 * 100–103 are wild and 104–107 wild +4.
 */
export type UCardId = number;
/** 0 teal, 1 gold, 2 coral, 3 violet */
export type UColour = 0 | 1 | 2 | 3;
export type UKind = 'number' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';

export const U_DECK_SIZE = 108;
export const U_COLOURS: readonly UColour[] = [0, 1, 2, 3];

export const isUCard = (v: unknown): v is UCardId =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) < U_DECK_SIZE;
export const isUColour = (v: unknown): v is UColour => v === 0 || v === 1 || v === 2 || v === 3;

export function kindOf(id: UCardId): UKind {
  if (id >= 104) return 'wild4';
  if (id >= 100) return 'wild';
  const i = id % 25;
  if (i <= 18) return 'number';
  if (i <= 20) return 'skip';
  if (i <= 22) return 'reverse';
  return 'draw2';
}

export const isWild = (id: UCardId): boolean => id >= 100;

/** The card's colour, or null for a wild card. */
export const colourOf = (id: UCardId): UColour | null =>
  id >= 100 ? null : (Math.floor(id / 25) as UColour);

/** The number on a number card (0–9), or null. */
export function numberOf(id: UCardId): number | null {
  if (kindOf(id) !== 'number') return null;
  return Math.floor(((id % 25) + 1) / 2);
}

/** Points the card is worth to the winner when left in the loser's hand. */
export function uPoints(id: UCardId): number {
  const k = kindOf(id);
  if (k === 'number') return numberOf(id)!;
  if (k === 'wild' || k === 'wild4') return 50;
  return 20;
}

/** Can `card` be played on `top` when the colour to match is `colour`? (Wild +4 limits aside.) */
export function matches(card: UCardId, top: UCardId, colour: UColour): boolean {
  if (isWild(card)) return true;
  if (colourOf(card) === colour) return true;
  if (isWild(top)) return false;
  const k = kindOf(card);
  if (k !== kindOf(top)) return false;
  return k !== 'number' || numberOf(card) === numberOf(top);
}

/** Is this card playable from `hand` now, including the wild +4 rule? */
export function canPlay(card: UCardId, hand: UCardId[], top: UCardId, colour: UColour): boolean {
  if (!matches(card, top, colour)) return false;
  if (kindOf(card) === 'wild4') return !hand.some((c) => c !== card && colourOf(c) === colour);
  return true;
}

export function shuffledUDeck(random: () => number): UCardId[] {
  const d = Array.from({ length: U_DECK_SIZE }, (_, i) => i);
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
