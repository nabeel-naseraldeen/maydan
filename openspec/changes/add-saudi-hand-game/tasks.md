# Tasks

## 1. Rules engine (`src/hand/`)

- [x] 1.1 Cards and shuffle: 106 cards with ids 0–105, point values (ace 11 or 1 in A‑2‑3, K/Q/J 10, joker by stand‑in), shuffle with an injectable RNG, and the `HAND_RULES` constants; verify unit tests for deck composition (2×52 + 2 jokers) and value rules
- [x] 1.2 Meld validation: sets (3–4, distinct suits), runs (3+, one suit, ace low/high, no wrap), at most one joker and at least two naturals, with joker assignment stored in the meld; verify unit tests covering every scenario in the `hand-game` spec "Valid melds" and "Jokers"
- [x] 1.3 Lay-off and joker swap: extend sets and runs at either end and replace a joker with its natural card; verify unit tests for adding to the opponent's run, a lay-off past a joker, and an invalid lay-off rejected
- [x] 1.4 Reducer for deal, turns and the `endTurn` check:
  - the 14/15 deal, the starting player and alternation;
  - draw from the stock or the discard, and `undoTake`;
  - the atomic `endTurn` check: the 51‑point opening, the taken discard used, a swapped joker used, and the discard required unless the hand is empty;
  - verify unit tests for each scenario in "Deck and deal", "Turn order", "Taking the discard" and "Opening with 51 points"
- [x] 1.5 Round end, «هاند», empty-stock reshuffle, scoring and match end: −30/−60, leftovers with ace 11 and joker 15, 100 for never opening, doubled on «هاند», 5 rounds, draw on equal totals, and rematch; verify unit tests for each scenario in "Winning a round", "Going out with «هاند»", "Empty stock", "Round scoring", "Match length and winner" and "Rematch"
- [x] 1.6 Per-seat view `viewFor(state, seat)`; verify a test that serialises the guest view and finds none of the host's card ids or the stock order in it

## 2. Shared reactions

- [x] 2.1 Extract the reaction logic (`isReaction`, the rate limits, pack metadata cleaning and listeners) out of `OnlineController` into a shared `ReactionHub` used by the quiz controller (host clock sync stays in each controller to keep the quiz untouched); verify the existing `online.test.ts` reaction, voice-line and pack tests still pass unchanged
- [x] 2.2 Extract `ReactionBar` (the emojis, the 🎙️ toggle, `VoicePanel` and newest-reaction playback) and `ReactionBubble` into shared components and use them in the quiz screens; verify the quiz browser check at 360×640 still shows the bar, the panel and bubbles, with no overflow

## 3. Online Hand rooms

- [x] 3.1 Room game type: the `game` field on room state (missing means quiz), creating a Hand room with a lobby state, and joining that routes by `game`; verify unit tests with the local backend for a Hand room and for an old quiz state without `game`
- [x] 3.2 `HandHostEngine`: applies intents through the reducer, runs the 60‑second turn timer and timeout auto-play, round transitions and rematch; verify fake-timer tests for timeout auto-play and round-to-round flow
- [x] 3.3 `HandOnlineController`:
  - the `handView`, `handIntent` (with resend), `handReject` and `handLost` messages;
  - the guest view in the channel and in `rooms.state`;
  - the full state in the host's `localStorage` per version;
  - resume on rejoin, and `handLost` when the host has no full state;
  - reactions through the shared channel;
  - verify local-backend tests for a full two-player round, guest reconnect, host lost, a rejected intent with its reason, and a guest view that never holds hidden cards
- [ ] 3.4 Check the stored snapshot against the live Supabase project: create a Hand room and confirm, by reading `rooms.state` as the guest, that it contains no host cards or stock order

## 4. Hand UI

- [x] 4.1 Home game picker («تحدي المعرفة» / «هاند سعودي», with Hand marked online, 2 players) and Arabic strings; verify a browser check that creating a Hand room shows its code, and that joining by code opens the Hand table
- [x] 4.2 Card component (rank, suit symbol, red/dark suits, a distinct joker, Maydan styling) and the overlapped hand strip with selection, sort by suit/rank and reordering kept on the device; verify screenshots at 360×640 with 15 cards and a joker, all cards tappable
- [x] 4.3 Table screen:
  - the opponent's name and card count, the scrollable melds panel, the stock count and top discard, the turn indicator with the timer, and the round and totals;
  - the action buttons «سحب», «خذ الأرض», «نزّل», «ركّب», «ارمِ», «تراجع», each disabled when not usable;
  - the opening progress (x of 51) and Arabic rejection messages;
  - verify a two-player Playwright check at 360×640 and 390×844 with 15 cards and 10 melds: no page scroll or horizontal overflow, and buttons disabled on the opponent's turn
