import { describe, expect, it } from 'vitest';
import {
  buildMeld,
  emptyStage,
  preview,
  stageMeld,
  stageOnto,
  type CardId,
  type HandView,
  type Meld,
} from '../src/hand';
import { handSoundEvents } from '../src/ui/handSound';

const c = (rank: number, suit: number, deck = 0): CardId => deck * 52 + suit * 13 + rank - 1;
const table: Meld[] = [
  { id: 1, owner: 1, ...buildMeld([c(5, 1), c(6, 1), c(7, 1)])! },
  { id: 2, owner: 1, ...buildMeld([c(4, 0), 104, c(6, 0)])! },
];

describe('composing a turn', () => {
  it('stages melds and counts opening points', () => {
    const s = stageMeld(table, emptyStage(), [c(13, 1), c(13, 2), c(13, 3)]);
    expect(typeof s).toBe('object');
    const p = preview(table, s as ReturnType<typeof emptyStage>)!;
    expect(p.points).toBe(30);
    expect(stageMeld(table, emptyStage(), [c(2, 1), c(9, 2), c(13, 3)])).toBe('bad_meld');
  });

  it('lays off only after opening, swaps a joker with one card, and extends a new meld', () => {
    expect(stageOnto(table, emptyStage(), { kind: 'table', id: 1 }, [c(8, 1)], false)).toBe(
      'not_opened',
    );
    const lay = stageOnto(table, emptyStage(), { kind: 'table', id: 1 }, [c(8, 1)], true);
    expect(typeof lay === 'object' && lay.layoffs).toEqual([{ meld: 1, cards: [c(8, 1)] }]);
    const swap = stageOnto(table, emptyStage(), { kind: 'table', id: 2 }, [c(5, 0)], true);
    expect(typeof swap === 'object' && swap.swaps).toEqual([{ meld: 2, card: c(5, 0) }]);
    expect(typeof swap === 'object' && preview(table, swap)!.freed).toEqual([104]);
    const m = stageMeld(table, emptyStage(), [c(9, 1), c(9, 2), c(9, 3)]);
    const more = stageOnto(
      table,
      m as ReturnType<typeof emptyStage>,
      { kind: 'fresh', index: 0 },
      [c(9, 0)],
      false,
    );
    expect(typeof more === 'object' && more.melds[0].cards).toHaveLength(4);
    expect(stageOnto(table, emptyStage(), { kind: 'table', id: 1 }, [c(2, 3)], true)).toBe(
      'bad_layoff',
    );
  });
});

describe('card sounds', () => {
  const base = { seat: 0, phase: 'playing', turn: 1 } as unknown as HandView;
  const v = (patch: Partial<HandView>) => ({ ...base, ...patch }) as HandView;
  const same0 = () => v({ event: { kind: 'draw', seat: 1, from: 'stock' } });
  it('maps match events to sounds', () => {
    const prev = v({ event: { kind: 'deal' } });
    expect(handSoundEvents(prev, v({ event: { kind: 'draw', seat: 1, from: 'stock' } }))).toEqual([
      'cardDraw',
    ]);
    expect(
      handSoundEvents(
        prev,
        v({ turn: 0, event: { kind: 'turn', seat: 1, melded: true, discard: 5, auto: false } }),
      ),
    ).toEqual(['cardMeld', 'cardDiscard', 'turn']);
    const result = {
      winner: 1 as const,
      hand: true,
      scores: [200, -60] as [number, number],
      left: [[], []] as [CardId[], CardId[]],
    };
    expect(
      handSoundEvents(prev, v({ phase: 'roundEnd', event: { kind: 'roundEnd', result } })),
    ).toEqual(['handWin']);
    // a new round is dealt with the shuffle sound
    expect(handSoundEvents(same0(), v({ turn: 0, event: { kind: 'deal' } }))).toEqual([
      'cardShuffle',
      'cardDeal',
      'turn',
    ]);
    // the very first deal of a match is heard too
    expect(handSoundEvents(null, v({ event: { kind: 'deal' } }))).toEqual([
      'cardShuffle',
      'cardDeal',
    ]);
    expect(handSoundEvents(null, same0())).toEqual([]);
    // the same event again (a re-sent view) is silent
    const same = v({ event: { kind: 'draw', seat: 1, from: 'stock' } });
    expect(handSoundEvents(same, v({ event: { kind: 'draw', seat: 1, from: 'stock' } }))).toEqual(
      [],
    );
  });
});
