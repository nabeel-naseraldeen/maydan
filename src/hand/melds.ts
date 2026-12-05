import type { Seat } from '../game';
import { HAND_RULES } from './rules';
import { isJoker, rankOf, rankPoints, suitOf, type CardId, type Rank, type Suit } from './cards';

/** What a joker stands for in a meld. */
export interface Stand {
  rank: Rank;
  suit: Suit;
}
export interface MeldCard {
  id: CardId;
  /** Jokers only. */
  as?: Stand;
}
export type MeldKind = 'set' | 'run';
export interface Meld {
  id: number;
  owner: Seat;
  kind: MeldKind;
  /** Table order: a set by suit, a run from low to high. */
  cards: MeldCard[];
}
export interface BuiltMeld {
  kind: MeldKind;
  cards: MeldCard[];
}
export interface MeldPrefs {
  /** Keep a joker standing for this card (lay-offs must not move it). */
  jokerAs?: Stand;
  /** Put a joker that could sit at either end of a run on the low end. */
  jokerLow?: boolean;
}

const sameStand = (a?: Stand, b?: Stand) => !!a && !!b && a.rank === b.rank && a.suit === b.suit;

/** Check a group of cards as a set or a run; null if it is not a valid meld. */
export function buildMeld(ids: CardId[], prefs: MeldPrefs = {}): BuiltMeld | null {
  if (ids.length < 3 || new Set(ids).size !== ids.length) return null;
  const jokers = ids.filter(isJoker);
  const naturals = ids.filter((id) => !isJoker(id));
  if (jokers.length > HAND_RULES.maxJokersPerMeld || naturals.length < 2) return null;
  return buildSet(naturals, jokers, prefs) ?? buildRun(naturals, jokers, prefs);
}

function buildSet(naturals: CardId[], jokers: CardId[], prefs: MeldPrefs): BuiltMeld | null {
  const rank = rankOf(naturals[0]);
  if (naturals.some((id) => rankOf(id) !== rank)) return null;
  const suits = naturals.map(suitOf);
  if (new Set(suits).size !== suits.length || naturals.length + jokers.length > 4) return null;
  const cards: MeldCard[] = [...naturals]
    .sort((a, b) => suitOf(a) - suitOf(b))
    .map((id) => ({ id }));
  for (const j of jokers) {
    const missing = ([0, 1, 2, 3] as Suit[]).filter(
      (s) => !suits.includes(s) && !cards.some((c) => c.as?.suit === s),
    );
    const want = prefs.jokerAs;
    const suit = want && want.rank === rank && missing.includes(want.suit) ? want.suit : missing[0];
    cards.push({ id: j, as: { rank, suit } });
  }
  return { kind: 'set', cards };
}

function buildRun(naturals: CardId[], jokers: CardId[], prefs: MeldPrefs): BuiltMeld | null {
  const suit = suitOf(naturals[0]);
  if (naturals.some((id) => suitOf(id) !== suit)) return null;
  const len = naturals.length + jokers.length;
  for (const aceHigh of [false, true]) {
    // positions 1..14: 1 is a low ace, 14 a high ace
    const pos = naturals.map((id) => (rankOf(id) === 1 && aceHigh ? 14 : rankOf(id)));
    if (new Set(pos).size !== pos.length) continue;
    const min = Math.min(...pos);
    const max = Math.max(...pos);
    const gaps = max - min + 1 - naturals.length;
    if (gaps > jokers.length) continue;
    const extra = jokers.length - gaps;
    const starts: number[] = [];
    for (let s = min - extra; s <= min; s++) {
      const end = s + len - 1;
      if (s >= 1 && end <= 14 && !(s === 1 && end === 14)) starts.push(s);
    }
    if (!starts.length) continue;
    // default: a free joker goes on the high end
    let ordered = [...starts].sort((a, b) => b - a);
    if (prefs.jokerLow) ordered = [...starts].sort((a, b) => a - b);
    for (const start of ordered) {
      const cards: MeldCard[] = [];
      const free = [...jokers];
      for (let p = start; p < start + len; p++) {
        const i = pos.indexOf(p);
        if (i >= 0) cards.push({ id: naturals[i] });
        else cards.push({ id: free.shift()!, as: { rank: p === 14 ? 1 : p, suit } });
      }
      if (prefs.jokerAs && !sameStand(cards.find((c) => c.as)?.as, prefs.jokerAs)) continue;
      return { kind: 'run', cards };
    }
  }
  return null;
}

/** Points of a meld for the opening: jokers count as the card they stand for. */
export function meldPoints(m: BuiltMeld): number {
  return m.cards.reduce((sum, c, i) => {
    const rank = c.as ? c.as.rank : rankOf(c.id);
    const lowAce = m.kind === 'run' && rank === 1 && i === 0;
    return sum + rankPoints(rank, lowAce);
  }, 0);
}

/** Add cards to a meld on the table; its joker keeps standing for the same card. */
export function layOff(meld: Meld, add: CardId[]): BuiltMeld | null {
  const joker = meld.cards.find((c) => c.as);
  const built = buildMeld([...meld.cards.map((c) => c.id), ...add], { jokerAs: joker?.as });
  if (!built || built.kind !== meld.kind) return null;
  if (joker && !sameStand(built.cards.find((c) => c.id === joker.id)?.as, joker.as)) return null;
  return built;
}

/** Replace a meld's joker with the natural card it stands for; returns the freed joker. */
export function swapJoker(meld: Meld, natural: CardId): { meld: BuiltMeld; joker: CardId } | null {
  const joker = meld.cards.find((c) => c.as);
  if (!joker || isJoker(natural)) return null;
  const as = joker.as!;
  const rest = meld.cards.filter((c) => c !== joker).map((c) => c.id);
  if (rankOf(natural) !== as.rank) return null;
  if (meld.kind === 'run' && suitOf(natural) !== as.suit) return null;
  if (meld.kind === 'set' && rest.some((id) => suitOf(id) === suitOf(natural))) return null;
  const built = buildMeld([...rest, natural]);
  if (!built || built.kind !== meld.kind) return null;
  return { meld: built, joker: joker.id };
}
