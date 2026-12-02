# Proposal

## Why

The owner found the background music unpleasant: a single slow Hijaz phrase over a drone. And updating the Android app means finding the GitHub Releases page by hand; players need a one-tap way to get a new version.

## What Changes

- Replace the background music with two synthesized tracks the player can choose between: **حماسي** (upbeat, light quiz-show beat: bass, arpeggio, soft percussion) and **هادئ** (calm, slow warm chords). The Hijaz drone track is removed.
- In the Android app, check GitHub Releases on launch; when a newer version exists, show an update button on the home screen (and a "check for updates" action in settings) that downloads the new APK in the phone's browser, after which Android offers to install it.
- Out of scope: silent/background installs (Android requires the user to confirm), updates for the web app (it already updates itself), recorded music.

## Capabilities

### Modified Capabilities
- `game-feedback`: background music becomes a choice of two tracks.
- `android-release`: the app offers newer releases from inside the app.

## Impact

- `src/ui/music.ts` rewritten; settings gain `musicTrack` (default upbeat).
- New `src/appUpdate.ts` calling the public GitHub API (`api.github.com`, unauthenticated, once per launch); only in the Android app.
- No new dependencies; Capacitor already opens external links in the system browser.
