# Spec Delta

## ADDED Requirements

### Requirement: U rooms
A player SHALL be able to create a room for U, and a player joining by its code SHALL enter the U table. Quiz and Hand rooms SHALL keep working as before.

#### Scenario: Joining a U room
- **WHEN** player A creates a U room and player B joins with its code
- **THEN** both players see the U table

#### Scenario: Hand room after this change
- **WHEN** a player on this version and a player on the previous version play a Hand room
- **THEN** the Hand match works as before

### Requirement: Hidden cards in U rooms
In a U room, a player's device SHALL NOT receive the opponent's cards or the order of the stock, in realtime messages or in the room snapshot stored on the server. Each device SHALL receive only its own hand, the top of the discard pile, the colour to match, and counts of the opponent's hand and the stock.

#### Scenario: Guest inspects network traffic
- **WHEN** the guest reads every message and the stored room snapshot during a U match
- **THEN** none of them contain the host's cards or the stock order

### Requirement: Resume a U match
A U match SHALL resume after either player reconnects within the room's lifetime, with the same hands, discard pile, scores and turn. If the full match state is no longer available on the device that holds it, both players SHALL be told the match cannot continue and SHALL be offered a new match.

#### Scenario: Guest reconnects
- **WHEN** the guest's connection drops for 30 seconds and returns
- **THEN** the guest sees their same hand and the match continues from the same turn

### Requirement: U moves are checked by the match authority
Every U move SHALL be checked against the rules by the device that runs the match before it takes effect. A refused move SHALL leave the match unchanged and SHALL show the player a short reason in Arabic.

#### Scenario: Card that does not match
- **WHEN** a player's device sends a card that does not match the top of the discard pile
- **THEN** the match does not change and the player sees why
