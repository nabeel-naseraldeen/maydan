import { describe, expect, it } from 'vitest';
import { buildBank } from '../src/content/bank';
import { chooseQuestion, fillBoard, shuffleOptions } from '../src/content/select';
import { seededRandom } from '../src/content/rng';
import type { RawQuestion } from '../src/content/validate';
import type { Category, Points } from '../src/game/types';

const cats: Category[] = [
  { id: 'history', name: 'تاريخ', icon: '' },
  { id: 'sport', name: 'رياضة', icon: '' },
];

function make(category: string, points: Points, n: number, verified = true): RawQuestion[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${category}-${points}-${i}${verified ? '' : '-draft'}`,
    category,
    points,
    question: `سؤال ${i}`,
    options: ['صح', 'خطأ١', 'خطأ٢', 'خطأ٣'],
    answer: 0,
    source: 'https://example.org',
    verified,
  }));
}

const full = (cat: string, n = 10) => [
  ...make(cat, 200, n),
  ...make(cat, 400, n),
  ...make(cat, 600, n),
];

describe('bank loader', () => {
  it('excludes unverified questions', () => {
    const bank = buildBank(cats, [...full('history'), ...make('history', 200, 5, false)]);
    expect(bank.questions.every((q) => q.verified)).toBe(true);
    expect(bank.questions).toHaveLength(30);
  });

  it('hides a category with fewer than 3 verified questions in a tier', () => {
    const sport = [...make('sport', 200, 5), ...make('sport', 400, 5), ...make('sport', 600, 2)];
    const sportDrafts = make('sport', 600, 5, false);
    const bank = buildBank(cats, [...full('history'), ...sport, ...sportDrafts]);
    expect(bank.categories.map((c) => c.id)).toEqual(['history']);
    expect(bank.questions.some((q) => q.category === 'sport')).toBe(false);
  });

  it('can include drafts when asked (dev only)', () => {
    const bank = buildBank(
      cats,
      make('sport', 200, 3, false).concat(
        make('sport', 400, 3, false),
        make('sport', 600, 3, false),
      ),
      {
        includeDrafts: true,
      },
    );
    expect(bank.categories.map((c) => c.id)).toEqual(['sport']);
  });
});

describe('selection', () => {
  it('shuffles options and keeps the correct answer', () => {
    const q = make('history', 200, 1)[0];
    const positions = new Set<number>();
    for (let seed = 1; seed < 40; seed++) {
      const s = shuffleOptions(q, seededRandom(seed));
      expect(s.options[s.answer]).toBe('صح');
      expect([...s.options].sort()).toEqual([...q.options].sort());
      positions.add(s.answer);
    }
    expect(positions.size).toBe(4);
  });

  it('prefers questions neither player has seen', () => {
    const pool = make('history', 200, 10);
    const seen = new Set(pool.slice(0, 5).map((q) => q.id));
    for (let seed = 1; seed < 50; seed++) {
      expect(seen.has(chooseQuestion(pool, seen, seededRandom(seed)).id)).toBe(false);
    }
  });

  it('reuses seen questions only when no unseen one exists', () => {
    const pool = make('history', 200, 3);
    const seen = new Set(pool.map((q) => q.id));
    expect(pool).toContain(chooseQuestion(pool, seen, seededRandom(1)));
  });

  it('fills a full board in pick order', () => {
    const bank = buildBank(cats, [...full('history'), ...full('sport')]);
    const cols = fillBoard(bank, ['sport', 'history'], new Set(), seededRandom(7));
    expect(cols.map((c) => c.categoryId)).toEqual(['sport', 'history']);
    expect(cols[0].tiles.map((t) => [t.points, t.question.category, t.question.points])).toEqual([
      [200, 'sport', 200],
      [400, 'sport', 400],
      [600, 'sport', 600],
    ]);
  });
});
