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
