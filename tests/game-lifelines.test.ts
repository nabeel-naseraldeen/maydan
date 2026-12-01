import { describe, expect, it } from 'vitest';
import { canUseLifeline, reduce } from '../src/game';
import { T0, boardGame } from './helpers';

describe('remove-two lifeline', () => {
  it('hides two wrong options, keeps the correct one and marks it used', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'removeTwo', now: T0 + 10 });
    expect(s.active!.hidden).toHaveLength(2);
    expect(s.active!.hidden).not.toContain(1);
    expect(s.used[0].removeTwo).toBe(true);
    const again = reduce(s, { type: 'useLifeline', seat: 0, kind: 'removeTwo', now: T0 + 20 });
    expect(again).toBe(s);
  });

  it('is only usable while answering your own tile', () => {
    const s = boardGame();
    expect(canUseLifeline(s, 0).removeTwo).toBe(false);
    expect(reduce(s, { type: 'useLifeline', seat: 0, kind: 'removeTwo', now: T0 })).toBe(s);
  });

  it('varies which wrong option survives', () => {
    const kept = new Set<number>();
    for (let i = 0; i < 30; i++) {
      let s = boardGame();
      s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 + i });
      s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'removeTwo', now: T0 + i * 7 });
      kept.add([0, 2, 3].find((o) => !s.active!.hidden.includes(o))!);
    }
    expect(kept.size).toBeGreaterThan(1);
  });
});

describe('double-points lifeline', () => {
  it('doubles the points of a correct answer', () => {
    let s = boardGame();
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 + 1000 });
    expect(s.scores).toEqual([800, 0]);
  });

  it('gives a stealer only normal points', () => {
    let s = boardGame();
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 + 1000 });
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 + 2000 });
    expect(s.scores).toEqual([0, 400]);
  });

  it('cannot be activated after opening a tile', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(canUseLifeline(s, 0).double).toBe(false);
    expect(reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 })).toBe(s);
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    // opponent's turn: still unavailable to player A
    expect(canUseLifeline(s, 0).double).toBe(false);
  });

  it('does not carry over to the next tile', () => {
    let s = boardGame();
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'double', now: T0 });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 });
    s = reduce(s, { type: 'answer', seat: 1, option: 2, now: T0 });
    expect(s.phase).toBe('reveal');
    expect(s.doublePending).toBe(false);
  });
});

describe('time-cut lifeline', () => {
  it("halves the opponent's next tile only", () => {
    let s = boardGame();
    s = reduce(s, { type: 'useLifeline', seat: 0, kind: 'timeCut', now: T0 });
    expect(s.used[0].timeCut).toBe(true);
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(s.active!.limit).toBe(30_000);
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    s = reduce(s, { type: 'openTile', seat: 1, col: 1, row: 0, now: T0 });
    expect(s.active).toMatchObject({ limit: 15_000, deadline: T0 + 15_000 });
    s = reduce(s, { type: 'answer', seat: 1, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 1, now: T0 });
    s = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    s = reduce(s, { type: 'continue' });
    s = reduce(s, { type: 'openTile', seat: 1, col: 1, row: 1, now: T0 });
    expect(s.active!.limit).toBe(30_000);
  });

  it('is not usable on the opponent turn', () => {
    const s = boardGame();
    expect(reduce(s, { type: 'useLifeline', seat: 1, kind: 'timeCut', now: T0 })).toBe(s);
  });
});
