import type { CardId } from './cards';
import { buildMeld, layOff, meldPoints, swapJoker, type BuiltMeld, type Meld } from './melds';
import type { RejectReason, TurnPlay } from './state';

/** A turn being composed on the player's device before it is confirmed. */
export interface Stage {
  melds: { cards: CardId[]; low?: boolean }[];
  layoffs: { meld: number; cards: CardId[] }[];
  swaps: { meld: number; card: CardId }[];
}

export const emptyStage = (): Stage => ({ melds: [], layoffs: [], swaps: [] });
export const stageIsEmpty = (s: Stage) => !s.melds.length && !s.layoffs.length && !s.swaps.length;

export interface Preview {
  /** The table with this turn's swaps and lay-offs applied. */
  table: Meld[];
  /** New melds, in the order staged. */
  fresh: BuiltMeld[];
  /** Hand cards (and freed jokers) placed this turn. */
  used: Set<CardId>;
  /** Jokers taken back from the table this turn. */
  freed: CardId[];
  /** Points of the new melds (for the opening). */
  points: number;
}

/** Apply a stage in the same order the match does: swaps, new melds, lay-offs. */
export function preview(table: Meld[], stage: Stage): Preview | null {
  const t = table.map((m) => ({ ...m }));
  const used = new Set<CardId>();
  const freed: CardId[] = [];
  for (const sw of stage.swaps) {
    const i = t.findIndex((m) => m.id === sw.meld);
    const r = i >= 0 ? swapJoker(t[i], sw.card) : null;
    if (!r) return null;
    t[i] = { ...t[i], ...r.meld };
    used.add(sw.card);
    freed.push(r.joker);
  }
  const fresh: BuiltMeld[] = [];
  let points = 0;
  for (const m of stage.melds) {
    const b = buildMeld(m.cards, { jokerLow: m.low });
    if (!b) return null;
    m.cards.forEach((c) => used.add(c));
    fresh.push(b);
    points += meldPoints(b);
  }
  for (const lo of stage.layoffs) {
    const i = t.findIndex((m) => m.id === lo.meld);
    const b = i >= 0 ? layOff(t[i], lo.cards) : null;
    if (!b) return null;
    t[i] = { ...t[i], ...b };
    lo.cards.forEach((c) => used.add(c));
  }
  return { table: t, fresh, used, freed, points };
}

/** Stage the selected cards as a new meld. */
export function stageMeld(table: Meld[], stage: Stage, cards: CardId[]): Stage | RejectReason {
  if (!buildMeld(cards)) return 'bad_meld';
  const next = { ...stage, melds: [...stage.melds, { cards }] };
  return preview(table, next) ? next : 'bad_meld';
}

export type StageTarget = { kind: 'table'; id: number } | { kind: 'fresh'; index: number };

/**
 * Put the selected cards on a meld: onto a new meld of this turn, as a joker
 * swap (one natural card for a table joker), or as a lay-off.
 */
export function stageOnto(
  table: Meld[],
  stage: Stage,
  target: StageTarget,
  cards: CardId[],
  opened: boolean,
): Stage | RejectReason {
  if (target.kind === 'fresh') {
    const melds = stage.melds.map((m, i) =>
      i === target.index ? { ...m, cards: [...m.cards, ...cards] } : m,
    );
    const next = { ...stage, melds };
    return preview(table, next) ? next : 'bad_layoff';
  }
  if (!opened) return 'not_opened';
  if (cards.length === 1) {
    const swapped = { ...stage, swaps: [...stage.swaps, { meld: target.id, card: cards[0] }] };
    if (preview(table, swapped)) return swapped;
  }
  const existing = stage.layoffs.find((l) => l.meld === target.id);
  const layoffs = existing
    ? stage.layoffs.map((l) => (l === existing ? { ...l, cards: [...l.cards, ...cards] } : l))
    : [...stage.layoffs, { meld: target.id, cards }];
  const next = { ...stage, layoffs };
  return preview(table, next) ? next : 'bad_layoff';
}

export const toPlay = (stage: Stage, discard: CardId | null): TurnPlay => ({ ...stage, discard });
