import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame } from '../src/game';
import { buildBank } from '../src/content/bank';
import { seededRandom } from '../src/content/rng';
import { BUZZ_WINDOW_MS, HostEngine, REVEAL_MS } from '../src/session/host';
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

describe('buzzer timing on the host', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('orders answers by tap time, not arrival time', () => {
    const bank = buildBank(cats, questions);
    const host = new HostEngine(
      createGame(
        bank.categories.map((c) => c.id),
        ['A', 'B'],
        { perPlayer: 3, tiers: 3, mode: 'buzzer' },
      ),
      { bank, seen: () => new Set(), now: () => Date.now(), random: seededRandom(3) },
    );
    ['a', 'b', 'c', 'd', 'e', 'f'].forEach((id, i) =>
      host.intent((i % 2) as 0 | 1, { type: 'pickCategory', categoryId: id }),
    );
    host.intent(0, { type: 'openTile', col: 0, row: 0 });
    const correct = host.state.columns[0].tiles[0].question.answer;
    const t0 = Date.now();
    // host taps at t0+200 and its answer arrives at once
    vi.setSystemTime(t0 + 200);
    host.intent(0, { type: 'answer', option: correct, at: t0 + 200 });
    // guest tapped earlier (t0+50) but its message arrives 150 ms after the host's tap
    vi.setSystemTime(t0 + 350);
    host.intent(1, { type: 'answer', option: correct, at: t0 + 50 });
    expect(host.state.phase).toBe('question'); // still collecting
    vi.advanceTimersByTime(BUZZ_WINDOW_MS + 10);
    expect(host.state.reveal?.scoredBy).toBe(1);
  });

  it('does not let a tap claim a time after its arrival', () => {
    const bank = buildBank(cats, questions);
    const host = new HostEngine(
      createGame(
        bank.categories.map((c) => c.id),
        ['A', 'B'],
        { perPlayer: 3, tiers: 3, mode: 'buzzer' },
      ),
      { bank, seen: () => new Set(), now: () => Date.now(), random: seededRandom(3) },
    );
    ['a', 'b', 'c', 'd', 'e', 'f'].forEach((id, i) =>
      host.intent((i % 2) as 0 | 1, { type: 'pickCategory', categoryId: id }),
    );
    host.intent(0, { type: 'openTile', col: 0, row: 0 });
    const correct = host.state.columns[0].tiles[0].question.answer;
    const t0 = Date.now();
    vi.setSystemTime(t0 + 300);
    // guest arrives first but claims a tap in the future: counted as its arrival time
    host.intent(1, { type: 'answer', option: (correct + 1) % 4, at: t0 + 9000 });
    vi.setSystemTime(t0 + 350);
    host.intent(0, { type: 'answer', option: correct, at: t0 + 350 });
    vi.advanceTimersByTime(BUZZ_WINDOW_MS + 10);
    // guest's wrong answer (t0+300) is applied first, then the host's correct one
    expect(host.state.reveal?.picks.map(({ seat, option }) => ({ seat, option }))).toEqual([
      { seat: 1, option: (correct + 1) % 4 },
      { seat: 0, option: correct },
    ]);
    expect(host.state.reveal?.scoredBy).toBe(0);
  });
});

describe('swap through the host', () => {
  const extra: RawQuestion[] = cats.flatMap((c) =>
    ([200, 400, 600] as const).map((points) => ({
      id: `${c.id}-${points}-spare`,
      category: c.id,
      points,
      question: 'spare',
      options: ['ok', 'x', 'y', 'z'],
      answer: 0,
      verified: true,
      source: 'https://example.org',
    })),
  );

  function hostWith(qs: RawQuestion[]) {
    const bank = buildBank(cats, qs);
    const host = new HostEngine(
      createGame(
        bank.categories.map((c) => c.id),
        ['A', 'B'],
        {
          perPlayer: 3,
          tiers: 3,
          mode: 'classic',
          chooseLifelines: true,
        },
      ),
      { bank, seen: () => new Set(), now: () => 1_000, random: seededRandom(5) },
    );
    host.intent(0, { type: 'chooseLifelines', kinds: ['swap', 'double', 'timeCut'] });
    host.intent(1, { type: 'chooseLifelines', kinds: ['swap', 'double', 'timeCut'] });
    ['a', 'b', 'c', 'd', 'e', 'f'].forEach((id, i) =>
      host.intent((i % 2) as 0 | 1, { type: 'pickCategory', categoryId: id }),
    );
    host.intent(0, { type: 'openTile', col: 0, row: 0 });
    return host;
  }

  it('picks a question of the same category and value that is not on the board', () => {
    const host = hostWith([...questions, ...extra]);
    const before = host.state.columns[0].tiles[0].question.id;
    expect(host.intent(0, { type: 'useLifeline', kind: 'swap' })).toBe(true);
    const after = host.state.columns[0].tiles[0].question;
    expect(after.id).not.toBe(before);
    expect([after.category, after.points]).toEqual(['a', 200]);
  });

  it('is refused when no other question exists for that tile', () => {
    // only one question per category and value: nothing to swap to
    const single = questions.filter((x) => x.id.endsWith('-0'));
    const thin = buildBank(cats, single);
    expect(thin.categories).toHaveLength(0); // fewer than 3 per level: category hidden
    const host = hostWith([...questions]);
    // exhaust alternatives: put every other 200 question of the category on the board is not possible,
    // so check the helper directly with a bank that has exactly the question on the board
    (host as unknown as { opts: { bank: { questions: RawQuestion[] } } }).opts.bank.questions =
      questions.filter((x) => x.id === host.state.columns[0].tiles[0].question.id);
    expect(host.intent(0, { type: 'useLifeline', kind: 'swap' })).toBe(false);
  });
});
