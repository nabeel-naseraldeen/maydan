# Tasks

## 1. Match log and derived stats
- [x] 1.1 Add `log` to the game state, appended when a tile closes (attempts with correctness and answer time, steal, golden, category, points), cleared on rematch, empty for older saved rooms; verify unit tests including a steal, a buzzer lock-out and an old state without `log`
- [x] 1.2 Pure functions for current streak, longest streak and the match summary (correct/answered, steals, fastest correct answer, best category); verify unit tests

## 2. Sound, music and haptics
- [x] 2.1 Extend sound detection to tile open, golden reveal, lifeline used, turn change and streak, and make the last-five-seconds ticks rise in pitch; verify unit tests for each event
- [x] 2.2 Synthesized background music loop (off by default, pauses in the background) with its own setting; verify the setting persists after reload and music stops when the tab is hidden
- [ ] 2.3 Haptics: Capacitor plugin in the Android app, `navigator.vibrate` in browsers, no-op elsewhere; vibration setting hidden when unsupported; verify unit tests with mocked APIs and that the Android build passes in CI

## 3. Motion and messages
- [x] 3.1 Board entrance cascade, tile-to-question expansion (View Transitions with fallback), golden shimmer, timer pulse, turn-change banner; verify in the browser at 360 px and with reduced motion enabled
- [x] 3.2 Score count-up and streak flame on the score card; verify in the browser and that reduced motion shows final values immediately
- [x] 3.3 Varied Arabic praise, encouragement and steal phrases chosen the same on both devices, plus a once-per-match comeback message; verify unit tests for determinism and the comeback trigger

## 4. Progress
- [x] 4.1 Result screen: staged reveal and match summary for both players; verify a full local match in the browser shows correct numbers
- [x] 4.2 Achievements (at least the nine in the spec) checked during and at the end of online matches, celebrated once, stored on the device; verify unit tests for each badge rule and that a badge is not celebrated twice
- [x] 4.3 Head-to-head record per opponent name for online matches, shown on the result screen; verify unit tests and a two-window online match updating both devices' records
- [x] 4.4 Badges screen linked from home, and settings for effects, music and vibration; verify screenshots at 360 px and 1280 px

## 5. Release
- [ ] 5.1 Lint, typecheck, tests, build and CI (including Android) green; merge, confirm the deployed build, and release a new APK version
