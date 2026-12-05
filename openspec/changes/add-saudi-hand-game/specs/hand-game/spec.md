# Spec Delta

## Purpose

Defines how a match of Saudi Hand (هاند سعودي) is played in Maydan between two players: the cards, turns, melds, opening, round end, «هاند» and scoring.

## ADDED Requirements

### Requirement: Deck and deal
A round SHALL use two standard 52-card decks plus 2 jokers (106 cards), shuffled fairly. Each player SHALL receive 14 cards, except the round's starting player, who SHALL receive 15. One card SHALL NOT be turned face up at the start; the discard pile starts empty.

#### Scenario: Start of a round
- **WHEN** a round begins
- **THEN** the starting player holds 15 cards, the other player holds 14, the stock holds 77 cards and the discard pile is empty

### Requirement: Starting player
The starting player of the first round SHALL be chosen at random, and the starting player SHALL alternate in each following round.

#### Scenario: Second round
- **WHEN** player A started round 1
- **THEN** player B starts round 2

### Requirement: Turn order
Players SHALL take turns. On each turn the player SHALL first draw one card (from the stock or the top of the discard pile), MAY then meld and lay off cards, and SHALL end the turn by discarding one card face up. The starting player's first turn of a round SHALL skip the draw.

#### Scenario: Normal turn
- **WHEN** it is player A's turn and A draws from the stock and discards a card
- **THEN** the discarded card is on top of the discard pile and it is player B's turn

#### Scenario: First turn of the round
- **WHEN** the starting player takes the first turn holding 15 cards
- **THEN** no draw is offered and the player only melds (if able) and discards

### Requirement: Taking the discard
A player who takes the top card of the discard pile SHALL use that card in a meld or lay-off during the same turn. A player who has not opened MAY take it only if they open in that turn using it. The player's app SHALL offer the take only when such a play exists. If the turn runs out first, the take SHALL be undone and the player SHALL draw from the stock instead.

#### Scenario: Discard taken but not used
- **WHEN** player A takes the discard and tries to end the turn without using it
- **THEN** the turn cannot end until the card is used or the take is undone

### Requirement: Valid melds
A meld SHALL be either a set of 3 or 4 cards of the same rank with all different suits, or a run of 3 or more consecutive cards of one suit. In a run the ace SHALL be low (A‑2‑3) or high (Q‑K‑A) but SHALL NOT wrap (K‑A‑2). Any other combination SHALL be rejected.

#### Scenario: Set with duplicate suit
- **WHEN** a player tries to meld 7♥ 7♥ 7♠
- **THEN** the meld is rejected

#### Scenario: Wrapping run
- **WHEN** a player tries to meld K♣ A♣ 2♣
- **THEN** the meld is rejected

### Requirement: Jokers
A joker SHALL stand for any card that makes its meld valid. A meld SHALL contain at most one joker and SHALL contain at least two natural cards. A player who has opened MAY replace a joker on the table with the natural card it stands for and SHALL use that joker in a meld or lay-off in the same turn.

#### Scenario: Two jokers in one meld
- **WHEN** a player tries to meld 9♦ joker joker
- **THEN** the meld is rejected

#### Scenario: Swapping a joker
- **WHEN** an opened player holds 5♠ and the table has the run 4♠ joker 6♠
- **THEN** the player may put 5♠ in its place, take the joker, and must use it in a meld this turn

### Requirement: Opening with 51 points
A player's first melds in a round SHALL total at least 51 points, laid down in one turn. Aces SHALL count 11 (1 in A‑2‑3), K, Q and J SHALL count 10, numbered cards their face value, and a joker the value of the card it stands for. Until a player has opened they SHALL NOT lay off cards on any meld.

#### Scenario: Not enough points
- **WHEN** an unopened player tries to lay down melds worth 45 points
- **THEN** the play is rejected and the player's hand is unchanged

#### Scenario: Opening
- **WHEN** an unopened player lays down melds worth 51 points or more
- **THEN** the melds go on the table and the player counts as opened

### Requirement: Laying off
After opening, a player SHALL be allowed to add cards to any meld on the table, theirs or the opponent's, as long as the meld stays valid, and to lay down further melds of any value.

#### Scenario: Adding to the opponent's run
- **WHEN** an opened player adds 8♥ to the opponent's run 5♥ 6♥ 7♥
- **THEN** the run becomes 5♥ 6♥ 7♥ 8♥

### Requirement: Winning a round
A player SHALL win the round when their hand becomes empty during their turn, either by discarding their last card or by melding and laying off all of their cards.

#### Scenario: Last card discarded
- **WHEN** an opened player melds all but one card and discards the last one
- **THEN** the round ends and that player wins it

### Requirement: Going out with «هاند»
A player who has not opened in the round and lays down their whole hand in a single turn, using only their own new melds (optionally discarding a last card), SHALL win the round with a «هاند».

#### Scenario: Hand finish
- **WHEN** an unopened player melds 14 cards in one turn and discards the 15th
- **THEN** the round ends as a «هاند» for that player

### Requirement: Empty stock
When a player must draw and the stock is empty, all cards of the discard pile except its top card SHALL be shuffled to form a new stock. If no cards can form a new stock, the round SHALL end with no winner and both players SHALL score their remaining cards.

#### Scenario: Stock runs out
- **WHEN** the stock is empty and the discard pile has 20 cards
- **THEN** 19 cards are shuffled into a new stock and the top card stays on the discard pile

### Requirement: Round scoring
At the end of a round the winner SHALL score −30. The other player SHALL score the sum of the cards left in their hand (ace 11, K/Q/J 10, numbered cards face value, joker 15), or 100 if they never opened. On a «هاند» the winner SHALL score −60 and the other player's score SHALL be doubled.

#### Scenario: Ordinary win
- **WHEN** player A wins and player B, who opened, holds A♠ K♦ 4♣
- **THEN** A scores −30 and B scores 25

#### Scenario: «هاند» against an unopened player
- **WHEN** player A wins with a «هاند» and player B never opened
- **THEN** A scores −60 and B scores 200

### Requirement: Match length and winner
A match SHALL last 5 rounds. Round scores SHALL be added to each player's total, and after the last round the player with the lower total SHALL win; equal totals SHALL be a draw. Both players SHALL see the totals after every round.

#### Scenario: Match end
- **WHEN** the 5th round ends with totals A = 40 and B = 180
- **THEN** player A wins the match

### Requirement: Turn time limit
Each turn SHALL have a 60-second limit shown to both players. When it runs out the current player SHALL automatically draw from the stock if they have not drawn, any discard taken and not yet used SHALL be returned, and the card just drawn (or else the highest-value card) SHALL be discarded.

#### Scenario: Player idle
- **WHEN** a player does nothing for 60 seconds at the start of their turn
- **THEN** a card is drawn from the stock and discarded for them, and the turn passes

### Requirement: Rematch
After a match ends, either player SHALL be able to start a new match in the same room, and the new match SHALL start once both agree.

#### Scenario: Rematch accepted
- **WHEN** both players tap rematch after a match
- **THEN** a new 5-round match begins with fresh totals
