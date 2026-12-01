import { describe, expect, it } from 'vitest';
import { reduce } from '../src/game';
import { T0, boardGame } from './helpers';

describe('turns and answering', () => {
  it('passes the turn after a correct answer and closes the tile', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 + 5000 });
    expect(s.columns[0].tiles[0].closed).toBe(true);
    expect(s.turn).toBe(1);
    expect(s.phase).toBe('reveal');
    s = reduce(s, { type: 'continue' });
    expect(s.phase).toBe('board');
  });

  it('ignores the opponent choosing a tile out of turn', () => {
    const s = boardGame();
    expect(reduce(s, { type: 'openTile', seat: 1, col: 0, row: 0, now: T0 })).toBe(s);
  });

  it('cannot open a closed tile', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    expect(reduce(s, { type: 'openTile', seat: 1, col: 0, row: 0, now: T0 })).toBe(s);
  });

  it('awards points and reveals the correct option on a correct answer', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    expect(s.active).toMatchObject({ stage: 'answer', limit: 30_000, deadline: T0 + 30_000 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 + 29_000 });
    expect(s.scores).toEqual([400, 0]);
    expect(s.reveal).toMatchObject({ correct: 1, scoredBy: 0, gained: 400 });
  });

  it('only the answerer can answer', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 })).toBe(s);
  });

  it('treats running out of time as wrong and starts the steal', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(reduce(s, { type: 'timeout', now: T0 + 29_999 })).toBe(s);
    s = reduce(s, { type: 'timeout', now: T0 + 30_000 });
    expect(s.active).toMatchObject({ stage: 'steal', answerer: 1, hidden: [], wrongPick: null });
  });

  it('treats a late answer as a timeout', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 + 30_001 });
    expect(s.scores).toEqual([0, 0]);
    expect(s.active?.stage).toBe('steal');
  });
});
