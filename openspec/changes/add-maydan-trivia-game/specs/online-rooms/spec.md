# Spec Delta

## Purpose

Lets two players on different devices meet in a private room using a short code, keeps both of them seeing the same game state, and lets a match continue after a disconnect.

## ADDED Requirements

### Requirement: Create a room with a shareable code
A player SHALL be able to create a room and receive a 4-character code made of uppercase Latin letters and digits that excludes look-alike characters (0, O, 1, I, L). The code SHALL be unique among active rooms and easy to copy or share.

#### Scenario: Room created
- **WHEN** a player taps create room while online
- **THEN** a code such as K7QX is shown with copy and share actions, and the player waits for an opponent

### Requirement: Join a room by code
A second player SHALL be able to join by entering the code, case-insensitively. A room SHALL accept exactly two players; others SHALL be told the room is full.

#### Scenario: Successful join
- **WHEN** a player enters k7qx for a waiting room
- **THEN** both players see each other as connected and category selection begins

#### Scenario: Unknown or expired code
- **WHEN** a player enters a code with no active room
- **THEN** the player sees a message that the room was not found

#### Scenario: Room full
- **WHEN** a third player enters the code of a room that already has two players
- **THEN** the third player sees a message that the room is full and is not added

### Requirement: Both players see the same game state
Every accepted game action SHALL be reflected on both devices, and both devices SHALL show the same board, scores, turn and question. Actions SHALL be applied in a single agreed order so the two views never diverge.

#### Scenario: Opponent sees a move
- **WHEN** player A opens a tile
- **THEN** player B sees the same question and options within normal network delay

#### Scenario: Simultaneous inputs
- **WHEN** both players send an action at nearly the same moment
- **THEN** only the action valid for the current turn is applied and both devices show the same result

### Requirement: Opponent connection status is visible
Each player SHALL see whether their opponent is currently connected.

#### Scenario: Opponent drops
- **WHEN** player B loses their connection during a match
- **THEN** player A sees that player B is disconnected

### Requirement: Rejoin and resume a match
A player who disconnects SHALL be able to return to the same room on the same device and continue from the latest saved state, without losing scores or progress.

#### Scenario: Resume after app restart
- **WHEN** player B closes the app mid-match and reopens it within 24 hours
- **THEN** player B is offered to rejoin room K7QX and, after rejoining, sees the current board and scores

#### Scenario: Match pauses while the room creator is away
- **WHEN** the room creator is disconnected
- **THEN** the other player sees that the match is paused until the creator returns

### Requirement: Only seated players can access a room
A room's state SHALL be readable and changeable only by the two players seated in it.

#### Scenario: Outsider cannot read a room
- **WHEN** a device that is not one of the two seated players requests a room's state
- **THEN** the request is refused

### Requirement: Rooms expire
A room SHALL expire 24 hours after its last activity, after which its code SHALL no longer be joinable and its state SHALL be deleted.

#### Scenario: Expired room
- **WHEN** a player tries to rejoin a room 25 hours after its last activity
- **THEN** the player is told the room has expired

### Requirement: Clear offline behaviour
When the device has no internet connection, the app SHALL still open and SHALL tell the player that online play needs a connection instead of failing silently.

#### Scenario: Create room while offline
- **WHEN** a player taps create room with no connection
- **THEN** the player sees a message that an internet connection is needed
