# Tasks

## 1. Rules
- [ ] 1.1 Seven-option `Lifelines`, `config.chooseLifelines`, `loadout` phase and `chooseLifelines` action (exactly 3 distinct kinds; both seats; then categories); classic three when off or missing; verify unit tests including an older state
- [ ] 1.2 `canUseLifeline` limited to the seat's loadout with the timing rules; buzzer mode allows only double points; verify unit tests
- [ ] 1.3 Extra time, block the steal and two answers in the reducer; verify unit tests for each scenario in the spec
- [ ] 1.4 Swap question: replacement chosen by the host engine (same category and points, not on the board, prefer unseen), validated by the reducer, stage restarted; verify unit tests including no replacement available

## 2. Screens
- [ ] 2.1 Loadout screen (online: own seat then waiting; local: pass the phone between seats), with the classic three preselected; enable "choose help options" in new-match setup; verify in the browser locally and in a two-window online match
- [ ] 2.2 Help-option buttons and score-card marks show only the chosen options, with names and icons for the four new ones; verify screenshots at 360 px
- [ ] 2.3 Lobby condition no longer depends on the category phase; verify a two-window online match reaches the loadout and then category selection

## 3. Progress and release
- [ ] 3.1 Badge rules: "all help options" means all three chosen; "win without help" counts all seven; verify unit tests
- [ ] 3.2 Lint, typecheck, tests, build and CI green; merge, confirm the deployed build and release a new APK version