- [x] 4.4 Round result and match result screens (round scores, totals, a «هاند» badge, winner or draw, rematch and home); verify a browser check that plays a scripted round to its end and sees the results on both devices
- [x] 4.5 Shared `ReactionBar` and bubbles on the Hand table, during rounds and between rounds; verify a two-player browser check that an emoji, a voice line and an imported pack clip all show on the other device and play
- [x] 4.6 Card sounds and haptics (draw, meld, discard, rejected move, your turn, round end, a distinct «هاند»), following the settings; verify unit tests for the event-to-sound mapping and that nothing plays with sound off

## 5. Docs and release

- [x] 5.1 README section on Saudi Hand: the rules summary, the rule constants, and the trust model (the host device holds the full match); verify the README rules match `HAND_RULES`
- [ ] 5.2 Lint, typecheck, all tests, the build and CI green; merge to `main`, confirm the Pages deploy, ask the owner to publish the new APK release, then verify the APK contents, version and signing certificate
- [ ] 5.3 On-device check by the owner: a full 5-round match between two Android phones (the APK and/or the PWA), including a reconnect mid-round and voice reactions; record the result here

## 6. Table redesign, card motion, computer opponent, picture reactions

- [x] 6.1 Card sounds: draw, place and shuffle recordings in `public/sounds/cards/`, preloaded on the first tap, with the synthesized sounds as fallback; verify the unit test that a dealt round plays the shuffle and a browser check that the recordings play
- [x] 6.2 Picture reactions: Fluent Emoji WebP files in `public/emotes/`, the picture panel (pack, «عبارات ميدان», «وجوه»), silent faces accepted as reactions, pictures precached; verify unit tests that every shown emoji has a picture and that faces are reactions, and a two-player check that a face and a pack clip reach the other device
- [x] 6.3 Computer opponent: `src/hand/bot.ts` and `useBotHand`, the «العب ضد الكمبيوتر» home button, bot reactions and rematch; verify unit tests for planning, taking the discard, not opening below 51, and whole bot-vs-bot matches with no refused move
- [x] 6.4 Green-felt table: avatars with the timer ring, fanned opponent cards, felt with centre piles, a two-row hand, the bottom bar with the sum and one main button, tap-to-draw/discard on the piles; verify browser checks at 360×640 and 390×844 with no page scroll or horizontal overflow
- [x] 6.5 Card motion: FLIP glides, deal animation, reduced motion; verify a browser check that an opponent's discard glides from their hand to the pile without restarting

## 7. Owner feedback on the table

- [x] 7.1 Smoother motion: cards fly as copies in a top layer (no clipping), motion runs only when cards move, and the turn ring is a single CSS animation instead of re-rendering the table; verify frame times stay near 16 ms while the computer plays
- [x] 7.2 Drag a card anywhere in the hand to reorder it (the ◀ ▶ buttons are gone); double-tap a card to discard it; verify browser checks for both
- [x] 7.3 Each player's melds on their own side of the felt, the piles in the middle; verify a screenshot with the computer's melds on its side
- [x] 7.4 A voice-pack reaction shows its picture and label, never its key; verify a browser check against the computer
- [x] 7.5 Home page as a games hub: game tiles for «تحدي المعرفة» and «هاند سعودي», the actions for the chosen game, and a general tagline

## 8. Owner feedback, round 2

- [x] 8.1 Meld hints: cards in the hand that form the best melds glow, each meld in its own colour; verify a browser check that the hinted cards show
- [x] 8.2 Smoother motion: positions are all read before any animation starts; cards outside the meld areas animate in place, and only cards flying into a meld area use a copy; verify no long tasks while dragging and discarding
- [x] 8.3 A distinct joker card: a jester picture (Fluent Emoji, MIT), "JOKER" down the side, a gold and purple frame, and the card it stands for on the table
- [x] 8.4 The reactions button shows a microphone instead of a laughing face; the sort button is labelled «بالرقم» / «بالنوع»

## 9. Owner feedback, round 3

- [x] 9.1 The computer is «أبو ميدان» with a bearded picture (Fluent Emoji, MIT)
- [x] 9.2 Voice reactions play at least 2.5 s apart, on the sender and on the listener
- [x] 9.3 No undo button; taking the ground card only when it can be used this turn (`canUseDiscard`); a refused turn clears its plan
- [x] 9.4 Leaving a match (quiz or Hand) asks for confirmation
- [x] 9.5 Copy, cut, paste, the long-press menu and text selection are blocked across the app
- [x] 9.6 The opening deal plays its sounds
- [x] 9.8 Opening intro: cards fly in and gather into the Maydan mark (tap to skip), a faint drifting background behind the menus, and أبو ميدان greets the player by the time of day
- [x] 9.7 No screen scrolls: compact menus on short screens, a zoom-to-fit fallback; verify at 320×568, 360×640 and 390×844

## Workflow follow-up

- Archive the change after the owner confirms the on-device match.
