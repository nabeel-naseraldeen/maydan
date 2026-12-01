# Spec Delta

## Purpose

Lets players without Android, on iPhone or desktop, install ميدان from the web and launch it like an app, with the app itself loading even without a connection.

## ADDED Requirements

### Requirement: Public web address over HTTPS
The game SHALL be reachable at a public HTTPS address and SHALL be updated automatically whenever the main branch changes.

#### Scenario: Update deployed
- **WHEN** a change is merged to the main branch
- **THEN** the public web address serves the new version after the deployment finishes

### Requirement: Installable as an app
The web app SHALL meet browser installability criteria and SHALL install with the name ميدان, its own icon, right-to-left direction, portrait orientation and a standalone window without browser controls.

#### Scenario: Install on desktop Chrome
- **WHEN** a player opens the address in desktop Chrome
- **THEN** the browser offers to install ميدان, and the installed app opens in its own window

#### Scenario: Launch from Android or iPhone home screen
- **WHEN** a player launches ميدان from the home screen icon
- **THEN** it opens full screen without the browser address bar

### Requirement: iPhone install guidance
On iPhone and iPad Safari, when the game is not already running as an installed app, it SHALL show a dismissible Arabic guide explaining how to add it to the home screen, and SHALL not show it again after dismissal.

#### Scenario: First visit on iPhone
- **WHEN** a player opens the address in iPhone Safari for the first time
- **THEN** a guide explains Share then Add to Home Screen, in Arabic

#### Scenario: Already installed
- **WHEN** the game is launched from the iPhone home screen
- **THEN** the install guide is not shown

### Requirement: App loads offline
After the first successful visit, the app shell, fonts and question content SHALL load without a network connection.

#### Scenario: Airplane mode
- **WHEN** a player who visited before opens the installed app in airplane mode
- **THEN** the home screen appears and online actions explain that a connection is needed

### Requirement: Players get new versions
When a new version is deployed, an open or installed app SHALL pick it up without the player reinstalling, at the latest on the next launch, and SHALL NOT interrupt a match in progress to do so.

#### Scenario: Update during a match
- **WHEN** a new version is deployed while a player is mid-match
- **THEN** the match continues and the new version applies after the match or on next launch
