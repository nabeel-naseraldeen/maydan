import { describe, expect, it } from 'vitest';
import { buildBoard, createGame, reduce, type GameConfig, type GameState } from '../src/game';
import { CATS, T0, boardGame, q } from './helpers';

describe('match log', () => {
  it('records a correct answer with its time, category and points', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 + 4200 });
    expect(s.log).toEqual([
      {
        col: 0,
        row: 1,
        category: 'history',
        points: 400,
        golden: false,
        scoredBy: 0,
        gained: 400,
        steal: false,
        map: false,
        attempts: [{ seat: 0, option: 1, correct: true, ms: 4200 }],
      },
    ]);
  });

  it('records a steal, timed from when the steal began', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 2, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 3, now: T0 + 2000 });
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 + 7000 });
    expect(s.log![0]).toMatchObject({ steal: true, scoredBy: 1, gained: 600 });
    expect(s.log![0].attempts).toEqual([
      { seat: 0, option: 3, correct: false, ms: 2000 },
      { seat: 1, option: 1, correct: true, ms: 5000 },
    ]);
  });

  it('records a timeout as a wrong attempt with no option', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'timeout', now: T0 + 30_000 });
    s = reduce(s, { type: 'timeout', now: T0 + 45_000 });
    expect(s.log![0].attempts).toEqual([
      { seat: 0, option: null, correct: false, ms: 30_000 },
      { seat: 1, option: null, correct: false, ms: 15_000 },
    ]);
    expect(s.log![0]).toMatchObject({ steal: false, scoredBy: null });
  });

  it('records a buzzer lock-out followed by the other player answering', () => {
    const config: GameConfig = { perPlayer: 3, tiers: 3, mode: 'buzzer' };
    let s = createGame(CATS, ['A', 'B'], config);
    CATS.forEach((c, i) => {
      s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: c });
    });
    s = reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q, 3) });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 2, now: T0 + 1000 });
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 + 1500 });
    expect(s.log![0]).toMatchObject({ scoredBy: 1, steal: false });
    expect(s.log![0].attempts.map((x) => [x.seat, x.correct, x.ms])).toEqual([
      [0, false, 1000],
      [1, true, 1500],
    ]);
  });

  it('is cleared on a rematch and treated as empty for older saved rooms', () => {
    const { log: _log, ...old } = boardGame();
    let s = reduce(old as GameState, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(s.log).toHaveLength(1);
    const ended = { ...s, phase: 'ended' as const };
    expect(reduce(ended, { type: 'rematch' }).log).toEqual([]);
  });
});
