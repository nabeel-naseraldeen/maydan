# Proposal

## Why

After testing on a phone, the owner found the background music unsuitable, every reaction sounds the same, the newest categories repeat quickly, and pages scroll: when a player has scrolled down, a reaction shown on the score card at the top is never seen.

## What Changes

- **BREAKING (feature removed)**: background music and its settings are removed.
- Each of the six reactions plays its own synthesized sound (clap, laugh, "ooh", whoosh, sad "wah-wah", "hmm").
- Game screens (help-option choice, category selection, board, question, reveal, result) fit the screen without scrolling; score cards become compact so reactions are always visible. Settings and badges fit common phones and only scroll on very small screens.
- 13 newest categories grow from 6 to 10 questions at 200, 400 and 600, and from 4 to 6 at 800 (182 new questions), fact-checked and source-checked.
- Out of scope: new categories, new reaction emoji.

## Capabilities

### Modified Capabilities
- `game-feedback`: music removed; per-reaction sounds.
- `arabic-ui`: no-scroll game layout and compact score cards.
- `question-bank`: more questions in the newest categories.

## Impact

- `src/ui/music.ts` deleted; settings drop `music`/`musicTrack` (stored values are ignored).
- `src/ui/sound.ts` gains reaction sounds; CSS layout of `.screen` and game screens reworked.
- 13 content files grow.
