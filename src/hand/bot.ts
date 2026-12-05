import type { Seat } from '../game';
import { isJoker, leftoverPoints, rankOf, suitOf, type CardId } from './cards';
import { buildMeld, layOff, meldPoints, type BuiltMeld, type Meld } from './melds';
import { HAND_RULES } from './rules';
import type { HandIntent, HandState } from './state';

/** A meld the bot could lay from its hand. */
interface Candidate {
  cards: CardId[];
  points: number;
}

function combos<T>(items: T[], k: number): T[][] {
  const out: T[][] = [];
  const pick = (start: number, acc: T[]) => {
    if (acc.length === k) return void out.push(acc);
    for (let i = start; i < items.length; i++) pick(i + 1, [...acc, items[i]]);
  };
  pick(0, []);
  return out;
}

/** Every valid set or run in a hand (with at most one joker each). */
export function candidateMelds(hand: CardId[]): Candidate[] {
  const jokers = hand.filter(isJoker);
  const naturals = hand.filter((c) => !isJoker(c));
  const seen = new Set<string>();
  const out: Candidate[] = [];
  const add = (cards: CardId[]) => {
    const key = [...cards].sort((a, b) => a - b).join(',');
    if (seen.has(key)) return;
    seen.add(key);
    const b = buildMeld(cards);
    if (b) out.push({ cards, points: meldPoints(b) });
  };
  // sets: one card per suit of a rank
  for (let rank = 1; rank <= 13; rank++) {
    const bySuit = new Map<number, CardId>();
    for (const c of naturals)
      if (rankOf(c) === rank && !bySuit.has(suitOf(c))) bySuit.set(suitOf(c), c);
    const cards = [...bySuit.values()];
    for (const k of [3, 4]) for (const g of combos(cards, k)) add(g);
    if (jokers.length)
      for (const k of [2, 3]) for (const g of combos(cards, k)) add([...g, jokers[0]]);
  }
  // runs: consecutive ranks of one suit, the ace low or high, with one joker filling a gap or an end
  for (let suit = 0; suit < 4; suit++) {
    const byPos = new Map<number, CardId>();
    for (const c of naturals) {
      if (suitOf(c) !== suit) continue;
      const r = rankOf(c);
      if (!byPos.has(r)) byPos.set(r, c);
      if (r === 1 && !byPos.has(14)) byPos.set(14, c);
    }
    for (let start = 1; start <= 12; start++) {
      for (let len = 3; start + len - 1 <= 14 && len <= 13; len++) {
        const cells = Array.from({ length: len }, (_, i) => byPos.get(start + i));
        const missing = cells.filter((c) => c === undefined).length;
        if (missing === 0) add(cells as CardId[]);
        else if (missing === 1 && jokers.length)
          add([...(cells.filter((c) => c !== undefined) as CardId[]), jokers[0]]);
        if (missing > 1) break;
      }
    }
  }
  return out;
}

/** The disjoint melds that score the most points. */
export function bestPlan(hand: CardId[]): { melds: CardId[][]; points: number } {
  const cands = candidateMelds(hand).sort(
    (a, b) => b.points - a.points || b.cards.length - a.cards.length,
  );
  let best = { melds: [] as CardId[][], points: 0 };
  let steps = 0;
  const search = (i: number, used: Set<CardId>, chosen: Candidate[], points: number) => {
    if (++steps > 20000) return;
    if (points > best.points) best = { melds: chosen.map((c) => c.cards), points };
    for (let j = i; j < cands.length; j++) {
      const c = cands[j];
      if (c.cards.some((x) => used.has(x))) continue;
      const next = new Set(used);
      c.cards.forEach((x) => next.add(x));
      search(j + 1, next, [...chosen, c], points + c.points);
    }
  };
  search(0, new Set(), [], 0);
  return best;
}

