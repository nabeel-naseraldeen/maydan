# Spec Delta

## Purpose

Makes ميدان an Arabic-first experience: right-to-left layout, correctly shaped Arabic text that works offline, the expected digit style, and controls that are comfortable on phones and desktops.

## ADDED Requirements

### Requirement: Right-to-left layout
All screens SHALL be laid out right-to-left: reading order, navigation, board columns and option lists SHALL start from the right.

#### Scenario: Board order
- **WHEN** the board is shown
- **THEN** the first chosen category is the rightmost column

### Requirement: All user-facing text is in Arabic
Every label, message, button and error shown to players SHALL be in Arabic, except room codes and the source URLs used internally.

#### Scenario: Error message language
- **WHEN** a player enters an unknown room code
- **THEN** the not-found message is shown in Arabic

### Requirement: Arabic font available offline
Arabic text SHALL render in the game's bundled Arabic font, connected letters shaped correctly, including when the device is offline and inside the Android app.

#### Scenario: Offline launch keeps the font
- **WHEN** the installed app is opened with no connection
- **THEN** text renders in the game's Arabic font, not a fallback font

### Requirement: Digit style
Scores, point values and timers SHALL use Arabic-Indic digits (٠-٩) by default, and a setting SHALL let the player switch to Western digits (0-9). Room codes SHALL always use Latin characters.

#### Scenario: Default digits
- **WHEN** a new player opens the board
- **THEN** tiles show ٢٠٠ ٤٠٠ ٦٠٠

#### Scenario: Western digits chosen
- **WHEN** a player switches the setting to Western digits
- **THEN** tiles show 200 400 600 and the choice is remembered on that device

### Requirement: Responsive, touch-friendly layout
The game SHALL be fully usable from a 360 px wide portrait phone screen up to a desktop browser window, without horizontal scrolling, and every tappable control SHALL be at least 48 by 48 CSS pixels.

#### Scenario: Small phone
- **WHEN** the board is shown on a 360 px wide screen
- **THEN** all 18 tiles are visible and tappable without horizontal scrolling

### Requirement: Timer and turn are always clear
During a question both players SHALL see whose turn it is and a visible countdown of the remaining time.

#### Scenario: Steal phase shown
- **WHEN** the steal phase starts
- **THEN** both players see that it is now the opponent's steal and a 15-second countdown
