/**
 * Saudi Hand rule values. Tables differ on some of these; keep every
 * adjustable number here so a confirmed variant is a one-place change.
 */
export const HAND_RULES = {
  rounds: 5,
  dealSize: 14,
  openPoints: 51,
  win: -30,
  handWin: -60,
  neverOpened: 100,
  jokerLeft: 15,
  aceLeft: 11,
  maxJokersPerMeld: 1,
  turnMs: 60_000,
  /** Pause on the round result before the next round deals. */
  roundEndMs: 8_000,
} as const;
