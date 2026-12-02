# Proposal

## Why

Every player has the same three help options in every match, so matches start to feel alike. Letting each player choose their own set from a wider list adds strategy before the first tile and new turning points during the match.

## What Changes

- **Four new help options**, each usable once per match on the player's own question in classic mode:
  - **تبديل السؤال** (swap question): replace the open question with another one of the same category and points; the timer restarts.
  - **وقت إضافي** (extra time): add 15 seconds to the current answer.
  - **منع السرقة** (block the steal): if the player then answers wrongly or runs out of time, the opponent gets no steal.
  - **إجابتان** (two answers): the player may pick a second option if the first is wrong.
- **Choosing a set (loadout)**: before category selection, each player picks 3 of the 7 help options (the 3 existing ones plus the 4 new). The classic three are preselected, so accepting them is one tap. Only chosen options appear during the match.
- **BREAKING (rules)**: the set of help options is no longer fixed. Matches saved by earlier versions keep the classic three.
- Buzzer mode is unchanged: only "double points" is available there, since the new options rely on a single answerer and a steal.
- The "use all help options" badge now means all three options the player chose; "win without help" counts all seven.
- Out of scope: freeze and steal-the-turn (suggested earlier, not chosen), changing the number of options per player.

## Capabilities

### Modified Capabilities
- `game-session`: help-option loadout and the four new help options.
- `arabic-ui`: loadout screen and showing only chosen options.
- `player-progress`: badge rules follow the chosen options.

## Impact

- Game state: `used` covers seven options; new `loadout: [kinds[], kinds[]]`; new `loadout` phase before category selection; active tile gains flags for block-steal and second answer.
- Host engine picks the replacement question for swap (randomness stays out of the reducer).
- Online sync unchanged (choices and help options travel as existing intents).
