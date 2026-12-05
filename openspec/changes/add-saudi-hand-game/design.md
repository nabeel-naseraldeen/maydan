# Design

## Context

- **Quiz architecture.** The quiz is a pure reducer in `src/game/` driven by a `HostEngine` (`src/session/host.ts`) on the room creator's device. `OnlineController` (`src/session/online.ts`) handles everything else:
  - the Supabase channel and presence;
  - host clock sync (`ping`/`pong`);
  - intents and resends;
  - snapshots (`rooms.state`);
  - quick reactions, voice lines and voice-pack clips.
- **Both seats see the whole state.** The full `GameState` is broadcast to both seats and stored in `rooms.state`. The RLS policy "seated players read room" lets both seats read that row. This is fine for a quiz, but not for hidden cards.
- **Reactions are tied to the quiz.** The reaction bar and the 🎙️ `VoicePanel` live inside `src/ui/screens/Game.tsx`, and the reaction bubble lives in `Scores.tsx`. Both are bound to the quiz `GameView`.
- **Rule sources.** Saudi Hand rules vary by table. The values in the `hand-game` spec come from the common published rules:
  - 106 cards, a 14/15 deal and a 51-point opening;
  - −30 for the winner and −60 on a «هاند»;
  - ace 11 and joker 15 left in hand;
  - 100 for never opening, doubled on a «هاند».
  
  The less settled choices (one joker per meld, taking the discard only to use it, 5 rounds, 60-second turns) are recorded as rule constants. They can be adjusted after the owner confirms them.

## Goals / Non-Goals

**Goals:**
- A rules engine that can be tested on its own and holds every Saudi Hand rule from the spec.
- Hidden information enforced in everything that leaves the match authority's device: messages and the stored snapshot.
- Reactions as one shared component and channel used by both games, with no behaviour change for the quiz.
- No database migration.

**Non-Goals:**
- Protection against a cheating host. The host's device runs the match and sees all cards, so this release trusts friends. Server-side dealing is a later step.
- Local pass-and-play, 3–4 players, teams, and player-chosen rule variants.
- Drag-and-drop between the hand and the table. Tapping is enough for this release, though reordering cards inside the hand is supported.
- A strong computer player. The bot is a fair casual opponent, not an expert.

## Decisions

### 1. A separate pure module `src/hand/`
- **What it holds:**
  - `cards.ts`: 106 cards with unique ids 0–105, values, and a shuffle that takes an RNG.
  - `melds.ts`: validation, joker assignment, lay-off and swap.
  - `rules.ts`: the constants.
  - `reducer.ts`: `HandState` plus actions.
  - `score.ts`.
  - `view.ts`: the per-seat view.
- **Why:** it mirrors `src/game/`, so rules are unit-tested without UI or network.
- **Alternative rejected:** extending the quiz `GameState`. The games share nothing in their state, and mixing them would make every quiz screen handle card fields.

### 2. Cards are referenced by id, melds store what each joker stands for
- **Why ids:** with two decks there are duplicate cards (two 7♥), so intents use card ids and stay unambiguous.
- **Meld shape:** a meld is `{ id, owner, kind: 'set' | 'run', cards: { id, as?: {rank, suit} }[] }` in table order.
- **Joker assignment:** when a meld is laid, the engine works out what the joker stands for:
  - in a run, the gap or end it fills;
  - in a set, the missing suit, chosen as the first missing one.
- **Why store it:** swaps and lay-offs check against the stored value instead of re-deriving it.
- **Run joker at an end:** if the joker can sit at either end of a run (for example, joker 5♠ 6♠), it is placed on the high side unless that would be past an ace. The player can pick the side when laying.

### 3. The turn is composed locally and confirmed in one intent
- **Two intents per turn:**
  - `draw { from: 'stock' | 'discard' }` is sent at once, because the host must reveal the card.
  - Everything else (new melds, lay-offs, joker swaps and the discard) is staged on the player's device and sent as one intent: `endTurn { melds, layoffs, swaps, discard | null }`.
