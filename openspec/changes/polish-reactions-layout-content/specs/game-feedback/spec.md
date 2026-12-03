# Spec Delta

## ADDED Requirements

### Requirement: No background music
The game SHALL NOT play background music, and settings SHALL NOT offer a music option. Earlier music settings stored on a device SHALL be ignored.

#### Scenario: Music previously turned on
- **WHEN** a player who had music turned on in an earlier version opens the updated app
- **THEN** no music plays and settings shows no music option

### Requirement: Reaction sounds match the reaction
Each quick reaction SHALL play its own short sound that reflects it: clapping for 👏, laughter for 😂, a rising "ooh" for 😮, a whoosh for 🔥, a falling sad tone for 😢 and a thoughtful "hmm" for 🤔, on both devices, when sound effects are on.

#### Scenario: Laugh reaction
- **WHEN** player A sends 😂
- **THEN** both players hear the laugh sound, not the clap sound
