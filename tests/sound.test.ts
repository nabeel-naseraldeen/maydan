import { describe, expect, it } from 'vitest';
import { reduce } from '../src/game';
import { soundEvents } from '../src/ui/sound';
import { T0, boardGame } from './helpers';

describe('sound events', () => {
  it('plays the correct sound when a right answer is revealed', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    const next = reduce(s, { type: 'answer', seat: 0, option: 1, now: T0 });
    expect(soundEvents(s, next)).toEqual(['correct']);
  });

  it('plays the steal sound on a wrong answer, then wrong when the steal fails', () => {
    let s = boardGame();
    s = reduce(s, { type: 'openTile', seat: 0, col: 0, row: 0, now: T0 });
    const steal = reduce(s, { type: 'answer', seat: 0, option: 0, now: T0 });
    expect(soundEvents(s, steal)).toEqual(['steal']);
    const failed = reduce(steal, { type: 'answer', seat: 1, option: 2, now: T0 });
    expect(soundEvents(steal, failed)).toEqual(['wrong']);
  });

  it('is silent for unchanged state and the first state seen', () => {
    const s = boardGame();
    expect(soundEvents(s, s)).toEqual([]);
    expect(soundEvents(null, s)).toEqual([]);
  });
});
