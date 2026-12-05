# Spec Delta

## ADDED Requirements

### Requirement: Reactions in Hand matches
A Hand match SHALL offer the same reactions as a quiz match: the quick emojis, Maydan's voice lines, and the clips of a voice pack imported on the device. On the Hand table they SHALL open from one round button as a bottom sheet of pictures, with tabs for the pack, the voice lines and silent faces, and no chat. They SHALL use the same rate limits, bubbles and sounds as in the quiz, and SHALL be available during rounds and between rounds.

#### Scenario: Voice line during a Hand match
- **WHEN** player A sends a voice line from the picture panel during a Hand round
- **THEN** player B sees its bubble and both hear it, as in a quiz match

#### Scenario: Pack clip, opponent without the pack
- **WHEN** player A sends a clip from their imported pack and player B has not imported it
- **THEN** player B sees the clip's emoji and label and hears the stand-in sound

### Requirement: Card sounds and vibration
A Hand match SHALL play short recorded card sounds for drawing, placing, melding and discarding, a shuffle when a round is dealt, and sounds for a rejected move, the player's turn starting and the end of a round, with a distinct sound for a «هاند». They SHALL follow the sound and vibration settings.

#### Scenario: Sound off
- **WHEN** sound effects are off and the player discards
- **THEN** no sound plays

### Requirement: Picture reactions
Reactions SHALL be shown as pictures (Fluent Emoji, MIT) in the panel, the quick bar and the bubbles, and SHALL fall back to the text emoji when a picture is missing. The pictures SHALL be cached for offline use.

#### Scenario: Silent face
- **WHEN** player A sends 🥳 from the faces tab
- **THEN** player B sees its picture in A's bubble and no sound plays
