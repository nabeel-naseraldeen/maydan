# Spec Delta

## ADDED Requirements

### Requirement: Choosing help options before the match
Before category selection, each player SHALL choose exactly 3 help options from: remove two, double points, time cut, swap question, extra time, block the steal, two answers, freeze and steal the turn. The classic three (remove two, double points, time cut) SHALL be preselected. Category selection SHALL start once both players have confirmed. Only a player's chosen options SHALL be usable by that player during the match. In buzzer mode only double points SHALL be usable, whatever was chosen.

#### Scenario: Custom set
- **WHEN** player A chooses swap question, extra time and two answers
- **THEN** during the match player A can use exactly those three, and not remove two, double points or time cut

#### Scenario: Waiting for the opponent
- **WHEN** player A has confirmed their choice and player B has not
- **THEN** category selection has not started and player A sees that the game is waiting for player B

#### Scenario: Older saved match
- **WHEN** a match saved by an earlier version without a choice is resumed
- **THEN** both players have remove two, double points and time cut

### Requirement: Swap question
A player who chose swap question SHALL be able to use it once while answering their own question in classic mode. The question SHALL be replaced by another question of the same category and points that is not already on the board, and the answer timer SHALL restart from its full time.

#### Scenario: Swapping
- **WHEN** player A swaps a 400 History question with 6 seconds left
- **THEN** both players see a different 400 History question and player A has 30 seconds to answer it

### Requirement: Extra time
A player who chose extra time SHALL be able to use it once while answering their own question in classic mode, adding 15 seconds to the time left.

#### Scenario: Extra time
- **WHEN** player A uses extra time with 4 seconds left
- **THEN** player A has 19 seconds left to answer

### Requirement: Block the steal
A player who chose block the steal SHALL be able to use it once while answering their own question in classic mode. If that answer is wrong or time runs out, the opponent SHALL get no steal: nobody scores and the correct option is revealed.

#### Scenario: Wrong answer with the steal blocked
- **WHEN** player A blocks the steal and then answers wrongly
- **THEN** player B gets no steal, neither score changes and the tile closes

### Requirement: Two answers
A player who chose two answers SHALL be able to use it once while answering their own question in classic mode. They then select two different options as one answer: if either is correct they gain the tile's points; if both are wrong, the normal steal follows with both options removed for the opponent.

#### Scenario: One of the two is correct
- **WHEN** player A uses two answers and selects one wrong and one correct option in time
- **THEN** player A gains the tile's points

#### Scenario: Both wrong
- **WHEN** player A uses two answers and both selected options are wrong
- **THEN** player B gets the steal with those two options removed

### Requirement: Freeze
A player who chose freeze SHALL be able to use it once on their own turn in classic mode. From the opponent's next turn until that turn's tile closes, the opponent SHALL NOT be able to use any help option.

#### Scenario: Opponent frozen
- **WHEN** player A uses freeze and player B then opens a tile
- **THEN** player B's help options are unavailable until that tile closes, and available again on player B's following turn

### Requirement: Steal the turn
A player who chose steal the turn SHALL be able to use it once during the opponent's turn in classic mode, before the opponent opens a tile and only if the opponent has not declared double points. The player then picks and answers the next tile as if it were their own turn, and afterwards the turn passes to the opponent.

#### Scenario: Taking the turn
- **WHEN** it is player B's turn on the board and player A uses steal the turn
- **THEN** player A picks the next tile and answers it, and after it closes it is player B's turn

#### Scenario: Not after double points
- **WHEN** player B has declared double points and has not yet opened a tile
- **THEN** player A cannot use steal the turn
