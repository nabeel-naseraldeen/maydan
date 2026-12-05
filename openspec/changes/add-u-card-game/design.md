# Design

## Context

- **Hand is the template.** Saudi Hand (`openspec/changes/add-saudi-hand-game/`) already has everything U needs around the rules:
  - a pure engine in `src/hand/`;
  - `HandHostEngine` (`src/session/handHost.ts`): timers, timeouts, round transitions and rematch on the match authority's device;
  - `HandOnlineController` (`src/session/handOnline.ts`): the Supabase channel, host clock, intents with resends, per-seat views, the stored guest snapshot, the host's full state in `localStorage`, rejoin and `handLost`;
  - `useBotHand`: the same host engine run locally with the bot in seat 1;
  - `HandTable`: the green table, FLIP card motion (`motion.ts`), the turn ring (`Avatar.tsx`), drag reorder, reactions, the leave confirmation and the no-scroll layout.
- **Both Hand classes are written for Hand types only.** Nothing in their logic is specific to Hand apart from the engine calls, the message names and the storage key.
- **Routing.** The room state is `jsonb`; `isHandRoom` checks `game === 'hand'`, and anything else is treated as a quiz state. A v0.9.0 build that joins a U room would therefore try to render it as a quiz.
- **Rules.** The rules follow the widely published rules of the classic colour-matching shedding game. See `specs/u-game/spec.md`.

## Goals / Non-Goals

**Goals:**
- One generic card-room layer for Hand and U, so fixes to rooms, rejoin and timers apply to both games.
- No behaviour change for Hand, including its network messages, so v0.9.0 and newer players can still play Hand together.
- A U engine and bot that can be tested on their own, with a self-play test that never stalls.
- A U table that looks and feels like the Hand table, built from shared pieces rather than a copy.

**Non-Goals:**
- 3–4 players, teams, house rules (stacking +2, jump-in, seven-zero) and the wild +4 challenge.
- Protection against a cheating host (same trust model as Hand).
- Any use of the UNO name, logo or card art.

## Decisions

### 1. A pure module `src/u/`
- **What it holds:**
  - `cards.ts`: 108 cards with ids 0–107 (`colour * 25 + index` for the coloured cards: index 0 is the 0, 1–18 are the two of each 1–9, then two each of skip, reverse, +2; ids 100–103 wild, 104–107 wild +4), with values for scoring.
  - `rules.ts`: `U_RULES = { handSize: 7, target: 500, turnMs: 30000, resultMs: 6000, catchPenalty: 2 }`.
  - `state.ts`, `reducer.ts`: `UState` and `applyIntent` / `timeoutTurn` / `dealRound`, returning `{ ok, state } | { ok: false, reason }` like Hand.
  - `view.ts`: `viewFor(state, seat)`.
  - `bot.ts`: the computer player.
- **Why:** it mirrors `src/hand/`, so the rules are unit-tested without UI or network, and the generic card room can treat both games alike.

### 2. Intents and turn state
- **Intents:** `play { card, colour? }`, `draw`, `pass` (keep the card just drawn), `call` («واحدة!») and `catch` («أمسكتك!»).
- **Turn state:** `turn`, `drawn: CardId | null` (the card drawn this turn, the only card `play` may use after a draw), `colour` (the colour to match), `called: [boolean, boolean]`, and `catchable: Seat | null` (the player left with one card who did not call).
- **«واحدة!» timing:** `call` is accepted from the player whose turn it is while they hold two cards; it sets `called[seat]`. Playing down to one card without it sets `catchable`. `catch` from the opponent applies the penalty; any move by the opponent other than `catch` clears `catchable`. `called` resets when the hand grows above one card.
- **Wild +4:** the engine refuses it while the player holds a card of the colour to match. This replaces the bluff-and-challenge rule: the match authority checks every move anyway, so a challenge would only add a dialog. The rule constant can be revisited later.
- **Alternative rejected:** one combined intent per turn like Hand's `endTurn`. U turns are a single card, so separate intents are simpler and match the motion and sounds one card at a time.

### 3. A generic card room
- **`CardGame<S, V, I, R>` definition:** `tag` ('hand' | 'u'), message names, `newLobby`, `start`, `apply`, `timeout`, `nextRound`, `restart`, `viewFor`, and accessors for phase and deadline.
- **`TableHostEngine`** and **`TableOnlineController`** take a definition. They contain today's `HandHostEngine` and `HandOnlineController` logic unchanged.
- **Hand keeps its wire format:** its definition uses the existing `handView`, `handIntent`, `handReject`, `handLost` and `handHello` messages and the `maydan.hand.` storage key. U uses `uView`, `uIntent`, `uReject`, `uLost`, `uHello` and `maydan.u.`.
- **`useBotHand` becomes `useBotTable(game, bot)`**, used by both games.
- **Why:** both classes are already game-neutral except for these names, and the existing Hand tests then cover the generic layer.
- **Alternative rejected:** copying the Hand classes for U. It doubles the most delicate code (resends, rejoin, clock sync), and fixes would have to be made twice.

