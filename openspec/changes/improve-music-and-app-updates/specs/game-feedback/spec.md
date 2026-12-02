# Spec Delta

## ADDED Requirements

### Requirement: Choice of music tracks
When background music is on, the player SHALL be able to choose between an upbeat track and a calm track, and the choice SHALL be remembered on the device. Music SHALL stay quieter than sound effects and loop without audible gaps.

#### Scenario: Switching track
- **WHEN** a player with music on chooses the calm track in settings
- **THEN** the upbeat music stops and the calm track starts, and the calm track is still selected after reopening the app
