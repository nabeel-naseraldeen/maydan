import { describe, expect, it } from 'vitest';
import {
  applyUIntent,
  botUStep,
  dealURound,
  endURound,
  newULobby,
  startUMatch,
  timeoutUTurn,
  uMatchWinner,
  uRounds,
  uViewFor,
  type UState,
} from '../src/u';
import { seededRandom } from '../src/content/rng';

/** Play a whole match with the bot rules on both seats. */
function playOut(s: UState, random: () => number): { s: UState; rounds: number } {
  let rounds = 0;
  for (let i = 0; i < 20000 && s.phase !== 'ended'; i++) {
    if (s.phase === 'roundEnd') {
      rounds++;
      s = dealURound(s, random, 0);
      continue;
    }
    const r = applyUIntent(s, s.turn, botUStep(s, s.turn, random), random, 0);
    s = r.ok ? r.state : timeoutUTurn(s, random, 0);
  }
  return { s, rounds: rounds + 1 };
}

describe('U match length', () => {
  it('ends after the chosen number of rounds, whatever the score', () => {
    for (const n of [1, 3, 5]) {
      const random = seededRandom(n * 7);
      const { s, rounds } = playOut(startUMatch(newULobby(['a', 'b'], n), random, 0), random);
      expect(s.phase).toBe('ended');
      expect(rounds).toBe(n);
      expect(s.results).toHaveLength(n);
    }
  });

  it('plays to 500 when no number of rounds is chosen', () => {
    const random = seededRandom(3);
    const { s } = playOut(startUMatch(newULobby(['a', 'b']), random, 0), random);
    expect(Math.max(...s.totals)).toBeGreaterThanOrEqual(500);
  });

  it('accepts only the offered lengths', () => {
    expect([1, 3, 5, 7, 0].map(uRounds)).toEqual([1, 3, 5, 7, 0]);
    expect([2, -1, 99, '3', null].map(uRounds)).toEqual([0, 0, 0, 0, 0]);
    expect(newULobby(['a', 'b'], 4).rounds).toBe(0);
  });

  it('keeps the length for a rematch and shows it in both views', () => {
    const random = seededRandom(1);
    let s = startUMatch(newULobby(['a', 'b'], 1), random, 0);
    s = endURound(s, 0, 0);
    expect(s.phase).toBe('ended');
    expect(uViewFor(s, 1).rounds).toBe(1);
    const one = applyUIntent(s, 0, { type: 'rematch' }, random, 0);
    if (!one.ok) throw new Error(one.reason);
    s = one.state;
    const r = applyUIntent(s, 1, { type: 'rematch' }, random, 0);
    expect(r.ok && r.state.phase).toBe('playing');
    expect(r.ok && r.state.rounds).toBe(1);
  });

  it('calls a level score after the last round a draw', () => {
    const s: UState = { ...newULobby(['a', 'b'], 1), phase: 'ended', totals: [40, 40] };
    expect(uMatchWinner(s)).toBe('draw');
    expect(uMatchWinner({ ...s, totals: [10, 40] })).toBe(1);
  });
});
