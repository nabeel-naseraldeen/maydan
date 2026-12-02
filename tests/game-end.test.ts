import { describe, expect, it } from 'vitest';
import { outcome, reduce, type GameState } from '../src/game';
import { T0, boardGame } from './helpers';

/** Play every tile; `correct(i)` decides whether the turn player answers tile i correctly. */
function playAll(correct: (i: number) => boolean): GameState {
  let s = boardGame();
  let i = 0;
  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 3; row++) {
      s = reduce(s, { type: 'openTile', seat: s.turn, col, row, now: T0 });
      s = reduce(s, { type: 'answer', seat: s.turn, option: correct(i) ? 1 : 0, now: T0 });
      if (s.phase === 'question') {
        s = reduce(s, { type: 'answer', seat: s.active!.answerer!, option: 2, now: T0 });
      }
      s = reduce(s, { type: 'continue' });
      i++;
    }
  }
  return s;
}

describe('match end', () => {
  it('ends when every tile is closed and declares the winner', () => {
    // seat 0 plays even tiles, seat 1 odd tiles; only seat 0 answers correctly
    const s = playAll((i) => i % 2 === 0);
    expect(s.phase).toBe('ended');
    expect(s.scores[1]).toBe(0);
    expect(s.scores[0]).toBeGreaterThan(0);
    expect(outcome(s)).toEqual({ kind: 'win', winner: 0 });
  });

  it('declares a draw on equal scores', () => {
    const s = playAll(() => false);
    expect(s.phase).toBe('ended');
    expect(s.scores).toEqual([0, 0]);
    expect(outcome(s)).toEqual({ kind: 'draw' });
  });

  it('never subtracts points for wrong answers', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    s = reduce(s, { type: 'openTile', seat: 1, col: 1, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 1, option: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 });
    s = reduce(s, { type: 'continue' });
    expect(s.scores).toEqual([200, 0]);
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 2, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 3, now: T0 });
    expect(s.scores).toEqual([200, 0]);
  });

  it('resets everything for a rematch', () => {
    const ended = playAll((i) => i % 3 === 0);
    const s = reduce(ended, { type: 'rematch' });
    expect(s).toMatchObject({ phase: 'categories', scores: [0, 0], picks: [], turn: 0, round: 2 });
    expect(Object.values(s.used[0]).every((v) => v === false)).toBe(true);
    expect(Object.keys(s.used[0])).toHaveLength(9);
    expect(s.names).toEqual(['A', 'B']);
  });
});
