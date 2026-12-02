import { buildBoard } from '../game/board';
import type { Column, Points, Question } from '../game/types';
import type { Bank } from './bank';
import type { RawQuestion } from './validate';
import { shuffle } from './rng';

/** Put the options in random order, keeping track of the correct one. */
export function shuffleOptions(q: RawQuestion, rand: () => number): Question {
  const order = shuffle([0, 1, 2, 3], rand);
  return {
    id: q.id,
    category: q.category,
    points: q.points,
    question: q.question,
    options: order.map((i) => q.options[i]) as Question['options'],
    answer: order.indexOf(q.answer),
    ...(q.map ? { map: q.map } : {}),
    ...(q.flag ? { flag: q.flag } : {}),
  };
}

/**
 * Choose a question for a tile, preferring ones not in `seen`;
 * reuse a seen question only when no unseen one exists.
 */
export function chooseQuestion(
  pool: RawQuestion[],
  seen: ReadonlySet<string>,
  rand: () => number,
): RawQuestion {
  if (pool.length === 0) throw new Error('No questions available for this tile');
  const fresh = pool.filter((q) => !seen.has(q.id));
  const from = fresh.length > 0 ? fresh : pool;
  return from[Math.floor(rand() * from.length)];
}

/** Fill a board for the picked categories with shuffled questions. */
export function fillBoard(
  bank: Bank,
  picks: string[],
  seen: ReadonlySet<string>,
  rand: () => number,
  tiers = 3,
): Column[] {
  // one hidden golden tile per board
  const golden = { col: Math.floor(rand() * picks.length), row: Math.floor(rand() * tiers) };
  return buildBoard(
    picks,
    (categoryId: string, points: Points) => {
      const pool = bank.questions.filter((q) => q.category === categoryId && q.points === points);
      return shuffleOptions(chooseQuestion(pool, seen, rand), rand);
    },
    tiers,
    golden,
  );
}
