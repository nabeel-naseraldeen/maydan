# Spec Delta

## ADDED Requirements

### Requirement: Choosing a game
The home screen SHALL let the player choose between «تحدي المعرفة» (the quiz) and «هاند سعودي» before creating a room. Joining by code SHALL NOT ask for a game. Saudi Hand SHALL offer a 2-player room and a match against the computer.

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
The player SHALL select cards by tapping them, and selected cards SHALL be raised. One main button labelled in Arabic SHALL follow the turn: «سحب» (draw) before drawing, «نزّل» (meld) with three or more cards selected, «ارمِ» (discard) with one, and «أنهِ الجولة» when no cards are left. The player SHALL also be able to tap the stock to draw, tap the discard to take it (before drawing) or to discard the one selected card (after drawing), tap a meld to lay the selection off on it, double-tap a card to discard it after drawing. There SHALL be no undo button: once taken or played, a card stays. Tapping the discard SHALL take it only when the player can use it this turn; otherwise an Arabic message SHALL tell them to draw from the stock. Leaving a match SHALL ask for confirmation first. Text in the app SHALL NOT be selectable, and copy, cut, paste and the long-press menu SHALL be blocked everywhere, input fields included. No screen SHALL scroll: menus are compacted on short screens and zoomed out just enough when they still do not fit.

#### Scenario: Not the player's turn
- **WHEN** it is the opponent's turn
- **THEN** no main button is shown, the piles cannot be used, and the player can still select and sort cards

### Requirement: Sorting the hand
The player SHALL be able to sort their hand by suit or by rank and to drag any card to any position in the hand. The order SHALL be kept on that device only.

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

### Requirement: Green-felt table layout
The Hand table SHALL use Maydan's own layout: a top bar with the round and both totals, the opponent's round avatar with fanned card backs and a name chip, a large rounded green felt with the stock and discard in its centre and each player's melds on their own side (the opponent's above, the player's below), the player's hand in up to two rows of large overlapping cards, and a bottom bar with the player's avatar, a turn-timer ring, the reactions button and the opening sum (x/51). It SHALL NOT copy another app's characters, art or branding.

#### Scenario: Turn timer
- **WHEN** it is a player's turn
- **THEN** a ring around that player's avatar shrinks with the time left and turns red in the last seconds

### Requirement: Card motion
Cards SHALL move smoothly between the hand, the table and the piles: a drawn card from the stock or discard into the hand, a discarded or melded card from the hand to its place, and the opponent's discards and melds from their hand. A new round SHALL deal the hand card by card. Motion SHALL be skipped when the device asks for reduced motion.

#### Scenario: Opponent discards
- **WHEN** the opponent discards
- **THEN** the card glides from the opponent's hand to the discard pile on the player's screen

### Requirement: Play against the computer
When Hand is selected, the home screen SHALL offer «العب ضد الكمبيوتر». The match SHALL run entirely on the device, work without internet, use the same rules, timer, results and rematch as an online match, and show the computer as «أبو ميدان» with its own picture.

#### Scenario: Offline match
- **WHEN** the device is offline and the player starts a match against the computer
- **THEN** the match plays normally to its end

### Requirement: Meld hints
While a round is played, the cards in the player's hand that can form melds SHALL be highlighted, each meld in its own colour, so the player can see what could go down.

#### Scenario: Three of a kind in hand
- **WHEN** the player holds 9♠ 9♥ 9♦
- **THEN** those three cards glow in the same colour
