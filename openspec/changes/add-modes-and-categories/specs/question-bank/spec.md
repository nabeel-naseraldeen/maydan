# Spec Delta

## ADDED Requirements

### Requirement: Flag questions
A question MAY carry a flag reference naming one country. The game SHALL show that country's flag above the options, and the content check SHALL reject a flag reference that has no flag artwork.

#### Scenario: Flag question shown
- **WHEN** a player opens a tile whose question has the flag of Japan
- **THEN** both players see the flag of Japan above the four options

### Requirement: Reasoning questions
A riddle or maths/logic question whose answer follows from reasoning alone MAY be marked as a reasoning question instead of carrying a source URL. Every other question SHALL still carry a source.

#### Scenario: Riddle without a source
- **WHEN** a riddle is marked as a reasoning question and has no source
- **THEN** the content check passes for that question

### Requirement: 800-point questions
Point values SHALL include 800 for the hardest questions. A category SHALL be offered for a match only if it has at least 3 verified questions at each level used by that match.

#### Scenario: Category without 800 questions
- **WHEN** a match uses levels up to 800 and a category has only two verified 800-point questions
- **THEN** that category is not offered for that match
