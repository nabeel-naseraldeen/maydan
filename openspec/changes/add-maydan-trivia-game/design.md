# Design

## Context

The repository starts empty apart from OpenSpec. See proposal.md (Why) for motivation. Constraints that shape the approach:

- Nothing is built or stored on the owner's laptop. Development happens in a cloud environment (Claude Code in the cloud via Claude desktop, or GitHub Codespaces); builds run in GitHub Actions; the PWA is served by GitHub Pages.
- GitHub Pages serves static files only, so a live relay between the two players must come from outside GitHub. Supabase (free tier) was chosen for this.
- One codebase must serve both the Android APK and the PWA (iPhone, desktop).
- The repository is public.

## Goals / Non-Goals

**Goals:**
- One TypeScript web codebase, wrapped for Android without forking the game logic.
- Turn-based networking that tolerates mobile-network lag and reconnects.
- A cloud development environment that never needs the Android SDK; APKs are built only in Actions.
- Content (questions) editable without touching code.

**Non-Goals:**
- Server-side validation of answers or anti-cheat (the client knows the answers; acceptable among friends).
- Native-only features (push notifications, in-app purchases).
- Supporting browsers older than the last two major versions of Safari, Chrome and Firefox.

## Decisions

### D1. UI: Preact + TypeScript + Vite, not Phaser
Phaser was the earlier default when the game type was unknown. A trivia game is text-heavy and mostly static screens: board, question card, scores. HTML/CSS handles right-to-left layout, Arabic text shaping, font fallback, accessibility and responsive layout natively, whereas a canvas engine needs workarounds for each. Preact (~4 KB) gives component state without a heavy framework; CSS transitions cover the animations (tile flip, timer bar, score change).
- Alternatives: Phaser (weak RTL/text tooling for this use), React (larger for no gain), vanilla DOM (state handling gets messy with rooms + timers).

### D2. Game logic as a pure, deterministic reducer
All rules live in a framework-free module: `(state, action) -> state`. The UI renders state; the network layer only transports actions and snapshots. This makes the rules unit-testable without a browser or network, and keeps the APK and PWA identical.

### D3. Networking: Supabase Realtime, host-authoritative
```
  Host (room creator)                 Supabase                      Guest
  +------------------+   broadcast   +-----------------+  broadcast  +---------+
  | reducer = truth  | <-----------> | channel room:K7Q| <---------> | renders |
  | applies actions  |               +-----------------+             | sends   |
  | saves snapshot   | ---- upsert -->  table rooms (state jsonb,    | intents |
  +------------------+                  version, expires_at)         +---------+
```
- The host applies both players' actions through the reducer and broadcasts the new state with an incrementing `version`; the guest sends intents only (pick tile, answer, use lifeline).
- After each change the host upserts the snapshot into a `rooms` table. A rejoining player (host or guest) loads the latest snapshot, then resubscribes. If the host is gone longer than the grace period, the guest is told the match is paused and can wait for the host to return.
- Presence on the channel shows whether the opponent is connected.
- Identity: Supabase anonymous sign-in gives each device a stable user id; row-level security lets only the two seated players read or write their room.
- Room codes: 4 characters from an unambiguous alphabet (no 0/O, 1/I/L), uppercase Latin for easy sharing over chat. Rooms expire 24 hours after the last update; a daily scheduled cleanup deletes expired rows.
- Alternatives: PeerJS/WebRTC (third-party signalling with no uptime guarantee, NAT failures without TURN), own server (operational overhead).

### D4. Question bank as JSON in the repo
- One file per category: `content/questions/<category-id>.json`, plus `content/categories.json` (id, Arabic name, icon).
- Question record: `id`, `category`, `points` (200|400|600), `question`, `options` (exactly 4 strings), `answer` (index 0-3), `source` (URL), `verified` (boolean), optional `note`.
- A schema check runs in CI and fails the build on malformed records, duplicate ids, or duplicate options within a question.
- The build includes only `verified: true` questions. AI-drafted questions start as `verified: false` with a source URL. An AI fact-check pass confirms each fact (web search for any fact that is less than certain) and that its source page exists, then sets `verified: true`; anything doubtful stays `false` with a `note` explaining why, for the owner to decide. The owner chose this over reviewing every question by hand.
- Selection: the host picks questions for the board using a seeded shuffle; each device remembers recently seen question ids locally and the host avoids ids seen by either player when enough alternatives exist.
- Initial target: 6 categories x 3 tiers x 10 questions = 180. Initial categories: تاريخ (History), جغرافيا (Geography), علوم (Science), أدب (Literature), رياضة (Sport), أكل (Food).
- Content rules: no time-sensitive facts (current office holders, current champions); exactly one defensible correct option; distractors plausible but clearly wrong per the source.

