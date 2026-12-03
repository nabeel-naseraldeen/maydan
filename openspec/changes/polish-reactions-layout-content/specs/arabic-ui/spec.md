# Spec Delta

## ADDED Requirements

### Requirement: Game screens fit without scrolling
During a match, every screen (help-option choice, category selection, board, question, reveal and result) SHALL fit within the visible screen with no vertical or horizontal scrolling, from 360 by 640 CSS pixels up to desktop. Score cards SHALL stay visible at the top, so reactions shown on them are always seen. Tiles SHALL be at least 48 CSS pixels wide; on screens shorter than 700 pixels, an 8-column board with the 800 level MAY use tiles down to 36 pixels tall.

#### Scenario: Reaction while viewing the board
- **WHEN** the opponent sends a reaction while the player looks at a long board on a 390 by 844 phone
- **THEN** the reaction appears on the opponent's score card without the player scrolling

#### Scenario: Map question on a small phone
- **WHEN** a map question is shown on a 360 by 640 screen
- **THEN** the question, map, timer, all four options and help buttons are visible without scrolling

### Requirement: Menus fit common phones
Settings and the badges screen SHALL fit without scrolling on a 390 by 844 screen, and MAY scroll on smaller screens rather than hiding content.

#### Scenario: Badges on a common phone
- **WHEN** the badges screen opens on a 390 by 844 phone
- **THEN** all twelve badges are visible without scrolling
