# Proposal

## Why

Players want matches of different lengths, a faster head-to-head way to play, more surprises on the board, a way to react to each other during an online match, and many more topics to choose from.

## What Changes

- **Match settings** chosen when a room is created: length (2, 3 or 4 categories per player) and levels (200–600, or 200–800 with a new 800-point level).
- **Buzzer mode** (online only): after a tile is opened, both players may answer; the first correct answer scores, and a wrong answer locks that player out of the question.
- **Golden tile**: one hidden tile per board is worth double; it is revealed when opened.
- **Quick reactions**: a row of six emoji that briefly appear on both screens during an online match.
- **13 new categories**: flags (picture questions), proverbs, riddles, world landmarks, space, the human body, Arabic language, classic Arab cinema, TV and music, football history, capitals, maths and logic, "who said it?", and Islamic knowledge.
- **800-point questions** for every category.
- Out of scope: teams, host/TV mode, photo questions other than flags, new lifelines.

## Capabilities

### Modified Capabilities
- `game-session`: match settings, 800 level, golden tile, buzzer mode.
- `question-bank`: flag questions, reasoning questions without a source, new categories, 800-level content.
- `online-rooms`: fair buzzer timing, quick reactions.
- `arabic-ui`: settings screen for a new match, board layout for up to 8 columns and 4 rows.

## Impact

- Game state gains a `config`; saved rooms from earlier versions load with the classic defaults.
- New dependency: `flag-icons` (MIT) for flag artwork; only flags used by verified questions are bundled.
- The source check also covers Arabic Wikipedia, Wiktionary and Wikiquote.
