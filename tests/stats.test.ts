import { describe, expect, it } from 'vitest';
import { currentStreak, longestStreak, playerSummary, reduce, type GameState } from '../src/game';
import { T0, boardGame } from './helpers';

/** Seat on turn opens (col,row) and answers right (1) or wrong (0); a wrong answer is not stolen. */
function play(s: GameState, col: number, row: number, right: boolean, ms = 1000): GameState {
  const seat = s.turn;
  s = reduce(s, { type: 'openTile', seat, col, row, now: T0 });
  s = reduce(s, { type: 'answer', seat, option: right ? 1 : 0, now: T0 + ms });
  if (s.phase === 'question')
    s = reduce(s, { type: 'answer', seat: s.active!.answerer!, option: 2, now: T0 + ms });
  return reduce(s, { type: 'continue' });
}

describe('streaks', () => {
  it('counts consecutive correct answers and resets on a wrong one', () => {
    let s = boardGame();
    // seat 0 plays columns 0 and 2, seat 1 plays column 1 (turns alternate)
    s = play(s, 0, 0, true); // 0 ✓
    s = play(s, 1, 0, false); // 1 ✗ (0 steals wrong too)
    s = play(s, 0, 1, true); // 0 ✓
    s = play(s, 1, 1, true); // 1 ✓
    s = play(s, 0, 2, true); // 0 ✓
    // seat 0 answered wrong once (failed steal in the 2nd tile) between its correct answers
    expect(currentStreak(s, 0)).toBe(2);
    expect(longestStreak(s, 0)).toBe(2);
    expect(currentStreak(s, 1)).toBe(1);
  });

  it('a steal counts towards the stealer', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 + 3000 });
    expect(currentStreak(s, 1)).toBe(1);
    expect(currentStreak(s, 0)).toBe(0);
  });
});

describe('match summary', () => {
  it('reports answers, steals, fastest answer, best category and streak', () => {
    let s = boardGame();
    s = play(s, 0, 2, true, 6000); // seat 0: history 600 in 6 s
    // seat 1 answers wrong, seat 0 steals 400 sport in 2 s
    s = reduce(s, { type: 'openTile', seat: 1, col: 1, row: 1, now: T0 });
    s = reduce(s, { type: 'answer', seat: 1, option: 0, now: T0 + 1000 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 + 3000 });
    s = reduce(s, { type: 'continue' });
    expect(playerSummary(s, 0)).toEqual({
      answered: 2,
      correct: 2,
      steals: 1,
      fastestMs: 2000,
      bestCategory: 'history',
      longestStreak: 2,
    });
    expect(playerSummary(s, 1)).toEqual({
      answered: 1,
      correct: 0,
      steals: 0,
      fastestMs: null,
      bestCategory: null,
      longestStreak: 0,
    });
  });
});
