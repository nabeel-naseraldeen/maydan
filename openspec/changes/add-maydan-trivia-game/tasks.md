# Tasks

Tasks marked **(owner)** need the repository owner to act in a web browser (GitHub, Supabase) or to review content; everything else can be done by Claude in the cloud environment.

## 1. Project scaffold and CI

- [x] 1.1 Scaffold a Vite + Preact + TypeScript app at the repo root with `base: '/maydan/'`, `lang="ar" dir="rtl"`; verify `npm run build` produces `dist/index.html`
- [x] 1.2 Add ESLint, Prettier and Vitest with `npm run lint`, `npm run typecheck` and `npm test` scripts; verify all three pass on the empty app
- [ ] 1.3 Add a `.devcontainer/devcontainer.json` (Node 20 LTS, no Android SDK) so Codespaces works as an alternative to Claude cloud; verify the container builds in a Codespace
- [x] 1.4 Add `.github/workflows/ci.yml` running lint, typecheck, tests and build on push and pull request; verify the workflow is green on GitHub
- [ ] 1.5 Write `README.md` (Arabic and English) describing the project, how to play, and the cloud-only development setup; verify links render on GitHub

## 2. Game rules engine

- [x] 2.1 Define game state, action and question types in a framework-free `src/game/` module; verify typecheck passes
- [x] 2.2 Implement category selection (alternating, 3 each, no duplicates) and board building; verify unit tests for the game-session category scenarios pass
- [x] 2.3 Implement turns, tile opening, answering with 30 s deadline, scoring and turn passing; verify unit tests for the turn and answering scenarios pass
- [x] 2.4 Implement the steal phase (15 s, wrong option removed, normal points); verify unit tests for successful and failed steals pass
- [x] 2.5 Implement the three lifelines (remove-two, double points, time-cut) with one use each; verify unit tests for each lifeline scenario pass
- [x] 2.6 Implement match end, winner/draw and rematch reset; verify unit tests cover winner, draw and no-negative-score scenarios

## 3. Question bank

- [x] 3.1 Create `content/categories.json` with the six initial categories and a JSON schema for question records; verify the schema rejects a record with 3 options
- [x] 3.2 Add a `npm run check:content` script (schema, unique ids, distinct options, https source) and run it in CI; verify it fails on a deliberately broken fixture and passes on valid content
- [x] 3.3 Build-time loader that includes only `verified: true` questions and hides categories with fewer than 3 verified questions per tier; verify with unit tests
- [x] 3.4 Implement option shuffling and recently-seen avoidance when filling a board; verify unit tests for the question-bank selection scenarios pass
- [x] 3.5 Draft 10 questions per tier for History and Geography (60 total) with source URLs, all `verified: false`, following the durable-fact rules; verify `check:content` passes
- [x] 3.6 Draft 10 questions per tier for Science, Literature, Sport and Food (120 total) the same way; verify `check:content` passes
- [x] 3.7 Fact-check drafted questions (web search for uncertain facts, confirm every source page exists), set `verified: true` on confirmed ones and leave doubtful ones `false` with a `note` for the owner; verify every category reaches at least 3 verified questions per tier

## 4. Arabic UI and local play screens

- [x] 4.1 Self-host Tajawal (and Cairo for headings) with OFL licence files, set up RTL base styles with logical CSS properties; verify text renders in Tajawal with the network disabled
- [x] 4.2 Add digit formatting (Arabic-Indic default, Western option, remembered locally); verify unit tests for both styles
- [x] 4.3 Build screens: home, category selection, board, question card with countdown, steal state, result; wire them to the rules engine in a local two-player "pass the phone" debug mode; verify a full match can be played in the browser
- [x] 4.4 Make layouts responsive from 360 px to desktop with 48 px touch targets; verify with screenshots at 360 px and 1280 px widths
- [x] 4.5 Add settings screen (digit style, app version); verify the setting persists after reload

## 5. Online rooms with Supabase

- [ ] 5.1 **(owner)** Create a free Supabase project, enable anonymous sign-ins, and add repository secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`; verify the secrets are listed in repo settings
- [ ] 5.2 Write `supabase/migrations/` SQL for the `rooms` table (code, host and guest ids, state, version, expires_at) with row-level security limiting access to seated players; verify by applying it to the project and testing that an outsider's read is refused
- [x] 5.3 Implement room code generation (unambiguous alphabet, uniqueness check) and create/join flows including not-found, full and expired errors; verify unit tests for code generation and manual test of each error message
- [ ] 5.4 Implement the host-authoritative sync: guest sends intents, host applies them and broadcasts versioned state, snapshot saved after each change; verify two browser windows play a full match with identical state
- [ ] 5.5 Implement presence (opponent connected/disconnected), pause when the host is away, and rejoin-from-snapshot on the same device; verify by closing and reopening one window mid-match
- [x] 5.6 Add offline detection with the Arabic "needs internet" message for online actions; verify in browser devtools offline mode
- [ ] 5.7 Add `.github/workflows/cleanup.yml` (daily) deleting rooms past `expires_at`; verify by running it manually against a test row

## 6. PWA on GitHub Pages

- [x] 6.1 Configure the web manifest (name ميدان, rtl, ar, standalone, portrait) and maskable icons, and a service worker that precaches the shell, fonts and questions; verify Lighthouse reports the app as installable
- [x] 6.2 Add update handling that applies a new version after a match ends or on next launch; verify by deploying twice and checking the new version appears without interrupting a match
- [ ] 6.3 Add the one-time iOS Safari install guide (hidden when running standalone); verify on an iPhone or iOS Safari simulator via a preview build
- [ ] 6.4 **(owner)** Enable GitHub Pages with "GitHub Actions" as the source in repo settings; verify the Pages settings show the Actions source
- [ ] 6.5 Add `.github/workflows/pages.yml` building with the Supabase secrets and deploying `dist/`; verify `https://nabeel-naseraldeen.github.io/maydan/` loads and a match works between two devices

## 7. Android APK via GitHub Releases

- [ ] 7.1 Add Capacitor, generate and commit the `android/` project (app id `io.github.nabeelnaseraldeen.maydan`, minSdk 24, portrait); verify the files are committed and `npx cap sync android` succeeds in CI
- [ ] 7.2 **(owner)** Generate the release keystore with `keytool` in the cloud environment, add `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` secrets, and save a backup copy in a password manager; verify the secrets exist and the keystore is not in git
- [ ] 7.3 Add `.github/workflows/release.yml` triggered by `v*` tags: build web, sync, Gradle assembleRelease with versionCode from the tag, sign, attach `maydan-<version>.apk` with bilingual install notes; fail clearly if signing secrets are missing; verify with a `v0.1.0` tag that the release has a signed APK
- [ ] 7.4 Install the APK on an Android phone and upgrade it with a second tag; verify the upgrade keeps settings and the version is shown in settings

## 8. End-to-end verification

- [ ] 8.1 Play a full cross-platform match: Android APK player creates a room, iPhone PWA player joins; verify scores, steals, lifelines and the result match on both devices
- [ ] 8.2 Run `openspec validate add-maydan-trivia-game --strict` and confirm every spec scenario has been exercised by a test or manual check listed above

## Workflow follow-up

- Archive the change with `/openspec-archive-change` once all tasks are done and the v1.0.0 release is published.
