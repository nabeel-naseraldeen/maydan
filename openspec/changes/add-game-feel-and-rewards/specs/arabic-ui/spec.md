# Spec Delta

## ADDED Requirements

### Requirement: Feedback settings
The settings screen SHALL offer separate on/off settings for sound effects, background music and vibration, each remembered on the device. The vibration setting SHALL be hidden on devices that cannot vibrate.

#### Scenario: Settings on iPhone browser
- **WHEN** a player opens settings in the iPhone browser
- **THEN** sound effects and music settings are shown, and no vibration setting is shown

### Requirement: Badges screen
The home screen SHALL link to a badges screen listing every badge in Arabic with its name, how to earn it, and whether it has been earned.

#### Scenario: Viewing badges
- **WHEN** a player who has won one match opens the badges screen
- **THEN** the first-win badge is shown as earned and badges not yet earned are shown greyed out with how to earn them
