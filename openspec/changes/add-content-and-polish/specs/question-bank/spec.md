# Spec Delta

## ADDED Requirements

### Requirement: Map questions
A question MAY carry a map reference naming one country. The game SHALL show that question with a map of the surrounding region and the named country highlighted, and the content check SHALL reject a map reference that does not match a country in the bundled map data.

#### Scenario: Map question shown
- **WHEN** a player opens a tile whose question has a map reference to Egypt
- **THEN** both players see a map of the region with Egypt highlighted above the four options

#### Scenario: Unknown map reference
- **WHEN** a question's map reference names a country code that is not in the map data
- **THEN** the content check fails and names the question id

### Requirement: Larger question bank
The bank SHALL offer at least nine categories, including maps, animals, and inventions and technology, each with at least 15 verified questions per point value in the original six categories and at least 10 in the new ones.

#### Scenario: New categories offered
- **WHEN** a player reaches category selection
- **THEN** maps, animals, and inventions and technology are among the categories offered