- **Why one confirming intent:** the host can check the whole turn in one go. That covers the 51-point opening across several melds, "the taken discard must be used", "a swapped joker must be used", and «هاند» (all cards in one turn, never opened). «تراجع» simply clears the local stage.
- **Undoing a take:** an `undoTake` intent returns a taken discard and draws from the stock instead, as the spec requires.
- **Alternative rejected:** one intent per meld. It needs server-side partial-turn state, rollback when an opening comes up short, and more messages.

### 4. Per-seat views; the full state stays on the host device
- **Two shapes:**
  - `HandState` is the full state: stock order, both hands, discard pile, table, scores and turn.
  - `HandView` is the per-seat view, produced by `viewFor(state, seat)`. It holds the player's own hand, the opponent's card count, the stock count, the top discard, the table, scores, turn, deadline, last-event info and the match result.
- **What the host sends:**
  - It broadcasts only `viewFor(state, guestSeat)` on the channel, as a new `{ t: 'handView', view, version, sentAt }` message.
  - It saves the same guest view (plus `game: 'hand'`) to `rooms.state`.
- **Where the full state lives:** it is written to the host's `localStorage` under the room code at every version, so the host can resume.
- **On rejoin:**
  - The host loads its local full state.
  - If it is missing (new device, cleared data), the host broadcasts a `handLost` notice, and both players see "the match cannot continue" with a new-match button.
  - The guest resumes from the snapshot or the next view.
- **Why this works:** the guest can read the room row and every channel message, and neither contains the host's cards or the stock. The host already knows everything (see Non-Goals).
- **Alternative rejected:** encrypting the full state into `rooms.state` with a host-only key. It is more complex for the same protection, since the host must exist anyway.
- **Alternative for later:** a Supabase Edge Function as the dealer, which would also stop host cheating.

### 5. A Hand controller beside the quiz one, with shared pieces pulled out
- **Shared pieces extracted from `OnlineController`:**
  - `ReactionChannel` holds what is now `react`, `isReaction`, the rate limits, pack metadata cleaning and listeners.
  - `HostClock` holds the `ping`/`pong` offset.
  
  Both controllers use them.
- **The Hand controller:** a new `HandOnlineController` (`src/session/handOnline.ts`) and `HandHostEngine` (timers, auto-play on timeout, round transitions and rematch).
- **Why:** the quiz controller stays as it is, so there is less risk of breaking the shipped game.
- **Alternative rejected:** making `OnlineController` generic over the game. It is a larger refactor of stable code.
- **New `NetMessage` variants:**
  - `handView` (host → guest);
  - `handIntent { id, intent }` (guest → host, resent like quiz intents);
  - `handReject { id, reason }` (host → guest, with an Arabic reason code);
  - `handLost`.
  
  `react` is unchanged.

### 6. Room game type without a migration
- **How the type is stored:** the room state is `jsonb`. Hand rooms store `{ game: 'hand', ... }`, and quiz states have no `game` field, which means quiz.
- **Who reads it:** `joinRoom` already returns the state, and the app routes to the right screen from `game`.
- **Starting a Hand room:** `create_room` is called with a lobby state `{ game: 'hand', phase: 'lobby' }`.

### 7. Shared reactions UI
- **Components:**
  - `ReactionBar` takes `send` and `shown` and renders the six emojis, the 🎙️ toggle, the `VoicePanel`, and plays the newest reaction.
  - `ReactionBubble` moves from `Scores.tsx` into its own file.
- **Where they are used:** `Game.tsx` and the Hand table both render them, so voice lines and packs behave the same in both games with no duplicated code.

### 8. Card visuals drawn in the app
- **How cards are drawn:** CSS cards with the rank and Unicode suit symbol (♠♥♦♣), and an SVG star for the joker, in Maydan's colours. No card images or third-party art.
- **The hand:** a single row that overlaps so 15 cards fit in 360px (card ≈ 46px wide with ≈ 22px showing), scrolling sideways inside its own strip if needed. Selected cards are raised 12px.
- **Table melds:** a wrapping grid in a scrollable panel, each meld showing its cards slightly overlapped and tagged with its owner's colour.

