# Tasks

## 1. Sound
- [x] 1.1 Remove background music (module, settings, switch); stored music settings ignored; verify settings show no music option and no music plays
- [x] 1.2 Distinct synthesized sound per reaction, played on both devices when sound effects are on; verify unit test for the emoji-to-sound mapping and recordings of each sound

## 2. Layout
- [x] 2.1 Compact score cards (name, score, streak and help-option icons on two lines)
- [x] 2.2 Game screens fill the viewport without scrolling (help-option choice, categories, board up to 8x4, question with map/flag, reveal, result); verify in the browser at 360x640, 390x844 and 1280x800 that the page never scrolls, tiles are at least 48 px wide, and reactions are visible
- [x] 2.3 Settings and badges fit 390x844; verify screenshots

## 3. Content
- [x] 3.1 182 new questions (4 per level at 200-600 and 2 at 800 for each of the 13 newest categories); verify `check:content`, fact-check, and the sources workflow; mark verified

## 4. Release
- [ ] 4.1 Lint, typecheck, tests, build and CI green; merge, confirm the deployed build, and release a new APK version
