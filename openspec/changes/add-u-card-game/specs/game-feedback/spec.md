# Spec Delta

## ADDED Requirements

### Requirement: Reactions in U matches
U matches SHALL offer the same reactions as Hand matches: the round 🎙️ button with the picture panel, Maydan's voice lines, silent faces and the player's imported voice pack, with the same rate limits and spacing between voices.

#### Scenario: Voice pack in a U match
- **WHEN** a player sends a clip from their voice pack during a U match
- **THEN** the opponent hears it and sees its picture, as in a Hand match

### Requirement: U card sounds and vibration
U SHALL play card sounds for dealing, drawing and playing a card, a stronger sound when a +2 or wild +4 hits the player, and a voice call «واحدة!» when either player calls it. Sounds SHALL follow the sound setting and vibration SHALL follow the vibration setting.

#### Scenario: Opponent calls «واحدة!»
- **WHEN** the opponent calls «واحدة!» with sound on
- **THEN** the player hears the «واحدة!» call

#### Scenario: Sound off
- **WHEN** sound is off and the player is hit by a wild +4
- **THEN** no sound plays
