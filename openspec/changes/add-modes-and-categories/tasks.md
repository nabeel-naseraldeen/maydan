# Tasks

## 1. Rules engine
- [x] 1.1 Match config (2/3/4 per player, 3 or 4 levels) with defaults for older states; verify unit tests
- [x] 1.2 800-point level and boards with 4 rows; verify unit tests
- [x] 1.3 Golden tile (double value, combines with double points, steal gets golden value); verify unit tests
- [x] 1.4 Buzzer mode (buzz stage, lock-out on wrong answer, nobody scores when both wrong or time out, lifeline limits); verify unit tests

## 2. Online
- [x] 2.1 Fair buzzer timing (tap time on host clock, 400 ms collection window, tap order); verify unit tests with a delayed guest
- [x] 2.2 Quick reactions over the room channel with a one-per-second limit; verify unit tests

## 3. Screens
- [x] 3.1 New-match settings (length, levels, mode; buzzer only online); verify in the browser
- [x] 3.2 Board for up to 8 columns and 4 rows at 360 px and 1280 px; verify screenshots and 48 px tiles
- [x] 3.3 Golden tile reveal, buzzer stage and reactions on the question screen; verify a full online buzzer match in two browser windows

## 4. Content
- [x] 4.1 `flag` and `reasoning` fields in the schema and content check; flags bundled on demand; verify tests
- [x] 4.2 Source check covers Arabic Wikipedia, Wiktionary and Wikiquote; verify on GitHub
- [x] 4.3 13 new categories (6 per level at 200–600, 4 at 800) and 4 questions at 800 for each existing category; verify `check:content`, fact-check and the sources workflow

## 5. Release
- [ ] 5.1 Lint, typecheck, tests, build and CI green; merge to main and confirm the deployed build contains the new categories
