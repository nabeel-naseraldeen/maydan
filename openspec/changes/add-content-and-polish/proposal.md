# Proposal

## Why

After the first release, three gaps showed up in real use: the question bank is small enough that repeats will appear after a few matches, the game gives little feedback beyond text, and online errors are reported only as "something went wrong". The first two-device match also stalled after one question with no saved progress, which points at moves being lost when a phone suspends the app.

## What Changes

- A new **maps** category whose questions show a map with one country highlighted, rendered from bundled map data so it works offline and in the APK.
- Two more new categories, **animals** (حيوانات) and **inventions and technology** (اختراعات وتقنية), and 5 more questions per point value in each existing category: 180 new questions, 360 in total.
- Short synthesized sound effects (correct, wrong, steal, last seconds, win) with a mute setting, and animations for answers, score changes and the result.
- Specific Arabic error messages for online failures (sign-in disabled, server refused, timeout, no connection).
- Online reliability: the guest re-sends a move the host has not acknowledged, and both sides re-sync when the app returns to the foreground or the connection recovers.
- A logo on the home screen built from the existing icon.
- Out of scope: user-chosen branding, recorded audio, maps for other categories.

## Capabilities

### New Capabilities
- `game-feedback`: sound effects, mute setting and feedback animations.

### Modified Capabilities
- `question-bank`: optional map attached to a question; new categories.
- `arabic-ui`: map rendering, logo, specific error messages.
- `online-rooms`: move re-sending and re-sync after suspend or reconnect.

## Impact

- New dependencies: `world-atlas` (country shapes, ISC), `topojson-client` and `d3-geo` (ISC) for drawing maps; about 60 KB added to the bundle.
- Question files gain an optional `map` field; the content check validates it against the map data.
- No database or workflow changes.
