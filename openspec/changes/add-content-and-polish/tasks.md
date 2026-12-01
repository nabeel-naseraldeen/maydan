# Tasks

## 1. Maps
- [x] 1.1 Add `world-atlas`, `topojson-client` and `d3-geo`; render a country-highlight SVG map component; verify a map question renders offline at 360 px and 1280 px
- [x] 1.2 Add the optional `map` field to the schema and content check (must match a map id); verify the check rejects an unknown id
- [x] 1.3 Add the maps category with 10 questions per tier; verify `check:content` passes

## 2. More questions
- [x] 2.1 Add 5 questions per tier to each of the six original categories (90); verify `check:content` passes
- [x] 2.2 Add animals and inventions-and-technology categories with 10 questions per tier (60); verify `check:content` passes
- [x] 2.3 Fact-check the new questions and confirm every source page exists with the sources workflow; mark verified

## 3. Feedback
- [ ] 3.1 Synthesized sounds for correct, wrong, steal, countdown and match end, with a remembered mute setting; verify with unit tests for the event detection and a manual listen
- [x] 3.2 Animations for reveal, score change and result, reduced under prefers-reduced-motion; verify in the browser
- [x] 3.3 Home screen logo; verify screenshot

## 4. Online
- [x] 4.1 Classify online failures and show specific Arabic messages; verify unit tests for each class
- [x] 4.2 Re-send unacknowledged guest moves and re-sync on resume/reconnect; verify unit tests with a lossy channel

## 5. Release
- [x] 5.1 Lint, typecheck, tests, build and CI green; verify a full local match in the browser
