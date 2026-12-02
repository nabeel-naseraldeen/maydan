# Spec Delta

## ADDED Requirements

### Requirement: Help-option choice screen
Before category selection the game SHALL show each player the nine help options with an Arabic name and a one-line description, let them select exactly three, and confirm. On a single shared device the two players SHALL choose one after the other. During the match each player's score card and help-option buttons SHALL show only their chosen options.

#### Scenario: Selecting three
- **WHEN** a player has three options selected and taps a fourth
- **THEN** the fourth is not selected until one of the three is deselected, and the confirm button is enabled only with exactly three selected

#### Scenario: Two answers selection
- **WHEN** a player using two answers taps a first option
- **THEN** it is marked as selected and nothing is submitted until a second, different option is tapped

#### Scenario: Pass the phone
- **WHEN** two players share one phone
- **THEN** the first player chooses and confirms, then the screen asks the second player to choose
