# Spec Delta

## ADDED Requirements

### Requirement: Specific online error messages
When an online action fails, the player SHALL see an Arabic message that names the kind of problem: no internet connection, online sign-in unavailable, the server refused the request, or the server did not answer in time.

#### Scenario: Sign-in disabled on the server
- **WHEN** a player taps create room and the server refuses anonymous sign-in
- **THEN** the player sees that online sign-in is currently unavailable, not a generic error

### Requirement: Home screen logo
The home screen SHALL show the game's logo together with its Arabic name.

#### Scenario: Logo shown
- **WHEN** the app opens
- **THEN** the logo and the name ميدان appear at the top of the home screen
