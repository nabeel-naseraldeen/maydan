import { describe, expect, it } from 'vitest';
import { buildBoard, createGame, reduce } from '../src/game';
import { CATS, boardGame, q } from './helpers';

describe('category selection builds the board', () => {
  it('builds 6 columns and 18 unopened tiles from alternating picks', () => {
    const s = boardGame();
    expect(s.phase).toBe('board');
    expect(s.columns).toHaveLength(6);
    expect(s.columns.flatMap((c) => c.tiles).filter((t) => !t.closed)).toHaveLength(18);
    expect(s.columns.map((c) => c.categoryId)).toEqual([
      'history',
      'sport',
      'science',
      'geography',
      'food',
      'literature',
    ]);
    expect(s.columns[0].tiles.map((t) => t.points)).toEqual([200, 400, 600]);
    expect(s.turn).toBe(0);
  });

  it('rejects a category already taken', () => {
    let s = createGame(CATS);
    s = reduce(s, { type: 'pickCategory', seat: 0, categoryId: 'history' });
    const after = reduce(s, { type: 'pickCategory', seat: 1, categoryId: 'history' });
    expect(after).toBe(s);
    expect(after.picks).toEqual(['history']);
  });

  it('rejects picks out of turn and unknown categories', () => {
    const s = createGame(CATS);
    expect(reduce(s, { type: 'pickCategory', seat: 1, categoryId: 'food' })).toBe(s);
    expect(reduce(s, { type: 'pickCategory', seat: 0, categoryId: 'cars' })).toBe(s);
  });

  it('rejects a board that does not match the picks', () => {
    let s = createGame(CATS);
    ['history', 'sport', 'science', 'geography', 'food', 'literature'].forEach((c, i) => {
      s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: c });
    });
    expect(s.phase).toBe('building');
    const wrong = buildBoard([...s.picks].reverse(), q);
    expect(reduce(s, { type: 'setBoard', columns: wrong })).toBe(s);
  });
});
