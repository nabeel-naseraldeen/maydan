# Spec Delta

## Purpose

Defines how a match of «إنسان، حيوان، نبات، جماد» is played between two players: the setup, the letter, writing and «ستوب!», the app's checking, the players' review of each other's answers, scoring and learned words.

## ADDED Requirements

### Requirement: Match setup
Before a match the creator SHALL choose 3, 5 or 7 letters and at least three of the categories إنسان، حيوان، نبات، جماد، بلاد، أكلة. Both players SHALL play with the same settings.

#### Scenario: Too few categories
- **WHEN** fewer than three categories are selected
- **THEN** the match cannot start

### Requirement: Letter and writing
Each round SHALL use a random letter not used earlier in the match, from all 28 letters of the Arabic alphabet. The dealing device SHALL deal every letter once before any letter comes again, across matches. Both players SHALL write one answer per category at the same time for at most 90 seconds. A device SHALL NOT receive the other player's answers while writing, only how many boxes are filled.

#### Scenario: Hidden answers
- **WHEN** the other player has written two answers
- **THEN** this device shows two filled marks and none of their words

### Requirement: «ستوب!»
A player whose every box holds a word starting with the letter SHALL be able to call «ستوب!». The other player SHALL then have 5 seconds to finish. A call with an empty box or a word on another letter SHALL be refused.

#### Scenario: Calling stop
- **WHEN** a player calls «ستوب!» with all answers on the letter
- **THEN** writing ends 5 seconds later for both players

### Requirement: Checking answers
When writing ends, the app SHALL check each answer: empty, wrong letter, known (in the word list or the learned words, allowing one spelling slip in words of four letters or more and ignoring أ/إ/ا, ة/ه, ى/ي and «ال»), or unknown. No AI service SHALL be used.

#### Scenario: Wrong letter
- **WHEN** the letter is ب and a player wrote «تفاح»
- **THEN** the app marks it as the wrong letter

### Requirement: Reviewing answers
After the app's check, each player SHALL review all of the other player's answers within 40 seconds, marking each one correct or wrong, with the app's check shown beside each answer for verification. A player's mark SHALL decide the answer, even against the app's check; an answer the player did not mark SHALL follow the app's check, and an unknown word nobody marked SHALL be accepted. The round result SHALL show which answers a player decided against the app.

#### Scenario: Unknown word rejected
- **WHEN** the other player rejects an unknown word
- **THEN** it scores 0

#### Scenario: Player overrules the app
- **WHEN** the app accepts a known word but the other player marks it wrong
- **THEN** it scores 0 and the result marks it as the player's decision

### Requirement: Scoring
A scoring answer SHALL earn 10 points, or 5 when both players wrote the same word. Empty, wrong-letter and rejected answers SHALL earn 0. The player who called «ستوب!» SHALL earn 5 more if all their answers scored. The highest total after the last letter SHALL win; equal totals are a draw.

#### Scenario: Same word
- **WHEN** both players wrote «سلحفاة» and «السلحفاه» for حيوان
- **THEN** each earns 5 points for it

### Requirement: Learned words
When a player accepts an unknown word, the room creator's device SHALL record one vote for it. A word accepted by the hosts of three different matches SHALL count as known for everyone.

#### Scenario: Third vote
- **WHEN** a third different host accepts the same word
- **THEN** it is returned by the learned words list and checked as known

### Requirement: Playing the computer
A player SHALL be able to play أبو ميدان on the device without internet. The computer SHALL write its answers over time, call «ستوب!» when it has them all, and decide on the player's unknown words. It SHALL also stand in for a guest who left an online room until they return.

#### Scenario: Offline match
- **WHEN** a player starts a match against the computer without internet
- **THEN** the match plays to the end on the device
