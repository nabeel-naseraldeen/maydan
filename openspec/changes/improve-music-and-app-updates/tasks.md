# Tasks

## 1. Music
- [x] 1.1 Replace the music with a look-ahead scheduled engine and two tracks (upbeat, calm); remove the Hijaz drone; verify music starts, switches track and stops when hidden in the browser
- [x] 1.2 Track choice in settings, remembered on the device; verify the choice persists after reload

## 2. Android updates
- [x] 2.1 Update check against GitHub Releases with version comparison and APK asset lookup; verify unit tests (newer, same, older, malformed tag, missing asset, network error)
- [x] 2.2 Home-screen update button and settings "check for updates" in the Android app only; verify by forcing the native flag in the browser with a mocked newer release, and that the web app shows nothing

## 3. Release
- [x] 3.1 Lint, typecheck, tests, build and CI green; merge and confirm the deployed build
