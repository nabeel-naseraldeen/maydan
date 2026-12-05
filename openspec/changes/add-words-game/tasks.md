# Tasks

## 1. Rules
- [x] 1.1 Rules, categories, letters and settings validation (`src/words/rules.ts`)
- [x] 1.2 Spelling normalisation and letter check (`normalize.ts`)
- [x] 1.3 Built-in word lists and dictionary with learned words (`lists.ts`, `dict.ts`)
- [x] 1.4 State, reducer (write, stop, review, judge, scoring, rematch) and per-seat view
- [x] 1.5 Computer player and the driver's timed wake-up
- [x] 1.6 Unit tests (spelling, round, scoring, review, match length, computer)

## 2. Rooms and data
- [x] 2.1 `WORDS_GAME`, room type, messages and routing guard
- [x] 2.2 `word_votes` migration, `learn_word`, `learned_words()`, SQL test in CI
- [x] 2.3 Backend methods (Supabase and local) and the learned-words cache

## 3. Interface
- [x] 3.1 Home tile and setup dialog (letters, categories), remembered settings
- [x] 3.2 Writing screen: letter disc with seconds, inputs with marks, «ستوب!», opponent progress
- [x] 3.3 Review screen with accept/reject, and round/match results
- [x] 3.4 Sounds (letter, «ستوب!», ticks), stand-in banner, reactions
- [x] 3.5 Browser checks: bot match, two-player room, stand-in, home at small sizes
- [x] 3.6 Players review all answers (✓/✗ beside the app's check), marks decide, result shows overrules

## 4. Release
- [x] 4.1 README section
- [x] 4.2 Apply the migration to the Supabase project after merge
