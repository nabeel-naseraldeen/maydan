# Spec Delta

## Purpose

Defines what a ميدان question is, the factual-accuracy rules every question must meet before it reaches players, and how questions are chosen for a board so matches feel fresh.

## ADDED Requirements

### Requirement: Question record contract
Every question SHALL have a unique id, a category, a point value of 200, 400 or 600, Arabic question text, exactly four distinct Arabic options, the index of the single correct option, a source URL backing the fact, and a verified flag.

#### Scenario: Valid record accepted
- **WHEN** a question has all fields, four distinct options, an answer index from 0 to 3 and an https source URL
- **THEN** the content check passes for that question

#### Scenario: Malformed record rejected
- **WHEN** a question has three options, a duplicate id, or no source
- **THEN** the content check fails and names the offending question id

### Requirement: Only verified questions reach players
Questions marked unverified SHALL be excluded from every released build of the game.

#### Scenario: Draft question excluded
- **WHEN** a question has verified set to false
- **THEN** it never appears on a board in the deployed PWA or APK

### Requirement: Questions state durable, single-answer facts
Each question SHALL ask about a fact that does not change over time, and exactly one of its options SHALL be correct according to its source. Questions about current office holders, current champions, current records or other changing facts SHALL NOT be verified.

#### Scenario: Time-sensitive question
- **WHEN** a reviewer finds a question asking who currently holds an office
- **THEN** it stays unverified and is rewritten or removed

### Requirement: Difficulty follows point value
Point value SHALL reflect difficulty: 200 for widely known facts, 400 for facts known to an interested player, 600 for specialist or less familiar facts.

#### Scenario: Tier reviewed
- **WHEN** a reviewer verifies a 600-point question
- **THEN** the reviewer confirms it is meaningfully harder than the category's 200-point questions before marking it verified

### Requirement: Minimum content per category
A category SHALL be offered for selection only if it has at least 3 verified questions at each point value, so a full column can always be filled.

#### Scenario: Thin category hidden
- **WHEN** a category has only two verified 600-point questions
- **THEN** that category is not offered during category selection

### Requirement: Option order is shuffled
The position of the correct option SHALL vary between showings, so players cannot learn answers by position.

#### Scenario: Same question seen twice
- **WHEN** the same question appears in two different matches
- **THEN** its options may appear in a different order, and scoring still uses the correct option

### Requirement: Avoid repeating recently seen questions
When filling a board, the game SHALL prefer questions neither player has seen recently on their device, and SHALL only reuse seen questions when no unseen question is available for that tile.

#### Scenario: Fresh questions preferred
- **WHEN** both players have recently seen 5 of the 10 verified 200-point History questions
- **THEN** the History 200 tile uses one of the 5 unseen questions

### Requirement: Questions are editable as content
Adding, correcting or removing questions SHALL NOT require changes to game code; a content update followed by a normal build SHALL be enough.

#### Scenario: New question shipped
- **WHEN** a verified question is added to a category's content and the site is rebuilt
- **THEN** the new question can appear on boards
