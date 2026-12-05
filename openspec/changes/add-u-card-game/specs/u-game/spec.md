# Spec Delta

## Purpose

Defines how a match of «U», Maydan's colour-matching shedding card game, is played between two players: the cards, the deal, matching, action and wild cards, the «واحدة!» call, round end and scoring.

## ADDED Requirements

### Requirement: Deck
A round SHALL use 108 cards. There SHALL be four colours (teal, gold, coral and violet). Each colour SHALL have one 0, two of each number 1–9, and two each of skip, reverse and +2. There SHALL also be four wild cards and four wild +4 cards. The cards SHALL be shuffled fairly.

#### Scenario: Counting the deck
- **WHEN** a round's deck is built
- **THEN** it holds 108 cards: 76 number cards, 24 coloured action cards and 8 wild cards

### Requirement: Deal and starting card
Each player SHALL receive 7 cards. The top card of the stock SHALL then be turned face up to start the discard pile. If that card is a wild +4, it SHALL be returned to the stock, the stock reshuffled, and a new card turned.

#### Scenario: Start of a round
- **WHEN** a round begins
- **THEN** each player holds 7 cards, one card is face up on the discard pile and the stock holds 93 cards

#### Scenario: Wild +4 turned first
- **WHEN** the first card turned is a wild +4
- **THEN** it goes back into the stock and another card is turned

### Requirement: Starting player and the starting card's effect
The starting player of the first round SHALL be chosen at random and SHALL alternate each round. A starting skip, reverse or +2 SHALL act on the starting player as if the other player had just played it. A starting wild SHALL let the starting player choose the colour.

#### Scenario: Starting +2
- **WHEN** the starting card is a +2 and player A starts the round
- **THEN** player A draws two cards and player B takes the first turn

#### Scenario: Starting wild
- **WHEN** the starting card is a wild
- **THEN** the starting player chooses the colour before playing

### Requirement: Playing a card
On their turn a player SHALL play one card that matches the top of the discard pile by colour, by number, or by symbol, or SHALL play a wild card. After a wild card, the colour to match SHALL be the colour its player chose.

#### Scenario: Matching by number
- **WHEN** the top card is a gold 7 and the player plays a violet 7
- **THEN** the card is played and the colour to match becomes violet

#### Scenario: Card that does not match
- **WHEN** the top card is a gold 7 and the player tries to play a teal 3
- **THEN** the move is refused and the player sees why

### Requirement: Drawing
A player MAY draw one card from the stock instead of playing. If the drawn card can be played, the player MAY play it at once; otherwise, or if they keep it, the turn SHALL pass. A player SHALL NOT draw more than one card on a turn.

#### Scenario: Drawn card fits
- **WHEN** the player draws a card that matches the top card
- **THEN** the player may play it now or keep it and end the turn

#### Scenario: Drawn card does not fit
- **WHEN** the player draws a card that cannot be played
- **THEN** the card joins the player's hand and the turn passes

### Requirement: Stock runs out
When the stock is empty and a card must be drawn, the discard pile except its top card SHALL be shuffled to form a new stock. If no cards are left to form a stock, a player who would draw SHALL pass instead.

#### Scenario: Reshuffle
- **WHEN** a player draws from an empty stock and the discard pile holds 20 cards
- **THEN** 19 cards are shuffled into a new stock, the top card stays, and the player draws

### Requirement: Skip and reverse
With two players, a skip or a reverse SHALL make the opponent lose their turn, so the same player plays again.

#### Scenario: Reverse with two players
- **WHEN** player A plays a reverse
- **THEN** it is player A's turn again

### Requirement: Plus two
A +2 SHALL make the opponent draw two cards and lose their turn. Penalties SHALL NOT be stacked: the opponent cannot answer a +2 with another +2.

#### Scenario: Plus two played
- **WHEN** player A plays a +2
- **THEN** player B draws two cards and it is player A's turn again

### Requirement: Wild cards
A wild card SHALL be playable on any card and SHALL let its player choose the colour to match. A wild +4 SHALL also make the opponent draw four cards and lose their turn, and SHALL only be playable when the player holds no card of the colour to match.

#### Scenario: Wild +4 with a matching colour in hand
- **WHEN** the colour to match is teal and the player holds a teal card
- **THEN** the player cannot play a wild +4

#### Scenario: Wild +4 played
- **WHEN** player A plays a wild +4 and chooses coral
- **THEN** player B draws four cards, the colour to match is coral and it is player A's turn again

### Requirement: Calling «واحدة!»
A player who plays their second-to-last card SHALL call «واحدة!» at the latest as they play it. A player left with one card who has not called SHALL be open to being caught by the opponent until the opponent's next move. A caught player SHALL draw two cards.

#### Scenario: Called in time
- **WHEN** player A calls «واحدة!» and plays down to one card
- **THEN** player A cannot be caught

#### Scenario: Caught
- **WHEN** player A plays down to one card without calling and player B taps «أمسكتك!» before making a move
- **THEN** player A draws two cards

#### Scenario: Too late to catch
- **WHEN** player A plays down to one card without calling and player B plays or draws first
- **THEN** player A can no longer be caught for that card

### Requirement: Round end and scoring
A player who plays their last card SHALL win the round, even if that card is an action card; a final +2 or wild +4 SHALL still make the opponent draw. The winner SHALL score the cards left in the opponent's hand: number cards at face value, skip, reverse and +2 at 20 points, wild and wild +4 at 50 points.

#### Scenario: Round won
- **WHEN** player A plays their last card and player B holds a 7, a skip and a wild
- **THEN** player A scores 77 points

### Requirement: Match end
The match SHALL continue round after round until a player reaches 500 points or more; that player SHALL win the match. Both players SHALL then be offered a rematch.

#### Scenario: Reaching 500
- **WHEN** player A's total reaches 512 at the end of a round
- **THEN** player A wins the match and a rematch is offered

### Requirement: Turn time limit
Each turn SHALL have a time limit of 30 seconds. When it runs out, the player SHALL draw one card and the turn SHALL pass without playing it.

#### Scenario: Time runs out
- **WHEN** player A does nothing for 30 seconds on their turn
- **THEN** player A draws one card and it is player B's turn

### Requirement: Playing against the computer
A player SHALL be able to play a whole U match against the computer, «أبو ميدان», on their device without a network connection. The computer SHALL follow the same rules, take about a second per move, call «واحدة!» most of the time, and SHALL sometimes catch the player who forgets.

#### Scenario: Offline match
- **WHEN** a player with no connection starts a match against the computer
- **THEN** the match plays to the end with the computer taking its turns
