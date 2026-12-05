# Proposal

## Why

The owner asked for an energetic two-player game. Of the options reviewed, «إنسان، حيوان، نبات، جماد» was chosen: everyone in the Arab world grew up with it, two players race on the same letter, and the «ستوب!» moment and the arguments over answers make it loud and fun. The owner wants the app to correct the answers itself, without any AI service.

## What Changes

- Add **«إنسان حيوان»** as a fourth game; the home screen shows four game tiles in two rows.
- **Setup:** 3, 5 or 7 letters, and the categories (إنسان، حيوان، نبات، جماد، بلاد, optional أكلة; at least three). The last choice is remembered.
- **A round:** a random letter; both players write at once for 90 s; answers are hidden until writing ends; «ستوب!» (all boxes filled on the letter) leaves the other player 5 s.
- **Checking without AI:** a built-in word list per category with spelling forgiveness. After writing, each player reviews all of the other's answers and marks each correct or wrong (40 s), with the app's check shown beside each for verification. The players' marks decide; unmarked answers follow the app's check.
- **Scoring:** 10 unique, 5 same, 0 empty/wrong letter/rejected, +5 «ستوب!» bonus when all the caller's answers scored.
- **Learned words:** accepted unknown words get one vote from the room creator; three different hosts make a word valid for everyone (Supabase table and functions).
- **Everything else like Hand and U:** online rooms, أبو ميدان offline, the computer standing in for a guest who left, reactions and voice packs, the confirmation before leaving, sounds for the letter, «ستوب!» and the last seconds.
- **Bot driver:** the computer can act on a schedule (timed answers), and a step it planned is no longer cancelled by the other player's moves.

## Capabilities

### New Capabilities
- `words-game`: rules, checking, scoring and the computer player of «إنسان حيوان».

### Modified Capabilities
- None (online rooms, reactions and the stand-in work as for the card games).

## Impact

- New `src/words/`, `src/ui/screens/words/`, `src/session/useWords.ts`, `src/session/learnedWords.ts`.
- `src/session/games.ts` (WORDS_GAME), `src/net/types.ts` (room type and messages), `src/ui/App.tsx`, `Home.tsx`, settings, strings, sounds, styles.
- New migration `supabase/migrations/20261205000000_learned_words.sql` and its test; CI runs the test.
- Older app versions show «حدّث التطبيق» for these rooms (existing unknown-game guard).
