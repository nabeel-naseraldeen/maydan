# Spec Delta

## ADDED Requirements

### Requirement: U on the home screen
The home screen SHALL show a third game tile, «U», next to «تحدي المعرفة» and «هاند سعودي». With U chosen, the actions SHALL be creating a room, joining a room and playing against the computer, as for Hand. The game SHALL never be named or shown as "UNO" or «أونو».

#### Scenario: Choosing U
- **WHEN** the player taps the U tile
- **THEN** the actions offer creating a U room, joining a room and playing against أبو ميدان

### Requirement: U cards
U cards SHALL be drawn by the app in Maydan's own style: the four colours teal, gold, coral and violet; the number or an icon for skip, reverse and +2 in a ring in the middle, repeated in two corners; wild cards built from the coloured squares of the Maydan logo; and a navy back with a gold «U». Numbers SHALL follow the player's digit setting, and 6 and 9 SHALL be told apart.

#### Scenario: A card in hand
- **WHEN** the player holds a violet 9
- **THEN** the card is violet, shows the 9 in its ring and corners, and the 9 is marked so it is not read as a 6

### Requirement: U table fits a phone screen
The U table SHALL use the same layout as the Hand table: the opponent's avatar, name and fanned card backs at the top; the stock and discard pile in the middle of a green felt; the player's hand at the bottom; the player's avatar, reactions and actions in the bottom bar. It SHALL fit 320×568, 360×640 and 390×844 screens without scrolling, with up to 25 cards in hand.

#### Scenario: Large hand on a small phone
- **WHEN** a player holds 25 cards on a 360×640 screen
- **THEN** every card can be seen and reached without scrolling the page

### Requirement: Colour to match is clear
The table SHALL always show the colour to match, including after a wild card, as a coloured ring around the discard pile and a short label.

#### Scenario: After a wild card
- **WHEN** a player plays a wild card and chooses gold
- **THEN** the discard pile shows a gold ring and the label names gold

### Requirement: Playing U cards
On their turn, cards the player can play SHALL stand out and cards they cannot SHALL be dimmed. Tapping a playable card SHALL play it, and tapping a wild card SHALL first ask for a colour. Tapping the stock SHALL draw; a drawn card that fits SHALL be offered with «العبها» and «احتفظ». Cards SHALL be reorderable by dragging, and a sort button SHALL sort by colour or by number.

#### Scenario: Playing a wild card
- **WHEN** the player taps a wild card on their turn
- **THEN** four colour buttons appear, and the card is played with the chosen colour

#### Scenario: Not the player's turn
- **WHEN** it is the opponent's turn
- **THEN** tapping a card plays nothing, and the player can still reorder their hand

### Requirement: «واحدة!» and «أمسكتك!» buttons
A «واحدة!» button SHALL appear while the player holds two cards on their turn, and SHALL stay available until they play. A «أمسكتك!» button SHALL appear while the opponent holds one card without having called, until the player makes a move.

#### Scenario: Catching the opponent
- **WHEN** the opponent plays down to one card without calling
- **THEN** the player sees «أمسكتك!», and tapping it makes the opponent draw two cards

### Requirement: U round and match results
At the end of a round the table SHALL show who won, the cards left in the loser's hand with their points, and both totals out of 500. At the end of the match it SHALL show the winner and offer a rematch and leaving.

#### Scenario: End of a round
- **WHEN** a round ends with the loser holding cards worth 77 points
- **THEN** the results show those cards, +77 for the winner and both totals
