import type { GameState, Seat, TileRecord } from './types';

const logOf = (s: GameState | TileRecord[]): TileRecord[] => (Array.isArray(s) ? s : (s.log ?? []));

/** Every answer by `seat`, in match order. */
function answersOf(log: TileRecord[], seat: Seat) {
  return log.flatMap((t) =>
    t.attempts.filter((a) => a.seat === seat).map((a) => ({ ...a, tile: t })),
  );
}

/** Current run of consecutive correct answers by `seat` (a wrong answer or own timeout resets it). */
export function currentStreak(state: GameState | TileRecord[], seat: Seat): number {
  let n = 0;
  for (const a of answersOf(logOf(state), seat)) n = a.correct ? n + 1 : 0;
  return n;
}

export function longestStreak(state: GameState | TileRecord[], seat: Seat): number {
  let n = 0;
  let best = 0;
  for (const a of answersOf(logOf(state), seat)) {
    n = a.correct ? n + 1 : 0;
    best = Math.max(best, n);
  }
  return best;
}

export interface PlayerSummary {
  answered: number;
  correct: number;
  steals: number;
  /** Fastest correct answer in ms, or null if none. */
  fastestMs: number | null;
  /** Category where this player gained the most points, or null. */
  bestCategory: string | null;
  longestStreak: number;
}

export function playerSummary(state: GameState | TileRecord[], seat: Seat): PlayerSummary {
  const log = logOf(state);
  const answers = answersOf(log, seat);
  const correct = answers.filter((a) => a.correct);
  const byCategory = new Map<string, number>();
  for (const t of log) {
    if (t.scoredBy === seat)
      byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + t.gained);
  }
  let bestCategory: string | null = null;
  for (const [c, pts] of byCategory)
    if (bestCategory === null || pts > byCategory.get(bestCategory)!) bestCategory = c;
  return {
    answered: answers.length,
    correct: correct.length,
    steals: log.filter((t) => t.steal && t.scoredBy === seat).length,
    fastestMs: correct.length ? Math.min(...correct.map((a) => a.ms)) : null,
    bestCategory,
    longestStreak: longestStreak(log, seat),
  };
}
