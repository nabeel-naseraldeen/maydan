import { TIERS, type Column, type Question } from './types';

/**
 * Build the board columns in pick order from one question per tier per category.
 * `pickQuestion` supplies the question for a category and tier (see content/selection).
 */
export function buildBoard(
  picks: string[],
  pickQuestion: (categoryId: string, points: (typeof TIERS)[number]) => Question,
): Column[] {
  return picks.map((categoryId) => ({
    categoryId,
    tiles: TIERS.map((points) => ({
      points,
      question: pickQuestion(categoryId, points),
      closed: false,
      wonBy: null,
    })) as Column['tiles'],
  }));
}
