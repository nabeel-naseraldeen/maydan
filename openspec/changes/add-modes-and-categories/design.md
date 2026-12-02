# Design

## Decisions

### D1. Match configuration lives in the game state
`config = { perPlayer: 2|3|4, tiers: 3|4, mode: 'classic'|'buzzer' }`, fixed when the room (or local match) is created and kept for rematches. A category is offered only if it has at least 3 verified questions at every level in use, and a match needs `2 × perPlayer` offered categories. A state without `config` (older saved rooms) is treated as `{3, 3, classic}`.

### D2. Golden tile
The host picks one tile at random when it builds the board. It is hidden in the UI until opened. A golden tile's base value is doubled; the double-points lifeline doubles that again for the player whose turn it is. A steal on a golden tile earns the golden value without the lifeline.

### D3. Buzzer mode
Turns still alternate for choosing the tile. When a tile opens, a 30-second `buzz` stage starts in which either player may answer once. A correct answer scores and closes the tile; a wrong answer locks that player out; if both are wrong or time runs out, nobody scores. Remove-two and time-cut are unavailable in buzzer mode; double points works as in classic mode (it only pays the player who chose the tile). Buzzer mode is online-only, since one shared phone cannot be fair.

Fair timing: each answer carries the time it was tapped, on the host's clock. The guest estimates the host clock from ping round trips (offset = host time − midpoint of the round trip). The host collects answers for 400 ms after the first one arrives, then applies them in tap order. Clocks can be faked by a modified client; that is accepted, as in the rest of the game (no anti-cheat among friends).

### D4. Quick reactions
Six fixed emoji (👏 😂 😮 🔥 😢 🤔). A reaction is a channel message, not game state; each device shows it for 2.5 seconds and limits itself to one per second. Online only.

### D5. Flags
A question may carry `flag: "<ISO 3166-1 alpha-2>"`. The question-bank plugin exposes `virtual:flags` with the SVGs from `flag-icons` for the flags used by verified questions, loaded on demand like the map data and precached for offline use. Shown as an `<img>` (data URL), so no flag markup runs as code.

### D6. Reasoning questions
Riddles and maths/logic questions have no external fact to cite. They carry `reasoning: true` instead of a `source`; the content check requires one or the other.

### D7. Board layout
Up to 8 columns and 4 rows. Below 640 px, more than 6 columns wrap into two rows of columns so tiles stay at least 48 px wide.

## Risks / Trade-offs
- [Content volume] -> New categories start with 6 questions per level (4 at 800); categories with fewer than 3 per level in use are hidden.
- [Sensitive topics] -> Islamic knowledge sticks to widely agreed facts; no rulings or sectarian questions.
