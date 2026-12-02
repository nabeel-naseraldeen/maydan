import { ALL_TIERS, type Column, type Points, type Question } from './types';

/**
 * Build the board columns in pick order, one question per level per category.
 * `pickQuestion` supplies the question for a category and level (see content/select).
 * `golden`, if given, marks one tile as the hidden golden tile.
 */
export function buildBoard(
  picks: string[],
  pickQuestion: (categoryId: string, points: Points) => Question,
  tiers = 3,
  golden?: { col: number; row: number },
): Column[] {
  return picks.map((categoryId, col) => ({
    categoryId,
    tiles: ALL_TIERS.slice(0, tiers).map((points, row) => ({
      points,
      question: pickQuestion(categoryId, points),
      closed: false,
      wonBy: null,
      ...(golden && golden.col === col && golden.row === row ? { golden: true } : {}),
    })),
  }));
}
