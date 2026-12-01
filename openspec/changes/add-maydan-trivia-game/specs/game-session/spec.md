# Spec Delta

## Purpose

Defines the rules of a ميدان match between two players: building the category board, taking turns, answering and stealing questions, using lifelines, scoring, and deciding the winner.

## ADDED Requirements

### Requirement: Category selection builds the board
Before play starts, the two players SHALL alternate picking categories, three each, without picking a category already chosen. The board SHALL then contain one column per chosen category with one tile each for 200, 400 and 600 points.

#### Scenario: Board built from both players' picks
- **WHEN** player A picks History, Science, Food and player B picks Sport, Geography, Literature in alternating order
- **THEN** the board shows 6 columns and 18 unopened tiles

#### Scenario: Category already taken
- **WHEN** player B tries to pick a category that player A already picked
- **THEN** the pick is rejected and player B must choose another category

### Requirement: Players take turns choosing tiles
The match SHALL start with the room creator's turn. On their turn a player SHALL choose one unopened tile, and after that tile is resolved the turn SHALL pass to the other player, whatever the outcome.

#### Scenario: Turn passes after a correct answer
- **WHEN** it is player A's turn and player A answers their chosen tile correctly
- **THEN** the tile is closed and it becomes player B's turn

#### Scenario: Opponent cannot pick out of turn
- **WHEN** it is player A's turn and player B tries to choose a tile
- **THEN** nothing happens on the board

### Requirement: Answering a question within the time limit
Opening a tile SHALL show its question with four options to both players, and only the player on turn SHALL be able to answer, within 30 seconds. A correct answer SHALL add the tile's points to that player's score.

#### Scenario: Correct answer scores points
- **WHEN** player A opens a 400 tile and selects the correct option within 30 seconds
- **THEN** player A's score increases by 400 and the correct option is revealed to both players

#### Scenario: Time runs out
- **WHEN** player A opens a tile and does not answer within 30 seconds
- **THEN** the attempt counts as wrong and the steal phase begins

### Requirement: Opponent may steal after a wrong answer
After a wrong answer or timeout, the opponent SHALL get one attempt at the same question for 15 seconds, with the wrongly chosen option removed (none removed after a timeout). A correct steal SHALL award the tile's points to the opponent; otherwise no one scores and the correct option is revealed.

#### Scenario: Successful steal
- **WHEN** player A answers a 600 tile wrongly and player B then selects the correct option within 15 seconds
- **THEN** player B's score increases by 600 and the tile is closed

#### Scenario: Failed steal
- **WHEN** player A answers wrongly and player B also answers wrongly
- **THEN** neither score changes, the correct option is revealed and the tile is closed

### Requirement: Scores never go negative
A wrong answer, a timeout or a failed steal SHALL NOT subtract points from any player.

#### Scenario: Wrong answer costs nothing
- **WHEN** player A with 200 points answers a 600 tile wrongly
- **THEN** player A still has 200 points

### Requirement: Remove-two-options lifeline
Each player SHALL be able to use "حذف إجابتين" once per match while answering their own tile, removing two wrong options from their view.

#### Scenario: Using remove-two
- **WHEN** player A uses remove-two while answering
- **THEN** two wrong options disappear, the correct option and one wrong option remain, and the lifeline is marked used for player A

### Requirement: Double-points lifeline
Each player SHALL be able to use "نقاط مضاعفة" once per match, only on their turn before opening a tile. If they then answer that tile correctly they SHALL receive double its points; a steal on that tile SHALL award the normal points.

#### Scenario: Double points on a correct answer
- **WHEN** player A activates double points, then opens a 400 tile and answers correctly
- **THEN** player A's score increases by 800

#### Scenario: Double points cannot be activated after opening
- **WHEN** player A has already opened a tile
- **THEN** the double-points lifeline is unavailable until player A's next turn

### Requirement: Time-cut lifeline
Each player SHALL be able to use "تقليص الوقت" once per match, only on their own turn, so that the opponent's answering time on the opponent's next tile is halved to 15 seconds.

#### Scenario: Opponent's next turn is shortened
- **WHEN** player A uses time-cut during their turn
- **THEN** on player B's next tile player B has 15 seconds to answer, and the time limit returns to 30 seconds afterwards

### Requirement: Match end and result
The match SHALL end when every tile is closed. The player with the higher score SHALL be shown as the winner; equal scores SHALL be shown as a draw. Both players SHALL be offered a rematch in the same room.

#### Scenario: Winner declared
- **WHEN** the last tile closes with scores 3400 to 2800
- **THEN** both players see the result with the 3400 player as winner and a rematch option

#### Scenario: Draw
- **WHEN** the last tile closes with equal scores
- **THEN** both players see a draw
