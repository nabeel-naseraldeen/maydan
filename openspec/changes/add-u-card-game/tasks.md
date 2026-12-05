# Tasks

## 1. Rules engine (`src/u/`)

- [x] 1.1 Cards and constants: 108 cards with ids 0–107 (four colours of one 0, two of each 1–9, two each of skip, reverse and +2; four wild; four wild +4), colour/kind/number helpers, point values (face value, actions 20, wild 50), a shuffle with an injectable RNG, and `U_RULES`; verify unit tests for the deck counts in the `u-game` spec "Deck" and for card values
- [x] 1.2 Deal and starting card: 7 cards each, the first discard turned up, a wild +4 returned and re-turned, the starting player random then alternating, and the starting card's effect (skip/reverse/+2 on the starting player, wild colour chosen by them); verify unit tests for each scenario in "Deal and starting card" and "Starting player and the starting card's effect"
- [x] 1.3 Reducer for a turn: `play` (matching by colour, number or symbol; wild colours), `draw` (one card, only the drawn card playable afterwards), `pass`, skip/reverse/+2/wild +4 effects for two players, the wild +4 restriction, and the empty-stock reshuffle; verify unit tests for each scenario in "Playing a card", "Drawing", "Stock runs out", "Skip and reverse", "Plus two" and "Wild cards", including refusal reasons
- [x] 1.4 «واحدة!» call and catch: `call` with two cards on one's turn, `catchable` after playing down to one card without calling, `catch` with the two-card penalty, and the window closing on the opponent's next move; verify unit tests for each scenario in "Calling «واحدة!»"
- [x] 1.5 Round end, scoring, match end and turn timeout: winning on the last card (a final +2/+4 still draws), scoring the loser's hand, the 500 target, rematch, and the 30-second timeout (draw one, pass); verify unit tests for "Round end and scoring", "Match end" and "Turn time limit"
- [x] 1.6 Per-seat view: own hand, top discard, colour to match, the opponent's card count and «واحدة!» state, stock count, scores, turn, deadline and the last event; verify a test that serialises the guest view and finds none of the host's card ids or the stock order
- [x] 1.7 Bot (`src/u/bot.ts`): the order of preference in the design (winning card, attacking when the opponent has ≤3 cards, keeping wilds, most-held colour), playing a fitting drawn card, calling «واحدة!» 90% of the time; verify unit tests for each preference and a self-play test of 50 whole matches to 500 with no refused move

## 2. Generic card room

- [x] 2.1 `CardGame` definition and `TableHostEngine`: move `HandHostEngine`'s logic behind the definition (apply, timeout, next round, restart, deadlines); verify the existing Hand host tests pass unchanged against a Hand definition
- [x] 2.2 `TableOnlineController`: move `HandOnlineController`'s logic behind the definition, with the message names and storage key from the definition (Hand keeps `handView`/`handIntent`/`handReject`/`handLost`/`handHello` and `maydan.hand.`); verify the existing Hand online tests pass unchanged and a test asserts Hand's message names on the wire
- [x] 2.3 `useBotTable(game, bot)` replacing `useBotHand`, and `useTable` replacing `useHand`; verify the Hand bot browser check (deal, a few turns, reactions) still passes at 360×640
- [x] 2.4 Unknown-game guard: a room state whose `game` the app does not know shows «هذه الغرفة تحتاج نسخة أحدث من ميدان» with a home button instead of the quiz; verify a unit test with the local backend and a state `{ game: 'future' }`

## 3. Online U rooms and the local match

- [x] 3.1 U game definition (`uView`, `uIntent`, `uReject`, `uLost`, `uHello`, `maydan.u.`), `isURoom`, creating a U room with a lobby state, and routing joins by `game`; verify card-room tests with the local backend for a full U match between two controllers, resend of a lost intent, rejoin of the guest, and `uLost` when the host has no full state
- [x] 3.2 Hidden cards: verify a test that records every message and the stored snapshot during a U match and finds none of the host's cards or the stock order
- [x] 3.3 U against أبو ميدان with `useBotTable` (think delay, auto rematch, bot reactions, catching the player 70% of the time after 0.8–2 s); verify a unit test with fake timers that the bot catches an uncalled last card and a browser check of a match to the first round end

## 4. U cards and table

- [x] 4.1 `UCard` and `UCardBack` from the approved mockup: Maydan colours with a new violet token, the ring, corner marks with colour glyphs, SVG icons for skip/reverse/+2, wild and wild +4 with the Maydan grid, navy back with a gold «U», digits following the setting, and 6/9 underlined; verify a screenshot of every card kind in both digit styles
- [x] 4.2 Extract the shared table pieces from `HandTable` into `src/ui/screens/table/` (top bar with leave confirmation, opponent seat, bottom bar, hand strip with drag reorder) and use them in `HandTable`; verify the Hand browser checks (motion, drag reorder, double-tap discard, reactions, leave confirmation) pass and screenshots match the current look
- [x] 4.3 `UTable`: the felt with stock and discard, the colour ring and label, playable cards raised and others dimmed, tap to play, the wild colour sheet, draw with «العبها» / «احتفظ», sorting by colour or number, the «واحدة!» and «أمسكتك!» buttons, and Arabic refusal messages; verify a two-player browser check that plays a wild, a +2 and a catch
- [x] 4.4 Card motion and sounds in U: hand → discard, stock → hand, opponent fan → discard, deal card by card with the shuffle; a hit sound on +2/+4; the «واحدة!» voice clip (ElevenLabs) with a synthesized fallback, all following the sound and vibration settings; verify unit tests for the U sound events and a browser check that the deal plays its sounds
- [x] 4.5 Round and match results: the winner, the loser's cards with points, both totals out of 500, rematch and leave; verify a browser check at the end of a round and of a match
- [x] 4.6 No scrolling with large hands: up to three overlapping rows and smaller cards past 20; verify the screen audit at 320×568, 360×640 and 390×844 with 25 cards in hand, no scrolling element and nothing cut off

## 5. App, docs and release

- [x] 5.1 Home: the third game tile «U» with its own picture (a gold «U» card), `GameKind` `'u'`, create/join/bot actions, settings persistence, and the strings; verify the home screen audit at the three sizes and a unit test for loading an old settings object
- [x] 5.2 README: describe U as a colour-matching card game with original cards, credit the ElevenLabs «واحدة!» clip, and never mention UNO; verify by reading the README and grepping the repo for "UNO"/«أونو» outside this change's proposal and design
- [x] 5.3 Full checks and an end-to-end pass: Prettier, tsc, ESLint, Vitest and the build; a Hand match between a v0.9.0 build and the new build; and a U match on two phones' sizes; verify all pass, then open the PR and merge only after CI is green

## Workflow follow-up

- Archive this change after the owner confirms U on a device.
