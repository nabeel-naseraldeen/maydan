# Proposal

## Why

The game plays correctly but feels quiet: five short sounds, a few CSS animations, and a result screen that only shows the winner. Matches end without a story of what happened, and nothing rewards coming back. More feedback and small rewards make each answer feel like a moment and give players a reason to start the next match.

## What Changes

- **Richer sound set** (still synthesized, works offline): tile open, golden-tile fanfare, lifeline used, turn change, reaction pop, streak, and a countdown that rises in pitch in the last five seconds. Separate on/off for sound effects and for optional background music (off by default).
- **Haptics**: short vibrations on answer, wrong answer, golden tile and win, on Android (app and browser) where supported; a setting to turn them off.
- **More motion**: board entrance cascade, tile flip that expands into the question card, golden-tile shimmer reveal, score count-up, timer bar pulse when time is low, turn-change sweep, streak flame on the score card, result screen reveal sequence. All of it respects reduced motion.
- **Encouraging messages**: varied short Arabic phrases on correct answers, near-misses and steals; a comeback message for the trailing player late in the match.
- **Answer streaks**: consecutive correct answers by a player are shown as a streak (visual and sound only; **scoring does not change**).
- **Match summary**: after the result, each player's correct answers, steals, fastest answer, best category and longest streak.
- **Achievements** (stored on the device): about 12 badges such as first win, a streak of five, golden-tile hunter, map master and buzzer champion, with a badges screen and a one-time celebration when earned.
- **Head-to-head record**: wins, losses and draws against each opponent name, kept on the device and shown on the result screen.
- Out of scope: changes to scoring or rules, online leaderboards or accounts, recorded audio or licensed music, push notifications.

## Capabilities

### New Capabilities
- `player-progress`: match summary, achievements and head-to-head records kept on the device.

### Modified Capabilities
- `game-feedback`: more sounds, background music, haptics, more animations, streaks and encouraging messages.
- `game-session`: the match keeps a per-tile log (who answered, correct or not, answer time, steal, golden) that the summary and achievements read.
- `arabic-ui`: settings for music and haptics; badges screen; result screen with summary.

## Impact

- `src/game` reducer gains a match log in the state; older saved rooms without it still load (the log starts empty).
- New dependency for the Android app: `@capacitor/haptics` (MIT); the web uses `navigator.vibrate` where available (not on iPhone browsers).
- Local storage gains achievements and head-to-head records; losing it only loses badges.
- Bundle grows slightly (no audio files).