### D5. Match format (proposed defaults, tunable later)
- Each player picks 3 of the available categories in turn (no duplicates) -> 6 columns x 3 tiers = 18 tiles.
- The player on turn picks a tile and has 30 seconds to answer.
- Wrong answer or timeout: the opponent gets a 15-second steal on the same question with the chosen wrong option removed, for the same points.
- Turn passes to the other player after every tile, regardless of outcome.
- No negative points. Lifelines, one use each per player per match: حذف إجابتين (remove two wrong options), نقاط مضاعفة (double the points of the next tile, declared before it opens), تقليص الوقت (halve the opponent's time on their next tile).
- The match ends when all tiles are used; equal scores are a draw.
- Timers run on the host's clock; the guest displays a countdown from the host's `deadline` timestamp, so lag shortens the guest's view slightly but never extends it.

### D6. Arabic UI
- `<html lang="ar" dir="rtl">`, CSS logical properties throughout (`margin-inline-start`, not `margin-left`).
- Fonts Tajawal (UI) and optionally Cairo (headings), self-hosted under the SIL Open Font License so they work offline and inside the APK.
- Digits: Arabic-Indic (٠١٢٣) by default via `Intl.NumberFormat('ar-EG')`, with a setting to switch to Western digits; room codes always Latin.
- Minimum touch target 48x48 CSS px; layouts tested at 360 px width and on desktop.

### D7. PWA
- `vite-plugin-pwa` generates the manifest and a Workbox service worker that precaches the app shell, fonts and question bank, so the app opens offline and shows a "needs internet to play online" state.
- Served at `https://nabeel-naseraldeen.github.io/maydan/`; Vite `base` is `/maydan/`.
- Manifest: name "ميدان", `dir: rtl`, `lang: ar`, `display: standalone`, portrait orientation, maskable icons.
- iOS has no install prompt: on iOS Safari (not standalone) the app shows a one-time guide ("Share -> Add to Home Screen" in Arabic).

### D8. Android via Capacitor, built only in Actions
- Capacitor wraps the same `dist/` output; app id `io.github.nabeelnaseraldeen.maydan`, portrait-locked.
- The `android/` project is generated and committed once; the development environment never needs the Android SDK.
- Release workflow on tag `v*`: install JDK 17 and Android SDK on the runner, build web, `cap sync android`, Gradle `assembleRelease`, sign with the keystore from secrets, attach `maydan-<version>.apk` to the GitHub Release. `versionCode` derives from the tag.
- Keystore: generated once in the cloud dev environment with `keytool`, stored as base64 in secret `ANDROID_KEYSTORE_B64` with `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. The owner keeps an extra backup of the keystore in a password manager; losing it means users must uninstall to update.

### D9. CI/CD on GitHub Actions
- `ci.yml` (every push and PR): typecheck, lint, unit tests (reducer, room codes, digit formatting), question-bank schema check, build.
- `pages.yml` (push to `main`): build with production Supabase config and deploy `dist/` to GitHub Pages.
- `release.yml` (tag `v*`): the Android flow in D8.
- `cleanup.yml` (daily schedule): delete expired rooms in Supabase using a service-role secret.
- Supabase URL and publishable key come from Actions secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY` at build time; the database schema and RLS policies live as SQL migrations under `supabase/migrations/`.

## Risks / Trade-offs

- [Answers are visible in the public repo and the client] -> Accepted for a friends game; server-held answers can come later if needed.
- [Supabase free projects pause after a week of inactivity] -> The daily cleanup workflow also keeps the project active; the README documents how to resume a paused project.
- [Host leaves mid-match] -> The snapshot is persisted after every change; when the host returns the match resumes. Host migration is out of scope.
- [iOS may evict PWA storage after weeks unused] -> Only the device id and recently seen questions live locally; losing them is harmless.
- [AI-drafted questions contain errors] -> `verified` gate plus a required source URL; an AI fact-check sets `verified` and flags doubtful items for the owner. Residual risk: a wrong answer the fact-check misses can ship; players can report it and it is fixed as a content change.
- [Sideloaded APK warnings scare players] -> README and release notes explain "install unknown apps" in Arabic and English.
- [Lost signing keystore] -> Backup outside GitHub, as noted in D8.

## Migration Plan

New project, nothing to migrate. Rollback for the PWA: re-run the Pages deployment from an earlier commit. Rollback for the APK: users install the earlier release's APK (same signing key, lower `versionCode` requires uninstall first).

## Open Questions

- Visual identity (colour palette, logo, icon) can be chosen during implementation without changing specs.
- Exact category list beyond the initial six can grow over time as content.
