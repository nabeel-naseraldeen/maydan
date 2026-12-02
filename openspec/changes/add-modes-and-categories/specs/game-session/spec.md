# Spec Delta

## ADDED Requirements

### Requirement: Match settings
The player creating a match SHALL choose the number of categories per player (2, 3 or 4) and the levels (200 to 600, or 200 to 800). The board SHALL have one column per chosen category and one tile per level, and the settings SHALL be kept for a rematch.

#### Scenario: Long match with 800 level
- **WHEN** a match is created with 4 categories per player and levels up to 800
- **THEN** the board has 8 columns and 32 tiles, with 200, 400, 600 and 800 in each column

#### Scenario: Short match
- **WHEN** a match is created with 2 categories per player and levels up to 600
- **THEN** each player picks 2 categories and the board has 12 tiles

### Requirement: Golden tile
Each board SHALL hide one golden tile, revealed when it is opened, that is worth double its points. The double-points lifeline SHALL double the golden value again for the player whose turn it is; a steal on the golden tile SHALL earn the golden value.

#### Scenario: Golden tile answered
- **WHEN** a player opens the golden 400 tile and answers correctly
- **THEN** both players see that it was the golden tile and the player gains 800 points

#### Scenario: Golden tile with double points
- **WHEN** a player activates double points and then answers the golden 400 tile correctly
- **THEN** the player gains 1600 points

### Requirement: Buzzer mode
In buzzer mode, players SHALL still alternate choosing tiles, but once a tile is open either player MAY answer within 30 seconds. The first correct answer SHALL score the tile's points; a wrong answer SHALL lock that player out of the question; if both answer wrongly or time runs out, nobody scores. Remove-two and time-cut SHALL be unavailable in buzzer mode.

#### Scenario: Faster correct answer wins
- **WHEN** player B answers a tile chosen by player A correctly before player A answers
- **THEN** player B gains the points and the tile closes

#### Scenario: Wrong answer locks out
- **WHEN** player A answers wrongly in buzzer mode
- **THEN** player A cannot answer that question again and player B may still answer
