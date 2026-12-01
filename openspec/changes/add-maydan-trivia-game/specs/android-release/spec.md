# Spec Delta

## Purpose

Produces a signed Android APK of ميدان from the repository alone, with no build tools on anyone's personal computer, and publishes it where Android players can download and install it.

## ADDED Requirements

### Requirement: APK built from a version tag
Pushing a version tag of the form vMAJOR.MINOR.PATCH SHALL produce an Android APK automatically, without any build step on a personal computer.

#### Scenario: Tag pushed
- **WHEN** the tag v1.0.0 is pushed
- **THEN** an automated build produces maydan-1.0.0.apk

### Requirement: APK published on GitHub Releases
Each built APK SHALL be attached to a GitHub Release named after its tag, with release notes that include short Arabic and English instructions for installing an app from outside the Play Store.

#### Scenario: Release page
- **WHEN** the v1.0.0 build succeeds
- **THEN** the v1.0.0 release page offers maydan-1.0.0.apk for download with installation instructions

### Requirement: Consistent release signing
Every release APK SHALL be signed with the same release key so that a newer version installs over an older one without uninstalling. The key and its passwords SHALL be held only as repository secrets and SHALL never be committed to the repository.

#### Scenario: Upgrade in place
- **WHEN** a player with v1.0.0 installed installs v1.1.0
- **THEN** the app updates without asking to uninstall, keeping local settings

#### Scenario: Missing signing secret
- **WHEN** the signing secrets are not configured
- **THEN** the release build fails with a clear message instead of publishing an unsigned or debug-signed APK

### Requirement: Increasing version numbers
Each release SHALL carry an Android version number higher than every earlier release, derived from its tag, and the app SHALL display its version name in the settings screen.

#### Scenario: Version visible
- **WHEN** a player opens settings in the v1.1.0 APK
- **THEN** the version 1.1.0 is shown

### Requirement: Same game as the web version
The APK SHALL contain the same game, rules and question content as the web version built from the same commit, SHALL work offline at launch, and SHALL be able to play online against a PWA player.

#### Scenario: Cross-platform match
- **WHEN** an Android APK player creates a room and an iPhone PWA player joins with the code
- **THEN** they play a full match together

### Requirement: Supported Android versions
The APK SHALL install and run on Android 7.0 (API 24) and newer in portrait orientation.

#### Scenario: Older supported phone
- **WHEN** the APK is installed on an Android 8 phone
- **THEN** it installs and opens to the home screen
