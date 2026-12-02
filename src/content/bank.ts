import { ALL_TIERS, type Category, type Points } from '../game/types';
import type { RawQuestion } from './validate';

export const MIN_PER_TIER = 3;

/** A category as offered in a build: `tiers` is how many levels it can fill (3 or 4). */
export interface BankCategory extends Category {
  tiers: number;
}

export interface Bank {
  /** Categories that can fill at least the 200-600 levels. */
  categories: BankCategory[];
  questions: RawQuestion[];
}

/**
 * Keep only verified questions (unless drafts are explicitly allowed for local debugging)
 * and only categories with at least MIN_PER_TIER of them in each of 200, 400 and 600.
 * A category that also has MIN_PER_TIER at 800 is marked as able to fill 4 levels.
 */
export function buildBank(
  categories: Category[],
  questions: RawQuestion[],
  { includeDrafts = false }: { includeDrafts?: boolean } = {},
): Bank {
  const usable = questions.filter((q) => q.verified || includeDrafts);
  const count = (cat: string, points: Points) =>
    usable.filter((q) => q.category === cat && q.points === points).length;
  const offered: BankCategory[] = [];
  for (const c of categories) {
    let tiers = 0;
    while (tiers < ALL_TIERS.length && count(c.id, ALL_TIERS[tiers]) >= MIN_PER_TIER) tiers++;
    if (tiers >= 3) offered.push({ ...c, tiers });
  }
  const ids = new Set(offered.map((c) => c.id));
  return { categories: offered, questions: usable.filter((q) => ids.has(q.category)) };
}

/** Categories that can be offered for a match using `tiers` levels. */
export const categoriesFor = (bank: Bank, tiers: number): BankCategory[] =>
  bank.categories.filter((c) => c.tiers >= tiers);
