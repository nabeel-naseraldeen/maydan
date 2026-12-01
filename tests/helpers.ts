import {
  buildBoard,
  createGame,
  reduce,
  type GameState,
  type Points,
  type Question,
} from '../src/game';

export const CATS = ['history', 'geography', 'science', 'literature', 'sport', 'food'];

/** Fake question: correct option is always index 1. */
export function q(categoryId: string, points: Points): Question {
  return {
    id: `${categoryId}-${points}`,
    category: categoryId,
    points,
    question: `?${categoryId}${points}`,
    options: ['a', 'b', 'c', 'd'],
    answer: 1,
  };
}

/** A game with categories picked (A: history, science, food; B: sport, geography, literature) and board set. */
export function boardGame(): GameState {
  let s = createGame(CATS, ['A', 'B']);
  const order = ['history', 'sport', 'science', 'geography', 'food', 'literature'];
  order.forEach((c, i) => {
    s = reduce(s, { type: 'pickCategory', seat: (i % 2) as 0 | 1, categoryId: c });
  });
  return reduce(s, { type: 'setBoard', columns: buildBoard(s.picks, q) });
}

export const T0 = 1_000_000;
