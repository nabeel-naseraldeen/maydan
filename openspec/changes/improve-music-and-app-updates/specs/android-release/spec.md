# Spec Delta

## ADDED Requirements

### Requirement: In-app update offer
When the Android app starts with an internet connection, it SHALL check for a newer published release. If one exists, the home screen SHALL show a button naming the new version; tapping it SHALL download that release's APK through the phone's browser so the player can install it over the current app. Settings SHALL offer a manual check that reports whether the app is up to date. A failed check SHALL show nothing on the home screen and an Arabic message in settings.

#### Scenario: Newer release available
- **WHEN** the installed app is 0.4.0 and release v0.4.1 with an APK is published
- **THEN** the home screen shows a button to update to 0.4.1, and tapping it downloads maydan-0.4.1.apk

#### Scenario: Already up to date
- **WHEN** the player taps "check for updates" and the newest release is the installed version
- **THEN** settings shows that the app is up to date

#### Scenario: Web app
- **WHEN** the game runs as a web app in a browser
- **THEN** no update button is shown, because the web app updates itself
