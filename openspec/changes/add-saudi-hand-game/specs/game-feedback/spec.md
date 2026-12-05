# Spec Delta

## ADDED Requirements

### Requirement: Reactions in Hand matches
A Hand match SHALL offer the same reactions as a quiz match: the six quick emojis, the 🎙️ panel with Maydan's voice lines, and the clips of a voice pack imported on the device. They SHALL use the same rate limits, bubbles and sounds as in the quiz, and SHALL be available during rounds and between rounds.

#### Scenario: Voice line during a Hand match
- **WHEN** player A sends a voice line from the 🎙️ panel during a Hand round
- **THEN** player B sees its bubble and both hear it, as in a quiz match

#### Scenario: Pack clip, opponent without the pack
- **WHEN** player A sends a clip from their imported pack and player B has not imported it
- **THEN** player B sees the clip's emoji and label and hears the stand-in sound

### Requirement: Card sounds and vibration
A Hand match SHALL play short sounds for drawing, melding, discarding, a rejected move, the player's turn starting and the end of a round, with a distinct sound for a «هاند». They SHALL follow the sound and vibration settings.

#### Scenario: Sound off
- **WHEN** sound effects are off and the player discards
- **THEN** no sound plays
