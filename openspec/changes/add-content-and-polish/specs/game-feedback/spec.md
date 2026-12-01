# Spec Delta

## ADDED Requirements

### Requirement: Sound effects
The game SHALL play short sounds for a correct answer, a wrong answer, the start of a steal, each of the last five seconds of a countdown, and the end of a match. Sounds SHALL be generated in the app, so they work offline.

#### Scenario: Correct answer sound
- **WHEN** an answer is revealed as correct
- **THEN** both players hear the correct-answer sound

### Requirement: Mute setting
A setting SHALL turn all sounds off, and the choice SHALL be remembered on the device.

#### Scenario: Muted
- **WHEN** a player turns sounds off and reloads the app
- **THEN** no sounds play and the setting is still off

### Requirement: Feedback animations
Revealing an answer, changing a score and showing the match result SHALL be animated, and animations SHALL be reduced when the device asks for reduced motion.

#### Scenario: Reduced motion
- **WHEN** the device has reduced motion enabled
- **THEN** the game shows the same information without movement
