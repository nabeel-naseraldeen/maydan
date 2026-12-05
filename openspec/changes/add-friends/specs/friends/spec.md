## ADDED Requirements

### Requirement: Friend code
Each player SHALL have a six-character friend code that stays the same on that device, shown on the friends screen with copy and share.

#### Scenario: Code stays
- **WHEN** a player opens the friends screen twice
- **THEN** the same code is shown

### Requirement: Adding friends
A player SHALL be able to add a friend by their code, or add the other player of an online room they played in. Friendship SHALL be mutual. Adding one's own code SHALL be refused, and a player SHALL have at most 100 friends.

#### Scenario: Add by code
- **WHEN** علي enters هدى's code
- **THEN** each sees the other in their friends list

#### Scenario: Add after a match
- **WHEN** a player taps «أضف كصديق» on the result screen of an online match
- **THEN** the other player becomes their friend

### Requirement: Friends list
The friends list SHALL show each friend's name, whether they are online (app open in the last 75 seconds), and the record of finished online matches between the two. A player SHALL be able to remove a friend, which removes the friendship for both.

#### Scenario: Head-to-head
- **WHEN** هدى hosted a Hand match that علي won
- **THEN** هدى's list shows 0 – 1 against علي and علي's shows 1 – 0

### Requirement: Invites
While waiting in a room they created, a player SHALL be able to invite a friend. The friend SHALL see the invite on their home screen for 10 minutes while the seat is free, and joining SHALL take one tap. Invites SHALL only go to friends and only for the sender's own room with a free seat.

#### Scenario: Invite accepted
- **WHEN** هدى invites علي from the waiting room and علي taps «انضم»
- **THEN** علي joins هدى's room and the match starts

#### Scenario: Seat taken
- **WHEN** someone else joins the room first
- **THEN** the invite disappears
