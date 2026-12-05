import { HAND_RULES } from './rules';

/**
 * 106 cards: two 52-card decks (ids 0–103) and two jokers (104, 105).
 * Ids keep duplicate cards (two 7♥) apart in moves and melds.
 */
export type CardId = number;
/** 0 ♠, 1 ♥, 2 ♦, 3 ♣ */
export type Suit = 0 | 1 | 2 | 3;
/** 1 = ace … 11 = J, 12 = Q, 13 = K */
export type Rank = number;

export const DECK_SIZE = 106;
export const SUITS: readonly Suit[] = [0, 1, 2, 3];
export const SUIT_SYMBOL = ['♠', '♥', '♦', '♣'] as const;
export const RANK_LABEL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const isJoker = (id: CardId): boolean => id >= 104;
export const suitOf = (id: CardId): Suit => Math.floor((id % 52) / 13) as Suit;
export const rankOf = (id: CardId): Rank => ((id % 52) % 13) + 1;
export const isRed = (suit: Suit): boolean => suit === 1 || suit === 2;

export function isCardId(v: unknown): v is CardId {
  return Number.isInteger(v) && (v as number) >= 0 && (v as number) < DECK_SIZE;
}

/** Points of a rank when melded; an ace counts 1 only as the low end of a run. */
export const rankPoints = (rank: Rank, lowAce = false): number =>
  rank === 1 ? (lowAce ? 1 : 11) : rank >= 10 ? 10 : rank;

/** Penalty for a card left in hand at the end of a round. */
export function leftoverPoints(id: CardId): number {
  if (isJoker(id)) return HAND_RULES.jokerLeft;
  const r = rankOf(id);
  return r === 1 ? HAND_RULES.aceLeft : r >= 10 ? 10 : r;
}

export function cardLabel(id: CardId): string {
  return isJoker(id) ? '🃏' : RANK_LABEL[rankOf(id)] + SUIT_SYMBOL[suitOf(id)];
}

/** A fresh shuffled deck (Fisher–Yates). */
export function shuffledDeck(random: () => number): CardId[] {
  const d = Array.from({ length: DECK_SIZE }, (_, i) => i);
  return shuffle(d, random);
}

export function shuffle<T>(a: T[], random: () => number): T[] {
  const d = [...a];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

/** A uniform random number from the platform's crypto source. */
export function cryptoRandom(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}
