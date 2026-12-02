# Spec Delta

## ADDED Requirements

### Requirement: Match summary
When a match ends, both players SHALL be able to see a summary with, for each player: correct answers out of answers given, successful steals, fastest correct answer in seconds, the category where they scored most, and their longest streak.

#### Scenario: Summary after the result
- **WHEN** a match ends
- **THEN** the result screen shows both players' correct answers, steals, fastest answer, best category and longest streak

### Requirement: Achievements
The game SHALL award badges for milestones reached on the device, including at least: first match played, first win, a streak of five, answering the golden tile correctly, winning without a lifeline, ten map questions answered correctly, five buzzer wins, a successful steal of an 800 tile, and winning a long match. Each badge SHALL be awarded once, celebrated when first earned, and listed on a badges screen with earned and not-yet-earned badges.

#### Scenario: Badge earned
- **WHEN** a player answers the golden tile correctly for the first time on this device
- **THEN** a celebration shows the new badge and it appears as earned on the badges screen

#### Scenario: Badge not repeated
- **WHEN** a player answers the golden tile correctly again in a later match
- **THEN** no second celebration is shown for that badge

### Requirement: Head-to-head record
The game SHALL keep, on the device, the number of wins, losses and draws against each opponent name, and SHALL show the record for the current opponent on the result screen.

#### Scenario: Record updated
- **WHEN** a player beats an opponent named علي for the second time on this device
- **THEN** the result screen shows the record against علي with two wins

### Requirement: Progress stays on the device
Achievements and records SHALL be stored only on the player's device, SHALL survive app updates, and SHALL NOT be sent to the server. Losing the device's storage SHALL only reset progress.

#### Scenario: App updated
- **WHEN** the player installs a newer version of the app over the old one
- **THEN** earned badges and head-to-head records are still there
