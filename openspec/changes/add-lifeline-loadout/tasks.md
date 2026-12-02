# Tasks

## 1. Rules
- [x] 1.1 Nine-option `Lifelines`, `config.chooseLifelines`, `loadout` phase and `chooseLifelines` action (exactly 3 distinct kinds; both seats; then categories); classic three when off or missing; verify unit tests including an older state
- [x] 1.2 `canUseLifeline` limited to the seat's loadout with the timing rules; buzzer mode allows only double points; verify unit tests
- [x] 1.3 Extra time, block the steal and two answers (two options in one answer) in the reducer; verify unit tests for each scenario in the spec
- [x] 1.5 Freeze and steal the turn in the reducer (and steal-the-turn intents from the player not on turn through the host); verify unit tests for each scenario in the spec
- [x] 1.4 Swap question: replacement chosen by the host engine (same category and points, not on the board, prefer unseen), validated by the reducer, stage restarted; verify unit tests including no replacement available

## 2. Screens
- [x] 2.1 Loadout screen (online: own seat then waiting; local: pass the phone between seats), with the classic three preselected; enable "choose help options" in new-match setup; verify in the browser locally and in a two-window online match
- [x] 2.2 Help-option buttons and score-card marks show only the chosen options, with names and icons for the six new ones; steal the turn shown to the player not on turn; two-answer selection (mark then submit); verify screenshots at 360 px
- [x] 2.3 Lobby condition no longer depends on the category phase; verify a two-window online match reaches the loadout and then category selection

## 3. Progress and release
- [x] 3.1 Badge rules: "all help options" means all three chosen; "win without help" counts all nine; verify unit tests
- [ ] 3.2 Lint, typecheck, tests, build and CI green; merge, confirm the deployed build and release a new APK version