/** How much a card is worth keeping: pairs and neighbours make future melds. */
function keepScore(card: CardId, hand: CardId[]): number {
  if (isJoker(card)) return 1000;
  let s = 0;
  for (const o of hand) {
    if (o === card || isJoker(o)) continue;
    if (rankOf(o) === rankOf(card) && suitOf(o) !== suitOf(card)) s += 6;
    if (suitOf(o) === suitOf(card)) {
      const d = Math.abs(rankOf(o) - rankOf(card));
      if (d === 1) s += 6;
      else if (d === 2) s += 3;
    }
  }
  // high cards cost more if they stay in hand
  return s - leftoverPoints(card) / 2;
}

/** Lay off what fits onto the table (after this turn's melds). */
function layoffs(table: Meld[], hand: CardId[]): { meld: number; cards: CardId[] }[] {
  const t = table.map((m) => ({ ...m }));
  const out: { meld: number; cards: CardId[] }[] = [];
  let rest = [...hand];
  let changed = true;
  while (changed && rest.length > 1) {
    changed = false;
    for (const c of rest) {
      if (isJoker(c)) continue;
      const i = t.findIndex((m) => layOff(m, [c]));
      if (i < 0) continue;
      const b = layOff(t[i], [c]) as BuiltMeld;
      t[i] = { ...t[i], ...b };
      const e = out.find((x) => x.meld === t[i].id);
      if (e) e.cards.push(c);
      else out.push({ meld: t[i].id, cards: [c] });
      rest = rest.filter((x) => x !== c);
      changed = true;
      if (rest.length <= 1) break;
    }
  }
  return out;
}

/**
 * Can a player use this discard in the turn if they take it? Taking it is
 * final (it must be laid this turn), so it is offered only when it fits:
 * in a new meld (reaching the opening points if not yet opened), or, once
 * opened, onto a meld on the table.
 */
export function canUseDiscard(
  hand: CardId[],
  top: CardId | null | undefined,
  table: Meld[],
  opened: boolean,
): boolean {
  if (top === null || top === undefined) return false;
  const all = [...hand, top];
  const withTop = candidateMelds(all).filter((c) => c.cards.includes(top));
  if (opened) {
    if (withTop.length) return true;
    return table.some((m) => layOff(m, [top]) !== null);
  }
  return withTop.some((c) => {
    const rest = all.filter((x) => !c.cards.includes(x));
    return c.points + bestPlan(rest).points >= HAND_RULES.openPoints;
  });
}

/** Should the bot take the top discard? Only when it can use it this turn. */
export function botDraw(s: HandState, seat: Seat): HandIntent {
  const top = s.discard[s.discard.length - 1];
  if (top !== undefined && !isJoker(top)) {
    const hand = s.hands[seat];
    const withTop = bestPlan([...hand, top]);
    const uses = withTop.melds.some((m) => m.includes(top));
    if (uses && (s.opened[seat] || withTop.points >= HAND_RULES.openPoints)) {
      return { type: 'draw', from: 'discard' };
    }
  }
  return { type: 'draw', from: 'stock' };
}

/** The bot's plays and discard after drawing. */
export function botTurn(s: HandState, seat: Seat): HandIntent {
  const hand = s.hands[seat];
  const opened = s.opened[seat];
  const plan = bestPlan(hand);
  let melds = plan.melds;
  if (!opened && plan.points < HAND_RULES.openPoints) melds = [];
  if (s.taken !== null && !melds.some((m) => m.includes(s.taken!))) {
    return { type: 'undoTake' };
  }
  const used = new Set(melds.flat());
  let rest = hand.filter((c) => !used.has(c));
  // lay-offs count only once a player has opened in an earlier turn
  const lays = opened ? layoffs(s.table, rest) : [];
  const laid = new Set(lays.flatMap((l) => l.cards));
  rest = rest.filter((c) => !laid.has(c));
  const discard = rest.length
    ? [...rest].sort((a, b) => keepScore(a, rest) - keepScore(b, rest))[0]
    : null;
  return {
    type: 'endTurn',
    melds: melds.map((cards) => ({ cards })),
    layoffs: lays,
    swaps: [],
    discard,
  };
}
