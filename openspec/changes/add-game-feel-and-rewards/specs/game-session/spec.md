# Spec Delta

## ADDED Requirements

### Requirement: Match log
A match SHALL record, for every closed tile, who answered, whether each answer was correct, how long the successful answer took from the tile opening, whether it was a steal, whether the tile was golden, its category and its points. The log SHALL be the same on both devices and SHALL reset on a rematch. A match saved by an earlier version without a log SHALL continue with an empty log.

#### Scenario: Log kept in sync
- **WHEN** player B steals a 600 tile five seconds after the steal begins
- **THEN** both devices record the tile as a steal by player B with an answer time of about five seconds

#### Scenario: Older saved match
- **WHEN** a player rejoins a room saved by an earlier version of the app
- **THEN** the match continues and the summary covers only the tiles played after the update
