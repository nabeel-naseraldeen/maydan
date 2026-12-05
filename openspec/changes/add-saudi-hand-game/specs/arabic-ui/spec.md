# Spec Delta

## ADDED Requirements

### Requirement: Choosing a game
The home screen SHALL let the player choose between «تحدي المعرفة» (the quiz) and «هاند سعودي» before creating a room. Joining by code SHALL NOT ask for a game. Saudi Hand SHALL be marked as online-only for 2 players.

#### Scenario: Creating a Hand room
- **WHEN** a player picks «هاند سعودي» and creates a room
- **THEN** a Hand room is created and its code is shown to share

### Requirement: Hand table fits a phone screen
The Hand table SHALL fit a 360×640 portrait screen without page scrolling or horizontal overflow. It SHALL show the opponent's name and card count, the melds on the table (which MAY scroll inside their own area), the stock count, the top discard card, the player's own hand, whose turn it is with the time left, and the round and totals.

#### Scenario: Small phone
- **WHEN** a match is shown at 360×640 with 15 cards in hand and 8 melds on the table
- **THEN** every card in hand can be tapped and the page itself does not scroll

### Requirement: Cards are readable
Each card SHALL show its rank and suit symbol with enough contrast to read at arm's length. Hearts and diamonds SHALL be red, clubs and spades dark, and jokers SHALL be clearly distinct. Card art SHALL be Maydan's own design.

#### Scenario: Joker in hand
- **WHEN** the player holds a joker
- **THEN** it is visibly different from every natural card

### Requirement: Selecting and playing cards
The player SHALL select cards by tapping them. Selected cards SHALL be raised, and actions SHALL be buttons labelled in Arabic: «سحب» (draw), «خذ الأرض» (take the discard), «نزّل» (meld the selection), «ركّب» (lay off on a chosen meld), «ارمِ» (discard) and «تراجع» (undo the current turn's unconfirmed plays). Buttons that cannot be used now SHALL be disabled.

#### Scenario: Not the player's turn
- **WHEN** it is the opponent's turn
- **THEN** all action buttons are disabled and the player can still select and sort cards

### Requirement: Sorting the hand
The player SHALL be able to sort their hand by suit or by rank and to move a card to another position. The order SHALL be kept on that device only.

#### Scenario: Sort by suit
- **WHEN** the player taps sort by suit
- **THEN** cards are grouped by suit and ordered by rank within each suit

### Requirement: Opening progress
Before the player opens, the table screen SHALL show the points of the melds they have prepared this turn against the 51 needed.

#### Scenario: Preparing an opening
- **WHEN** an unopened player has prepared melds worth 38 points
- **THEN** the screen shows 38 of 51 and does not allow confirming the opening yet

### Requirement: Round and match results
After each round the screen SHALL show both players' round scores, totals, and whether it was a «هاند». After the last round it SHALL announce the winner or a draw and offer a rematch and a way home.

#### Scenario: End of a round
- **WHEN** a round ends
- **THEN** both players see the round scores and totals before the next round starts