### 4. Routing unknown games safely
- `RoomState` gains the U snapshot, and an `isURoom` check sits next to `isHandRoom`.
- Any room state with a `game` field the app does not know shows "this room needs a newer version of Maydan" instead of the quiz. This protects later games too.
- **v0.9.0 clients** do not have this guard. The release notes and the in-app update banner ask players to update before playing U; joining a U room from v0.9.0 is a known limitation (see Risks).

### 5. Shared table pieces
- The parts of `HandTable` that do not depend on Hand move into `src/ui/screens/table/`:
  - the top bar (leave with confirmation, scores, room code);
  - the opponent seat (avatar with clock, name, reaction bubble, fanned backs);
  - the bottom bar (my avatar with seconds, the 🎙️ button, tools, primary button);
  - the hand strip with drag reorder;
  - `useCardMotion`.
- `HandTable` and the new `UTable` compose these. Hand's look does not change.
- **Why:** "exactly like Hand" then holds by construction, and the no-scroll layout work is reused.

### 6. U card faces in CSS
- `UCard` follows the approved mockup: a full-colour card, a thin inner frame, the number or icon in a ring, corner marks, a soft light-to-dark sheen.
- Icons for skip, reverse and +2 are small inline SVGs drawn for Maydan. Wild cards show the Maydan grid in a gold ring; wild +4 adds «+٤». The back is navy with a gold «U».
- Colours are the app's tokens (`--p0` teal, `--gold`, `--p1` coral, plus a new violet `#8b6cf0`). For colour-blind players each colour also has a corner glyph (●, ▲, ■, ◆).
- 6 and 9 get an underline.

### 7. The U table
- The felt shows the stock and the discard pile side by side. The discard pile has a ring in the colour to match, plus a label such as «اللون: ذهبي».
- **The hand:** one row up to 10 cards, then two or three overlapping rows; cards the player can play are raised slightly and others dimmed, using the same rules check as the engine.
- **Actions:**
  - tap a playable card to play it; a wild opens a four-colour sheet;
  - tap the stock to draw; if the drawn card fits, the bar shows «العبها» / «احتفظ»;
  - «واحدة!» and «أمسكتك!» appear in the bottom bar as large buttons when they apply.
- **Motion:** a played card flies from the hand to the discard pile, a drawn card from the stock to the hand, and the opponent's cards from their fan. Dealing is card by card with sound, as in Hand.

### 8. The computer player
- **Order of preference:**
  - play a card that wins the round;
  - play a +2, skip or wild +4 when the opponent has three cards or fewer;
  - otherwise keep wild cards and play the card whose colour it holds most, with numbers before actions;
  - after drawing, play the drawn card if it fits.
- **Wild colour:** the colour it holds most.
- **«واحدة!»:** calls it 90% of the time. When the player forgets, it catches them after 0.8–2 s with a 70% chance.
- Self-play tests run whole matches bot against bot to 500 with no refused move.

### 9. Sounds
- Reuses the card sounds: shuffle and per-card sounds when dealing, `draw`, and `place` when playing.
- A heavier hit sound when a +2 or wild +4 lands on the player.
- One short «واحدة!» voice clip recorded for Maydan with ElevenLabs and stored in `public/sounds/u/`, with a synthesized two-note fallback. Reactions and voice packs are the shared ones.

## Risks / Trade-offs

- **[A v0.9.0 player joins a U room]** → They would see a broken quiz screen. Mitigations: the update banner, the release notes, and the new unknown-game guard so this cannot happen again with later games.
- **[The refactor breaks Hand]** → The Hand definition keeps its message names and storage key. All existing Hand host and online tests run against the generic layer, and a v0.9.0-to-new Hand match is checked in the browser before release.
- **[Large hands on small phones]** → With +2 and +4, hands can pass 20 cards. Overlapping rows up to three, smaller cards past 20, and a Playwright check with 25 cards at 320×568.
- **[Trademark]** → The name «U», the colours, the card style and the strings never mention UNO. The README describes it as "a colour-matching card game".
- **[No wild +4 challenge]** → A known simplification, recorded as a rule decision.

## Migration Plan

- No database change.
- Ship as a minor release (PWA from `main`, APK from the release tag). Hand and the quiz keep working unchanged.
- **Rollback:** revert the release. U rooms already created fail to open on the older build and expire within the normal room lifetime.

## Open Questions

- The final Arabic labels for the four colours and the refusal reasons can be refined during implementation without changing behaviour.
