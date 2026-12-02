# Design

## Context

- Sounds are synthesized with the Web Audio API in `src/ui/sound.ts`; `soundEvents(prev, next)` derives sounds from state changes, so both devices hear the same events without extra messages. Five sounds exist; settings hold one `sound` flag.
- Motion is CSS keyframes in `src/ui/styles.css` (card pop-in, correct pulse, wrong shake, score bump, confetti, reaction float), all disabled under `prefers-reduced-motion`.
- The result screen shows only the winner and scores. The reducer keeps no history beyond `reveal` for the last tile.
- The Android app is a Capacitor wrapper; the web app also runs on iPhone Safari, which has no vibration API.

## Goals / Non-Goals

**Goals:** more sound and motion with no audio files and no impact on offline play; a match story (summary) and long-term rewards (badges, head-to-head) without accounts or a server.

**Non-Goals:** changing scoring or rules; online profiles; licensed music.

## Decisions

### D1. Derive feedback from state, as today
New events (tile open, golden reveal, lifeline used, turn change, streak) are detected by extending `soundEvents` into a general `feedbackEvents(prev, next, mySeats)` that returns sound, haptic and message cues. Both devices compute it from the same states, so no new network messages are needed. Reaction pops come from the existing reaction listener.
- Alternative: emit events from the reducer. Rejected: the reducer would carry UI concerns.

### D2. Match log in the reducer
`GameState.log: TileRecord[]` (`col, row, category, points, golden, attempts[{seat, option, correct, ms}], scoredBy, steal`) is appended in `resolve`. Answer time is `action.now - openedAt` (host clock), so the log is identical on both devices. `rematch` clears it; a missing `log` is treated as `[]`. Streaks, the summary and achievements are pure functions of the log, unit-tested without a browser.
- Alternative: count stats in the UI. Rejected: a rejoining device would lose the counts.

### D3. Streaks are derived, not stored
A player's current streak is computed from the log (consecutive correct answers by that seat; any wrong answer or own timeout resets it). Nothing changes in scoring.

### D4. Haptics
A tiny `haptics.ts`: in the Android app use `@capacitor/haptics` (impact/notification styles); in browsers use `navigator.vibrate` with short patterns; otherwise a no-op. `canVibrate()` controls whether the setting is shown; in browsers it also requires a touch device, because desktop Chrome exposes the API without being able to vibrate. Vibration only follows this device's own outcomes (own answer, own win), not the opponent's.

### D5. Music
A synthesized, slow, low-volume loop (a few oscillators following a short Arabic-maqam-flavoured phrase, e.g. Hijaz on D) started after a user gesture, faded in and out, paused on `visibilitychange`. Off by default; its own setting. Kept quiet and simple so it does not compete with effects.

### D6. Motion
CSS-first, as now:
- Board cascade: `animation-delay` per tile index.
- Tile-to-card expansion: a CSS scale-and-fade "expand" animation on the question card. (Implementation note: the View Transitions API was planned first, but Preact applies state updates asynchronously, so wrapping them in a view transition is unreliable; the CSS version works the same on every browser.)
- Score count-up: a small `useCountUp` hook with `requestAnimationFrame`.
- Timer pulse at 5 s, golden shimmer (gradient sweep), turn banner (slide in/out), streak flame (CSS flicker), staged result reveal (sequential delays).

All of it is behind the existing reduced-motion rule; the count-up jumps straight to the value under reduced motion.

### D7. Messages
`strings.ts` gains arrays of phrases (praise, encouragement, steal, comeback). The choice is deterministic from the tile id and round, so both players see the same phrase without syncing it.

### D8. Progress storage
`progress.ts` stores `{ badges: Record<id, earnedAt>, h2h: Record<opponentName, {w,l,d}>, counters }` in localStorage under one versioned key, wrapped in try/catch like the other settings. Badges are checked at match end (and the streak and golden badges as they happen) from the log plus counters (map correct, buzzer wins). Local "pass the phone" matches update badges for neither seat in particular: only online matches count towards badges and head-to-head, so badges mean "you", not "this phone".

## Risks / Trade-offs
- [Sensory overload] -> Every new sound is under 400 ms and quieter than the answer sounds; music is off by default; effects and music have separate switches.
- [Old Android WebViews without View Transitions] -> Fallback animation; feature-detected.
- [Name-based head-to-head] -> Different friends with the same name share a record; acceptable for a friends game, and noted on the screen ("حسب الاسم").
- [Battery] -> Music stops in the background; animations are CSS.

## Migration Plan
State gains `log`; rooms saved earlier load with an empty log. Settings gain `music` (default off) and `haptics` (default on); existing settings keep their values. No server changes.

## Open Questions
- None blocking. The badge list can be tuned during implementation without spec changes, as long as the minimum set in the spec is kept.
