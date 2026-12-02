# Design

## Decisions

### D1. Music engine with a look-ahead scheduler
Notes are scheduled on the AudioContext clock about 0.2 s ahead by a 50 ms timer, so tempo stays steady even when the main thread is busy. Each track is a small data description (tempo, chord progression, bass pattern, arpeggio pattern, percussion on/off, instrument envelope).
- **Upbeat (حماسي)**: 112 BPM, C–G–Am–F, bass on beats 1 and 3, eighth-note triangle arpeggio, soft filtered-noise hi-hat on off-beats.
- **Calm (هادئ)**: 70 BPM, Am–F–C–G, two-bar sustained chords with slightly detuned sine voices, sparse bell notes.
Master gain about 0.04, fade in and out over 1 s, paused when the app is hidden (as now).

### D2. Update check
`checkForUpdate()` fetches `https://api.github.com/repos/nabeel-naseraldeen/maydan/releases/latest`, reads `tag_name` (must match `vMAJOR.MINOR.PATCH`), compares it numerically with the app version, and picks the asset named `maydan-<version>.apk`. Runs once per launch, only in the native app (`isNativeApp()`), only when online; any error means "no update shown". The update button is a plain link to the asset's `browser_download_url`; Capacitor hands non-app URLs to the system browser, which downloads the APK. Unauthenticated API limit (60 requests/hour per IP) is ample for once per launch.

## Risks / Trade-offs
- [Unknown-sources prompt] -> Android may ask to allow installs from the browser; the release notes already explain it.
- [GitHub API unreachable] -> No button; manual download still works.
