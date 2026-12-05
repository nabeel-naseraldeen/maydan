# Design

## Context

Hand and U share a host-authoritative card room (`CardGame`, `TableHostEngine`, `TableOnlineController`). Both seats already send intents to the host; nothing requires turns, so a simultaneous game fits the same layer.

## Decisions

- **Same room layer.** `WORDS_GAME` is a `CardGame` with its own messages (`wView`, `wIntent`, …). The host applies both players' answers; the guest's view hides the host's answers while writing (and vice versa), showing only the filled count.
- **Answers as debounced intents.** Each device keeps its answers locally and sends `write` 600 ms after a change (120 ms after «ستوب!»), and on blur. `stop` carries the final answers.
- **Stages inside `playing`.** `stage: 'write' | 'review'`; the engine's deadline timer ends writing (into review) and review (into scoring). The result pause and next letter reuse `roundEnd`/`nextRound`.
- **Checking is local and deterministic.** `normalizeWord` unifies spelling; `wordKey` drops «ال»; a word matches the list exactly or within one edit (four letters or more). The letter check accepts the word with or without «ال».
- **Human review** of all answers: `suggested(check)` gives the app's default; a `judge` intent sets yes/no on any non-empty answer of the other player and can change until that player presses «تم». `overruled` in the round result records where a mark differs from the app. Unknown words left unmarked get the judgement `auto` (timeout or the computer): accepted but never learned.
- **Learned words.** `word_votes` (one row per category, word and host) is reachable only through `learn_word` (host of a two-player room, Arabic word, 100 votes a day) and `learned_words()` (three distinct hosts). The client caches the list in local storage and merges it into the dictionary at start.
- **Computer player.** It plans each letter's answers (15 % misses) over the first minute and calls «ستوب!» when it has them all. `BotBrain.nextAt` lets the driver wake it at those times.
- **«ه» shown as «هـ»** so it is not read as the digit ٥.

## Risks

- The built-in list cannot cover every name or object; the other player's decision and the learned list cover the rest.
- A host could vote for nonsense words, but three different hosts are needed per word.
