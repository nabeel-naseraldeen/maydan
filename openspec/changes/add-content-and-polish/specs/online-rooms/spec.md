# Spec Delta

## ADDED Requirements

### Requirement: Moves survive brief disconnects
A move sent by the guest that the host has not reflected in a newer state SHALL be sent again until it is, and duplicates SHALL have no extra effect. When either device returns to the foreground or its connection recovers, the two devices SHALL re-synchronise to the host's latest state.

#### Scenario: Phone resumes from background
- **WHEN** the guest's phone was in the background and the guest taps a tile after returning
- **THEN** the host receives the move and both devices show the opened question

#### Scenario: Duplicate move
- **WHEN** the same move reaches the host twice
- **THEN** it is applied once
