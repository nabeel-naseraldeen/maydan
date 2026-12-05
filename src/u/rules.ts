/** U rule values, kept in one place. */
export const U_RULES = {
  handSize: 7,
  /** First to this many points wins the match. */
  target: 500,
  turnMs: 30_000,
  /** Pause on the round result before the next round deals. */
  roundEndMs: 7_000,
  catchPenalty: 2,
} as const;

/** Match lengths the players can choose: a number of rounds, or 0 for first to the target. */
export const U_ROUND_CHOICES = [1, 3, 5, 7, 0] as const;

/** A valid match length (anything else plays to the target). */
export const uRounds = (n: unknown): number =>
  (U_ROUND_CHOICES as readonly unknown[]).includes(n) ? (n as number) : 0;
