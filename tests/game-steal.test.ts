import { describe, expect, it } from 'vitest';
import { reduce } from '../src/game';
import { T0, boardGame } from './helpers';

describe('steal phase', () => {
  it('awards the tile to a successful stealer within 15 seconds', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 2, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 3, now: T0 + 1000 });
    expect(s.active).toMatchObject({
      stage: 'steal',
      answerer: 1,
      hidden: [3],
      limit: 15_000,
      deadline: T0 + 16_000,
    });
    // wrongly chosen option cannot be picked again
    expect(reduce(s, { type: 'answer', seat: 1, option: 3, now: T0 + 2000 })).toBe(s);
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 + 2000 });
    expect(s.scores).toEqual([0, 600]);
    expect(s.columns[0].tiles[2]).toMatchObject({ closed: true, wonBy: 1 });
    expect(s.turn).toBe(1);
  });

  it('gives nobody points when the steal fails, and reveals the answer', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 + 1000 });
    s = reduce(s, { type: 'answer', seat: 1, option: 2, now: T0 + 2000 });
    expect(s.scores).toEqual([0, 0]);
    expect(s.reveal).toMatchObject({ correct: 1, scoredBy: null });
    expect(s.columns[0].tiles[0].closed).toBe(true);
    expect(s.turn).toBe(1);
  });

  it('closes the tile when the steal times out', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'timeout', now: T0 + 30_000 });
    s = reduce(s, { type: 'timeout', now: T0 + 45_000 });
    expect(s.phase).toBe('reveal');
    expect(s.scores).toEqual([0, 0]);
  });
});
