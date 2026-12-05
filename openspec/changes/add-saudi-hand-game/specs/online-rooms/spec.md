# Spec Delta

## ADDED Requirements

### Requirement: Rooms have a game type
A room SHALL be created for one game, either the quiz or Saudi Hand, chosen by the player who creates it. A player joining by code SHALL enter that room's game. Rooms created before this change SHALL be treated as quiz rooms.

#### Scenario: Joining a Hand room
- **WHEN** player A creates a Hand room and player B joins with its code
- **THEN** both players see the Hand table, not the quiz

#### Scenario: Older room
- **WHEN** a player rejoins a quiz room created by an earlier version
- **THEN** the quiz match resumes as before

### Requirement: Hidden cards in Hand rooms
In a Hand room, a player's device SHALL NOT receive the opponent's cards or the order of the stock. This SHALL apply to realtime messages and to the room snapshot stored on the server. Each device SHALL receive only the cards it may see: its own hand, the table melds, the top of the discard pile, and counts of the opponent's hand and the stock.

#### Scenario: Guest inspects network traffic
- **WHEN** the guest reads every message and the stored room snapshot during a match
- **THEN** none of them contain the host's cards or the stock order

### Requirement: Resume a Hand match
A Hand match SHALL resume after either player reconnects within the room's lifetime, with the same hands, table, scores and turn. If the full match state is no longer available on the device that holds it, both players SHALL be told the match cannot continue and SHALL be offered a new match in the same room.

#### Scenario: Guest reconnects
- **WHEN** the guest's connection drops for 30 seconds and returns
- **THEN** the guest sees their same hand and the match continues from the same turn

#### Scenario: Host lost the match
- **WHEN** the host reinstalls the app and rejoins the room
- **THEN** both players are told the match cannot continue and are offered a new match

### Requirement: Moves are checked by the match authority
Every Hand move SHALL be checked against the rules by the device that runs the match before it takes effect. A rejected move SHALL leave the match unchanged and SHALL show the player a short reason in Arabic.

#### Scenario: Invalid meld sent
- **WHEN** a player's device sends a meld that breaks the rules
- **THEN** the match does not change and the player sees why the meld was rejected