### 9. Timers and randomness on the host
- **Turn deadline:** set by the host clock (`hostNow`, as in the quiz). On timeout the host applies the auto-play from the spec.
- **Shuffling:** uses `crypto.getRandomValues` in production and the existing seeded RNG in tests.

### 10. Rule constants in one place
`HAND_RULES = { rounds: 5, openPoints: 51, win: -30, handWin: -60, neverOpened: 100, jokerLeft: 15, aceLeft: 11, maxJokersPerMeld: 1, turnMs: 60000 }`. The engine and the spec tests read from it, so a confirmed variant changes one object plus the matching spec lines.

### 11. Computer opponent on the device
- `src/hand/bot.ts` is pure and tested: it finds the best disjoint melds (sets and runs, one joker each) by a bounded search, takes the discard only when it can use it this turn (and open with it if not yet opened), opens only with 51 or more, lays off greedily once opened, and discards the card least likely to make a meld (never a joker).
- `useBotHand` runs the same `HandHostEngine` locally with seat 1 as the bot. The bot "thinks" for about a second per step so its moves can be followed. It never needs the network, so the match works offline. If the rules ever refuse its plan, it falls back to a plain discard so a match cannot stall.
- Self-play tests run whole matches bot against bot with no refused move.

### 12. Card motion and table layout
- Every card on screen carries `data-card`. After each render a FLIP hook glides cards that moved (hand → table, hand → discard, table → hand) and flies new cards in from where they came from: the stock or discard for the player's draws, the opponent's fanned hand for their discards and melds. A new round deals card by card. It uses the Web Animations API, about 380 ms with a slight tilt, and is skipped with reduced motion.
- Cards still moving are not re-measured, so the turn clock's re-renders cannot restart an animation.
- One main button follows the turn («سحب», then «نزّل» with 3+ cards selected, «ارمِ» with one, «أنهِ الجولة» with none left). The stock and discard piles can also be tapped, and tapping a meld with cards selected lays them off.
- Card sounds are short recordings made for Maydan (ElevenLabs sound effects), with the synthesized sounds kept as a fallback until they load.

### 13. Picture reactions
- Pictures are Microsoft Fluent Emoji (MIT), rendered to small WebP files in `public/emotes/` and precached for offline use. A missing picture falls back to the text emoji.
- The panel has tabs for the imported pack, Maydan's voice lines and silent faces; the Hand table shows a single round button instead of the emoji row. New silent faces are accepted as reactions; older app versions simply ignore them.

## Risks / Trade-offs

- **[A host can see the guest's cards]** → Documented as a non-goal for friends' matches. Server-side dealing (an Edge Function holding the full state) is the planned follow-up and fits the per-seat view design unchanged.
- **[The host loses the match by clearing data or switching phones]** → Both players are told and offered a new match. The full state is saved at every version, so an ordinary app restart resumes.
- **[Older app versions join a Hand room]** → An older quiz-only build would misread the state. Mitigations:
  - the room code join screen of new builds checks `game`;
  - the app's update check prompts old APKs;
  - the old client fails at the join step, not mid-match.
  
  The release notes will tell players to update first.
- **[Rule variants differ between tables]** → All disputed values are in `HAND_RULES` and listed for the owner to confirm before release.
- **[Fitting 15 cards plus the table on 360×640]** → Overlapped hand, a scrollable melds panel, and Playwright checks at 360×640 and 390×844 with the worst case (15 cards, 10+ melds).
- **[Joker and ace edge cases in run validation]** → Exhaustive unit tests: an ace at either end, a joker in a gap or at an end, the joker side choice, swaps, and lay-offs extending past a joker.

## Migration Plan

- No database or schema change is needed.
- Ship as a minor release (v0.9.0 or later): the PWA deploys from `main`, and the APK comes from the release tag.
- The quiz keeps working unchanged. Existing rooms have no `game` field and stay quiz rooms.
- **Rollback:** revert the release. Hand rooms already created would simply fail to open in the older build, and they expire within the normal room lifetime.

## Open Questions

- **Exact table wording:** the final Arabic wording of action buttons and rejection reasons can be refined during implementation and on-device testing without changing behaviour.
