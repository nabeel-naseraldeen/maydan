import { describe, expect, it } from 'vitest';
import { reduce, type GameState } from '../src/game';
import {
  comebackSeat,
  ENCOURAGE,
  PRAISE,
  pickPhrase,
  revealPhrase,
  STEAL,
} from '../src/ui/phrases';
import { T0, boardGame } from './helpers';

describe('encouraging phrases', () => {
  it('pick the same phrase for the same key on every device', () => {
    expect(pickPhrase(PRAISE, 'history-200:1')).toBe(pickPhrase(PRAISE, 'history-200:1'));
  });

  it('vary between answers', () => {
    const seen = new Set(
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((k) => pickPhrase(PRAISE, k)),
    );
    expect(seen.size).toBeGreaterThan(2);
  });

  it('use praise, encouragement or a steal phrase as fits', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    expect(PRAISE).toContain(
      revealPhrase(reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 })),
    );
    const steal = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 });
    expect(STEAL).toContain(
      revealPhrase(reduce(steal, { type: 'answer', seat: 1, option: 1, now: T0 })),
    );
    expect(ENCOURAGE).toContain(
      revealPhrase(reduce(steal, { type: 'answer', seat: 1, option: 2, now: T0 })),
    );
  });
});

describe('comeback message trigger', () => {
  function closeAllBut(s: GameState, open: number, scores: [number, number]): GameState {
    let left = s.columns.flatMap((c) => c.tiles).length - open;
    const columns = s.columns.map((c) => ({
      ...c,
      tiles: c.tiles.map((t) => (left-- > 0 ? { ...t, closed: true } : t)),
    }));
    return { ...s, columns, scores };
  }

  it('fires for the trailing player once a quarter or fewer tiles remain', () => {
    const s = boardGame(); // 18 tiles
    expect(comebackSeat(closeAllBut(s, 5, [1000, 400]))).toBeNull(); // 5 > 4.5
    expect(comebackSeat(closeAllBut(s, 4, [1000, 400]))).toBe(1);
    expect(comebackSeat(closeAllBut(s, 4, [200, 800]))).toBe(0);
  });

  it('does not fire on a level score or a finished board', () => {
    const s = boardGame();
    expect(comebackSeat(closeAllBut(s, 3, [600, 600]))).toBeNull();
    expect(comebackSeat(closeAllBut(s, 0, [600, 200]))).toBeNull();
  });
});
