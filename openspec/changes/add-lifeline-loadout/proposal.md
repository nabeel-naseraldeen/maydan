# Proposal

## Why

Every player has the same three help options in every match, so matches start to feel alike. Letting each player choose their own set from a wider list adds strategy before the first tile and new turning points during the match.

## What Changes

- **Six new help options**, each usable once per match in classic mode:
  - **تبديل السؤال** (swap question): replace the open question with another one of the same category and points; the timer restarts.
  - **وقت إضافي** (extra time): add 15 seconds to the current answer.
  - **منع السرقة** (block the steal): if the player then answers wrongly or runs out of time, the opponent gets no steal.
  - **إجابتان** (two answers): the player picks two options at once and scores if either is right.
  - **تجميد** (freeze): used on the player's own turn; during the opponent's next question the opponent cannot use any help option.
  - **خطف الدور** (steal the turn): used on the opponent's turn before they open a tile; the player picks and answers that tile instead, then the turn returns to the opponent.
- **Choosing a set (loadout)**: before category selection, each player picks 3 of the 9 help options (the 3 existing ones plus the 6 new). The classic three are preselected, so accepting them is one tap. Only chosen options appear during the match.
- **BREAKING (rules)**: the set of help options is no longer fixed. Matches saved by earlier versions keep the classic three.
- Buzzer mode is unchanged: only "double points" is available there, since the new options rely on a single answerer and a steal.
- The "use all help options" badge now means all three options the player chose; "win without help" counts all nine.
- Out of scope: changing the number of options per player.

## Capabilities

### Modified Capabilities
- `game-session`: help-option loadout and the six new help options.
- `arabic-ui`: loadout screen and showing only chosen options.
- `player-progress`: badge rules follow the chosen options.

## Impact

- Game state: `used` covers nine options; new `loadout: [kinds[], kinds[]]`; new `loadout` phase before category selection; `frozen` seat; active tile gains block-steal and two-answer flags; answers may carry two options.
- Host engine picks the replacement question for swap (randomness stays out of the reducer).
- Online sync unchanged (choices and help options travel as existing intents).
