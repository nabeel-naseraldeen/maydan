# Proposal

## Why

Saudi Hand showed that a daily card game keeps friends coming back to Maydan. The owner wants a second card game that everyone already knows how to play: the classic match-the-colour shedding game. It plays fast, suits two players and reuses almost all of the Hand work: rooms, the bot, the table, card motion, sounds and reactions.

## What Changes

- Add **«U»** as a third game, next to «تحدي المعرفة» and «هاند سعودي». The home screen gets a third game tile.
- **Name and look are Maydan's own.** The game is called «U», never "UNO" or «أونو» (Mattel's trademark), and uses no UNO artwork. The rules of a game are not protected, so the rules follow the well-known shedding game.
- **Rules** (summarised; full detail in the spec):
  - 108 cards in four colours: one 0, two of each 1–9, two each of skip, reverse and +2 per colour, plus four wild cards and four wild +4 cards;
  - 7 cards each; the top of the stock starts the discard pile;
  - play a card that matches the colour, the number or the symbol of the top card, or a wild card; otherwise draw one card, and play it at once if it fits;
  - skip and reverse give the same player another turn (two players); +2 makes the opponent draw two and lose their turn;
  - wild cards choose the colour; wild +4 also makes the opponent draw four and lose their turn, and may only be played when the player has no card of the current colour;
  - a player going down to one card must call «واحدة!»; if the opponent catches them first, they draw two;
  - the first to empty their hand wins the round and scores the cards left in the opponent's hand (numbers at face value, action cards 20, wild cards 50); the first to 500 points wins the match.
- **Exactly like Hand in everything else:**
  - 2 players online, with the same room codes, Supabase connection, rejoin and expiry rules;
  - one player against أبو ميدان on the device, offline;
  - the same green table: opponent avatar with fanned card backs, stock and discard in the centre, the hand at the bottom with drag-to-reorder, the turn ring, card motion and recorded card sounds;
  - the same picture reactions and voice packs, and the confirmation before leaving;
  - hidden hands: a device never receives the opponent's cards or the stock order.
- **Original cards drawn in code:** Maydan's colours (teal, gold, coral and violet), the number in a ring, drawn icons for skip, reverse and +2, wild cards built from the Maydan logo's coloured squares, and a navy back with a gold «U».
- **Shared card-room code:** the Hand host engine and online controller become one generic card-room layer that both Hand and U use. Hand behaviour and its network messages stay unchanged.

## Capabilities

### New Capabilities
- `u-game`: U rules and match flow: deck, deal, the starting card, matching, action and wild cards, drawing, the «واحدة!» call and catch, round end, scoring and match end.

### Modified Capabilities
These capabilities are defined by in-flight changes in `openspec/changes/` (not yet archived to `openspec/specs/`); this change adds requirements to them under the same names:
- `online-rooms`: U rooms (game type, hidden cards, resume and move checking, as for Hand).
- `arabic-ui`: the third game tile on the home screen and the U table screen.
- `game-feedback`: reactions, voice packs and card sounds in U, and a sound for the «واحدة!» call.

## Impact

- **New code:**
  - `src/u/`: pure rules engine (cards, reducer, scoring, per-seat view, bot), with no UI.
  - `src/ui/screens/u/`: the U card faces and table screen.
- **Refactor:** `src/session/handHost.ts` and `handOnline.ts` become a generic card-room host and controller, with Hand and U as two game definitions. Hand keeps its message names, so v0.9.0 players can still play Hand with newer players.
- **App:** `GameKind` gains `'u'`; rooms store `{ game: 'u', ... }`; the home screen, strings, sounds and routing add U.
- **Database:** no schema change (room state is `jsonb`).
- **Assets:** no card images. One short recorded «واحدة!» call (ElevenLabs), with a synthesized fallback.
- **Tests:** rules engine unit tests, bot self-play, card-room tests for both games with the local backend, and browser checks at 320×568, 360×640 and 390×844 with no scrolling.
- **Release:** a new minor version for both the PWA and the APK.
