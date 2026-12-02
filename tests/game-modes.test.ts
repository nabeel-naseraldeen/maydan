import { describe, expect, it } from 'vitest';
import {
  buildBoard,
  canUseLifeline,
  configOf,
  createGame,
  reduce,
  totalPicks,
  type GameConfig,
  type GameState,
} from '../src/game';
import { CATS, T0, q } from './helpers';

function started(config: GameConfig, golden?: { col: number; row: number }): GameState {
  let s = createGame(CATS, ['A', 'B'], config);
  for (let i = 0; i < config.perPlayer * 2; i++) {
    s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: CATS[i] });
  }
  return reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q, config.tiers, golden) });
}

const classic = (perPlayer: 2 | 3 | 4, tiers: 3 | 4): GameConfig => ({
  perPlayer,
  tiers,
  mode: 'classic',
});
const buzzer: GameConfig = { perPlayer: 3, tiers: 3, mode: 'buzzer' };

describe('match settings', () => {
  it('builds a long board with 8 columns and the 800 level', () => {
    const cats = [...CATS, 'extra1', 'extra2'];
    let s = createGame(cats, ['A', 'B'], classic(4, 4));
    cats.forEach((c, i) => {
      s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: c });
    });
    expect(s.phase).toBe('building');
    s = reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q, 4) });
    expect(s.columns).toHaveLength(8);
    expect(s.columns.flatMap((c) => c.tiles)).toHaveLength(32);
    expect(s.columns[0].tiles.map((t) => t.points)).toEqual([200, 400, 600, 800]);
  });

  it('a short match has 2 picks each and 12 tiles', () => {
    const s = started(classic(2, 3));
    expect(totalPicks(s)).toBe(4);
    expect(s.columns.flatMap((c) => c.tiles)).toHaveLength(12);
  });

  it('rejects a board with the wrong number of levels', () => {
    let s = createGame(CATS, ['A', 'B'], classic(3, 4));
    CATS.forEach((c, i) => {
      s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: c });
    });
    expect(reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q, 3) })).toBe(s);
  });

  it('keeps the settings for a rematch', () => {
    let s = started(classic(2, 4));
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        s = reduce(s, { type: 'openTile', seat: s.turn, col, row, now: T0 });
        s = reduce(s, { type: 'answer', seat: s.turn, option: 1, now: T0 });
        s = reduce(s, { type: 'continue' });
      }
    }
    expect(s.phase).toBe('ended');
    expect(configOf(reduce(s, { type: 'rematch' }))).toEqual(classic(2, 4));
  });

  it('treats rooms saved without settings as a standard match', () => {
    const { config: _config, ...old } = createGame(CATS);
    expect(configOf(old as GameState)).toEqual({ perPlayer: 3, tiers: 3, mode: 'classic' });
    expect(totalPicks(old as GameState)).toBe(6);
  });
});

describe('golden tile', () => {
  it('doubles the points and is revealed', () => {
    let s = started(classic(3, 3), { col: 0, row: 1 });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(s.scores).toEqual([800, 0]);
    expect(s.reveal).toMatchObject({ golden: true, gained: 800 });
  });

  it('combines with double points for the turn player', () => {
    let s = started(classic(3, 3), { col: 0, row: 1 });
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(s.scores).toEqual([1600, 0]);
  });

  it('gives a stealer the golden value without the lifeline', () => {
    let s = started(classic(3, 3), { col: 0, row: 1 });
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 });
    expect(s.scores).toEqual([0, 800]);
  });

  it('rejects a board with two golden tiles', () => {
    let s = createGame(CATS);
    CATS.forEach((c, i) => {
      s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: c });
    });
    const cols = buildBoard(s.picks, q, 3, { col: 0, row: 0 });
    cols[1].tiles[1] = { ...cols[1].tiles[1], golden: true };
    expect(reduce(s, { type: 'setBoard', columns: cols })).toBe(s);
  });
});

describe('buzzer mode', () => {
  it('lets the faster player answer a tile the other chose', () => {
    let s = started(buzzer);
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(s.active).toMatchObject({ stage: 'buzz', answerer: null, locked: [] });
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 + 2000 });
    expect(s.scores).toEqual([0, 200]);
    expect(s.columns[0].tiles[0]).toMatchObject({ closed: true, wonBy: 1 });
    expect(s.turn).toBe(1); // choosing still alternates
  });

  it('locks out a wrong answer and lets the other player still answer', () => {
    let s = started(buzzer);
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 2, now: T0 });
    expect(s.active!.locked).toEqual([0]);
    expect(reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 })).toBe(s);
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 });
    expect(s.scores).toEqual([0, 200]);
    expect(s.reveal!.picks.map(({ seat, option }) => ({ seat, option }))).toEqual([
      { seat: 0, option: 2 },
      { seat: 1, option: 1 },
    ]);
  });

  it('gives nobody points when both answer wrongly or time runs out', () => {
    let s = started(buzzer);
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 2, now: T0 });
    s = reduce(s, { type: 'answer', seat: 1, option: 3, now: T0 });
    expect(s.phase).toBe('reveal');
    expect(s.scores).toEqual([0, 0]);

    let t = started(buzzer);
    t = reduce(t, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    t = reduce(t, { type: 'timeout', now: T0 + 30_000 });
    expect(t.phase).toBe('reveal');
    expect(t.reveal!.scoredBy).toBeNull();
  });

  it('offers only double points among the lifelines', () => {
    let s = started(buzzer);
    expect(canUseLifeline(s, 0)).toMatchObject({ removeTwo: false, double: true, timeCut: false });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(canUseLifeline(s, 0)).toMatchObject({ removeTwo: false, double: false, timeCut: false });
  });

  it('pays double points only to the player who chose the tile', () => {
    let s = started(buzzer);
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    const other = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 });
    expect(other.scores).toEqual([0, 200]);
    const mine = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(mine.scores).toEqual([400, 0]);
  });
});
