import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame } from '../src/game';
import { buildBank } from '../src/content/bank';
import { seededRandom } from '../src/content/rng';
import { HostEngine, REVEAL_MS } from '../src/session/host';
import type { RawQuestion } from '../src/content/validate';

const cats = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: id, icon: '' }));
const questions: RawQuestion[] = cats.flatMap((c) =>
  ([200, 400, 600] as const).flatMap((points) =>
    [0, 1, 2].map((i) => ({
      id: `${c.id}-${points}-${i}`,
      category: c.id,
      points,
      question: 'q',
      options: ['ok', 'x', 'y', 'z'],
      answer: 0,
      source: 'https://example.org',
      verified: true,
    })),
  ),
);

describe('host engine', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function started() {
    const bank = buildBank(cats, questions);
    const host = new HostEngine(createGame(bank.categories.map((c) => c.id)), {
      bank,
      seen: () => new Set(),
      now: () => Date.now(),
      random: seededRandom(3),
    });
    ['a', 'b', 'c', 'd', 'e', 'f'].forEach((id, i) =>
      host.intent((i % 2) as 0 | 1, { type: 'pickCategory', categoryId: id }),
    );
    return host;
  }

  it('builds the board automatically after the last pick', () => {
    const host = started();
    expect(host.state.phase).toBe('board');
    expect(host.state.columns).toHaveLength(6);
  });

  it('times out an unanswered question and later continues after the reveal', () => {
    const host = started();
    host.intent(0, { type: 'openTile', col: 0, row: 0 });
    vi.advanceTimersByTime(30_100);
    expect(host.state.active?.stage).toBe('steal');
    vi.advanceTimersByTime(15_100);
    expect(host.state.phase).toBe('reveal');
    vi.advanceTimersByTime(REVEAL_MS + 10);
    expect(host.state.phase).toBe('board');
    expect(host.state.turn).toBe(1);
  });

  it('ignores intents from the wrong seat', () => {
    const host = started();
    expect(host.intent(1, { type: 'openTile', col: 0, row: 0 })).toBe(false);
  });
});
