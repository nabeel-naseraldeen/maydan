# Spec Delta

## ADDED Requirements

### Requirement: Fair buzzer timing
In buzzer mode the order of answers SHALL be decided by when each player tapped, measured on the room creator's clock, not by when the taps reached it, so that network delay does not decide who answered first.

#### Scenario: Guest taps first over a slow connection
- **WHEN** the guest taps the correct answer 200 ms before the host taps, but the guest's message arrives 150 ms after the host's tap
- **THEN** the guest is credited with the answer

### Requirement: Quick reactions
During an online match each player SHALL be able to send one of six emoji reactions, shown briefly on both screens, at most one per second.

#### Scenario: Reaction sent
- **WHEN** player A taps 😂
- **THEN** both players see 😂 appear next to player A's score for a moment
