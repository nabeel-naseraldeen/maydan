# Proposal

## Why

Maydan players come back for a match with friends, but a quiz runs out of fresh questions. Saudi Hand (هاند سعودي) is one of the most played card games in the region and can be played every day without new content. Adding it as a second game makes Maydan a place friends return to, and most of the online setup is already built.

## What Changes

- Add **Saudi Hand** as a second game, next to the quiz («تحدي المعرفة»). The home screen lets players pick the game before creating a room.
- **2 players online**, using the same room codes, Supabase connection, rejoin and expiry rules as the quiz, **or one player against the computer** on the device (works offline). Local pass-and-play, 3–4 players and teams are out of scope.
- **A green-felt table with real card motion**: an original layout (opponent avatar with fanned card backs, a large felt table, stock and discard in the centre, the hand in two rows, a turn-timer ring), cards that glide between hand, table and piles, and recorded card sounds.
- **Picture reactions**: the 🎙️ panel becomes a bottom sheet of pictures (Fluent Emoji, MIT) for the voice pack, Maydan's voice lines and silent faces, with no chat.
- Rules (summarised; full detail in the spec):
  - two 52-card decks plus 2 jokers (106 cards);
  - 14 cards each, with the starting player getting 15;
  - each turn: draw from the stock or take the discard, then meld, then discard one card;
  - sets and runs, with jokers as wild cards;
  - a first meld of at least 51 points;
  - laying off on any meld once opened;
  - winning the round by emptying the hand, and «هاند» for going out in one turn without having opened before.
- Scoring per round (lowest total wins after a fixed number of rounds):
  - the winner gets −30;
  - the other player gets their leftover cards: aces 11, jokers 15;
  - a player who never opened gets 100;
  - everything is doubled on a «هاند».
- **Hidden hands:** a player's device never receives the opponent's cards or the stock order. This covers both messages and the room snapshot saved in the database.
- **Same voice reactions as the quiz:** the six quick emojis, the 🎙️ panel with Maydan's voice lines, and the player's imported voice pack. All work in a Hand match with the same rate limits and fallback sounds. The reaction bar and panel become shared components used by both games.
- A Hand table screen in Arabic, right-to-left, that fits a phone portrait screen (360×640) without page scrolling: the opponent's card count, melds on the table, the stock and discard pile, the player's own hand with sorting, and clear action buttons.
- Card sounds and haptics (draw, meld, discard, round win), following the existing sound and vibration settings.

## Capabilities

### New Capabilities
- `hand-game`: Saudi Hand rules and match flow: deck, deal, turns, meld validation, the 51-point opening, laying off, round end, «هاند», scoring and match end.

### Modified Capabilities
These capabilities are defined by in-flight changes in `openspec/changes/` (not yet archived to `openspec/specs/`); this change adds requirements to them under the same names:
- `online-rooms`:
  - rooms carry a game type;
  - a Hand room keeps each player's cards hidden from the other device, including in the stored snapshot;
  - the host keeps the full match so it can resume.
- `arabic-ui`:
  - a game picker on the home screen;
  - the Hand table screen and its layout rules.
- `game-feedback`:
  - quick reactions, voice lines and imported voice packs are available in Hand matches;
  - card-game sounds.

## Impact

- **New code:**
  - `src/hand/`: pure rules engine and reducer, with no UI.
  - A Hand host engine and online controller beside `src/session/host.ts` and `online.ts`.
  - `src/ui/screens/hand/`: the table, cards and hand.
- **Refactors:**
  - Reactions move out of the quiz-specific `OnlineController` into a shared reaction channel.
  - `Game.tsx` loses its reaction bar and voice panel in favour of a shared component.
  - The room state type becomes a union, with a `game` field; a missing field means the quiz, so existing rooms keep working.
- **Database:** no schema change is needed (state is `jsonb`). The Hand snapshot stored in `rooms.state` holds only what the guest may see. The host's full state is kept on the host device.
- **Assets:** card faces are drawn with CSS/SVG in the app. There are no image packs and no third-party card art, and the look is Maydan's own.
- **Tests:** rules engine unit tests (melds, opening, scoring, «هاند», stock reshuffle), host/online tests with the local backend, and a two-player browser check at 360×640.
- **Release:** shipped as a new minor version (v0.9.0 or later) for both the PWA and the APK.
