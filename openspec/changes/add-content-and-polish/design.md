# Design

## Context
Builds on add-maydan-trivia-game: pure reducer, host-authoritative Supabase sync, JSON question bank with a build-time verified filter, Preact RTL UI.

## Decisions

### D1. Maps drawn from bundled TopoJSON
`world-atlas` (Natural Earth 1:50m countries, ids are ISO 3166-1 numeric codes) is bundled and drawn as SVG with `d3-geo`. A question carries `map: "<numeric id>"`. The view fits the highlighted country and its surroundings (bounding box padded by 150%, at least 25 degrees wide) with a Mercator projection; tiny countries also get a circle marker. The map is decorative-plus-content: options remain text, so screen readers get the question text, and the map has an Arabic label "خريطة".
- Alternatives: pre-rendered images per question (no flexibility, larger), online map tiles (fails offline and in the APK).

### D2. Sound via the Web Audio API
Short oscillator envelopes, created lazily after the first user gesture (browser autoplay rules). Each device plays sounds from state changes it observes, so both players hear the same events without extra messages.

### D3. Error classification
Online calls throw typed failures: `offline`, `auth_unavailable` (anonymous sign-in refused), `refused` (HTTP 401/403 or Postgres 42501), `timeout`, `unknown`. The UI maps each to an Arabic message.

### D4. Reliable guest moves
The guest keeps its last unacknowledged intent with the state version it was sent at. If no newer version arrives within 1.5 s it re-sends (up to 5 times). The reducer already ignores moves that are no longer valid, so a duplicate has no effect. On `visibilitychange` to visible and on channel re-subscribe, the guest sends hello (the host replies with its state) and the host re-publishes.

### D5. Content
180 new questions drafted under the same durable-fact rules and fact-checked like the first batch; sources are checked by the existing source workflow.

## Risks / Trade-offs
- [Map borders are political] -> Use the dataset's sovereign-country shapes only, ask about well-recognised countries, avoid disputed territories as answers.
- [Bundle size] -> Natural Earth 1:110m is used if 1:50m pushes the main bundle past ~400 KB.
