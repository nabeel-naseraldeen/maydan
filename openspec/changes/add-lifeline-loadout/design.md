# Design

## Context

- Help options today: `Lifelines = { removeTwo, double, timeCut }`, `used: [Lifelines, Lifelines]`, `canUseLifeline(state, seat)` in `src/game/reducer.ts`; the host stamps `useLifeline` intents (`src/session/host.ts`); `LifelineBar` and the score-card marks list the three fixed options; badges `all_lifelines` and `no_lifeline_win` read the three flags (`src/ui/progress.ts`).
- Buzzer mode already restricts help to double points.
- Many tests create games directly and pick categories straight away.

## Decisions

### D1. Loadout is part of the match config, off for older states and direct tests
`GameConfig` gains `chooseLifelines?: boolean`. The new-match setup sets it to true. When true, `createGame` starts in a new phase `loadout`; `{ type: 'chooseLifelines', seat, kinds }` stores `state.loadout[seat]` (exactly 3 distinct kinds); when both are set the phase becomes `categories`. When false or missing (older saved rooms, existing tests), the loadout is the classic three and the match starts at `categories` as today. The online lobby condition changes from "phase is categories with no picks" to "the guest has not joined yet".

### D2. Seven options in one record
`Lifelines` grows to seven flags (`removeTwo, double, timeCut, swap, extraTime, blockSteal, twoAnswers`). Older `used` records lack the new keys, which read as unused. `canUseLifeline` returns availability for all seven: an option is available only if it is in the seat's loadout, unused, and its timing rule holds; in buzzer mode only `double`.

Timing: `double` on own turn before opening (as now); `timeCut` on own turn (as now); `removeTwo`, `swap`, `extraTime`, `blockSteal`, `twoAnswers` while answering own question in the answer stage.

### D3. Swap keeps randomness in the host
The reducer stays deterministic: the `useLifeline` action for `swap` carries the `replacement` question. The host engine picks it from the bank (same category and points, not already on the board, preferring unseen ids), shuffles its options, and applies the action. The reducer rejects a replacement of the wrong category or points. Effects: the tile's question is replaced, the stage restarts (`stageStart = now`, `deadline = now + limit`), hidden options are cleared.

### D4. Effects of the other new options
- `extraTime`: `deadline += 15 s` and `limit += 15 s` (so the timer bar stays proportional).
- `blockSteal`: sets `active.blockSteal`; a wrong answer or timeout in the answer stage then resolves the tile with nobody scoring instead of starting a steal.
- `twoAnswers`: sets `active.secondChance`; the first wrong pick in the answer stage is recorded, hidden and consumes the flag, and the stage continues with the same deadline. A later wrong pick (or timeout) follows the normal path; the steal hides every option the player got wrong.

The match log records all picks, so streaks and the summary need no change.

### D5. Screens
A loadout screen lists the seven options (name, icon, one-line description) as toggles with the classic three preselected and a confirm button enabled at exactly three. Online, each device shows it for its own seat and then "waiting for the opponent"; locally, seat 0 chooses, then a "pass the phone" prompt, then seat 1. `LifelineBar` and score-card marks iterate the seat's loadout instead of a fixed list.

## Risks / Trade-offs
- [Swap with no unused question left] -> Fall back to a seen question of the same category and points; if the category has no other question at that level, swap is not offered for that tile.
- [Strong combinations, e.g. two answers + remove two] -> Accepted; each is single-use and costs a loadout slot.

## Migration Plan
Older saved rooms and matches created without the setting keep the classic three and start at category selection. No storage or server changes.
