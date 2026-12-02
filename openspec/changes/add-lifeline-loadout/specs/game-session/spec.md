# Spec Delta

## ADDED Requirements

### Requirement: Choosing help options before the match
Before category selection, each player SHALL choose exactly 3 help options from: remove two, double points, time cut, swap question, extra time, block the steal and two answers. The classic three (remove two, double points, time cut) SHALL be preselected. Category selection SHALL start once both players have confirmed. Only a player's chosen options SHALL be usable by that player during the match. In buzzer mode only double points SHALL be usable, whatever was chosen.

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
A player who chose two answers SHALL be able to use it once while answering their own question in classic mode. If their next pick is wrong, that option is marked wrong and they MAY pick once more before the time runs out; if the second pick is also wrong, the normal steal follows with both wrong options removed for the opponent.

#### Scenario: Second pick correct
- **WHEN** player A uses two answers, picks a wrong option, then picks the correct one in time
- **THEN** player A gains the tile's points

#### Scenario: Both picks wrong
- **WHEN** player A uses two answers and both picks are wrong
- **THEN** player B gets the steal with those two options removed
