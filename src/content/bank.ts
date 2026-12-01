import { TIERS, type Category, type Points } from '../game/types';
import type { RawQuestion } from './validate';

export const MIN_PER_TIER = 3;

export interface Bank {
  /** Categories that can be offered (enough verified questions in every tier). */
  categories: Category[];
  questions: RawQuestion[];
}

/**
 * Keep only verified questions (unless drafts are explicitly allowed for local debugging)
 * and only the categories with at least MIN_PER_TIER of them in each tier.
 */
export function buildBank(
  categories: Category[],
  questions: RawQuestion[],
  { includeDrafts = false }: { includeDrafts?: boolean } = {},
): Bank {
  const usable = questions.filter((q) => q.verified || includeDrafts);
  const count = (cat: string, points: Points) =>
    usable.filter((q) => q.category === cat && q.points === points).length;
  const offered = categories.filter((c) => TIERS.every((p) => count(c.id, p) >= MIN_PER_TIER));
  const ids = new Set(offered.map((c) => c.id));
  return { categories: offered, questions: usable.filter((q) => ids.has(q.category)) };
}
