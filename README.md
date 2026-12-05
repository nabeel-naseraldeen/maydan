<div dir="rtl" lang="ar">

# ميدان

لعبة أسئلة عربية لشخصين. تتحدى صديقك على لوحة من الفئات، كلٌّ من جهازه، على أندرويد أو آيفون أو الكمبيوتر.

- **العب من المتصفح (آيفون والكمبيوتر):** https://nabeel-naseraldeen.github.io/maydan/
- **أندرويد:** نزّل أحدث ملف APK من [صفحة الإصدارات](https://github.com/nabeel-naseraldeen/maydan/releases/latest).

## طريقة اللعب

1. ينشئ أحد اللاعبين غرفة ويرسل رمزها المكوّن من أربعة أحرف إلى صديقه، فيدخله الصديق في «الانضمام إلى غرفة».
2. يختار كل لاعب ثلاث فئات بالتناوب من تسع فئات (منها الخرائط والحيوانات والاختراعات)، فتتكوّن لوحة من ست فئات، في كل فئة أسئلة بقيمة ٢٠٠ و٤٠٠ و٦٠٠ نقطة. في أسئلة الخرائط تظهر دولة مظلَّلة وعليك معرفتها.
3. في دورك اختر سؤالاً من اللوحة، ولديك ٣٠ ثانية لاختيار الإجابة الصحيحة من أربع إجابات.
4. إذا أخطأت أو انتهى الوقت، يحصل خصمك على فرصة **سرقة** لمدة ١٥ ثانية بعد حذف إجابتك الخاطئة، ويكسب النقاط نفسها إن أصاب.
5. ينتقل الدور بعد كل سؤال، ولا تُخصم نقاط على الخطأ أبداً.
6. لكل لاعب ثلاث وسائل مساعدة، تُستخدم كل منها مرة واحدة في المباراة:
   - **حذف إجابتين:** يحذف إجابتين خاطئتين من سؤالك.
   - **نقاط مضاعفة:** تفعّلها قبل اختيار السؤال، فتتضاعف نقاطه إن أجبت صحيحاً.
   - **تقليص الوقت:** يصبح وقت خصمك في سؤاله القادم ١٥ ثانية فقط.
7. تنتهي المباراة عند فتح كل الأسئلة، ويفوز صاحب النقاط الأعلى.

يمكن أيضاً اللعب على جهاز واحد بتمرير الهاتف بين لاعبَين.

## التطوير (في السحابة فقط)

لا يُبنى أي شيء على جهاز شخصي: التطوير في بيئة سحابية (Claude Code على الويب أو GitHub Codespaces)، والبناء والنشر في GitHub Actions. التفاصيل بالإنجليزية أدناه.

</div>

---

# Maydan (ميدان)

A two-player Arabic trivia game. Challenge a friend on a category board, each on your own device: Android (APK), or iPhone and desktop as an installable web app (PWA).

- **Play in the browser (iPhone, desktop):** https://nabeel-naseraldeen.github.io/maydan/
- **Android:** download the latest APK from [Releases](https://github.com/nabeel-naseraldeen/maydan/releases/latest).

## How to play

1. One player creates a room and sends the 4-character code to a friend, who enters it under "join a room".
2. Players take turns picking three categories each from nine (including maps, animals and inventions); the board has six categories with 200, 400 and 600 point questions. Map questions show a highlighted country to name.
3. On your turn pick a tile; you have 30 seconds to choose the right answer out of four.
4. A wrong answer or timeout gives your opponent a 15-second **steal** with your wrong pick removed, for the same points.
5. The turn passes after every tile. Wrong answers never cost points.
6. Each player has three one-use lifelines: remove two wrong options, double points (declared before opening a tile), and halve the opponent's time on their next tile.
7. The match ends when every tile is open; the higher score wins.

There is also a single-device "pass the phone" mode.

### Saudi Hand (هاند سعودي)

Pick «هاند سعودي» on the home screen, then create a room and share the code (2 players online), or tap «العب ضد الكمبيوتر» to play the computer on your device (works offline).

- **Cards:** two decks plus 2 jokers (106 cards). Each player gets 14 cards; the starting player gets 15 and only discards on the first turn. The starting player alternates each round.
- **Turns:** draw from the stock («سحب») or take the top discard («خذ الأرض»), lay down sets and runs, then discard one card («ارمِ»).
  - A taken discard must be used in the same turn.
  - Before opening, you may take it only to open with it.
- **Melds:**
  - A set is 3–4 cards of one rank, all different suits.
  - A run is 3 or more cards of one suit in a row, ace low or high, never wrapping.
  - A meld may hold one joker and needs at least two natural cards.
  - After opening you may swap a joker on the table for the card it stands for, and must use that joker in the same turn.
- **Opening:** your first melds must total at least 51 points (ace 11, or 1 in A‑2‑3; J, Q and K 10; jokers count as the card they stand for). Only then can you lay off on any meld.
- **Winning a round:** empty your hand. Going out in one turn without having opened before is a «هاند».
- **Scoring:**
  - The winner gets −30, or −60 on a «هاند».
  - The other player gets the cards left in their hand (ace 11, joker 15), or 100 if they never opened.
  - Everything is doubled on a «هاند».
- **Match:** 5 rounds; the lower total wins. Each turn has 60 seconds, after which a card is drawn and discarded automatically.

All of these values live in `src/hand/rules.ts` (`HAND_RULES`).

**Trust model:** the room creator's device runs the match. The other player's device only ever receives its own cards, the table and card counts, and the snapshot stored in Supabase is that same limited view. The full match, including the creator's hand and the stock order, is kept only on the creator's device (local storage) so it can resume. A creator who reinstalls the app or switches phones loses the match, and both players are offered a new one. The creator's own device can see everything, so this suits matches between friends.

**Leaving mid-match:** if the other player is gone for more than 8 seconds, «أبو ميدان» plays their seat on the creator's device until they rejoin. If the creator leaves, the match pauses until they come back, because no other device holds their cards.

### U

Pick «U» on the home screen, then create a room (2 players online) or play «أبو ميدان», the computer, on your device (works offline). U is a colour-matching card game with original cards drawn in code in Maydan's colours.

- **Cards:** 108 cards in four colours (teal, gold, coral, violet; each also has a glyph ● ▲ ■ ◆ for colour-blind players). Each colour has one 0, two of each 1–9, and two each of skip, reverse and +2. There are also four wild cards and four wild +4 cards. Each player gets 7 cards.
- **Turns:** play a card that matches the top card's colour, number or symbol, or a wild card and choose the next colour. Otherwise draw one card; if it fits you may play it («العبها») or keep it («احتفظ»).
- **Action cards (two players):** skip, reverse and +2 all give you another turn; +2 also makes the other player draw two. Wild +4 makes them draw four and may only be played when you hold no card of the colour to match.
- **«واحدة!»:** call it when you are about to play your second-to-last card. If you play down to one card without calling, the other player can tap «أمسكتك!» before their next move and you draw two.
- **Scoring:** the player who empties their hand scores the cards left in the other hand (numbers at face value, action cards 20, wild cards 50). Before the match you choose its length: 1, 3, 5 or 7 rounds (the highest total after the last round wins), or the first to 500 points. Each turn has 30 seconds, after which a card is drawn and the turn passes.

All of these values live in `src/u/rules.ts` (`U_RULES`). U rooms use the same trust model as Saudi Hand.

### إنسان، حيوان، نبات، جماد

Pick «إنسان حيوان» on the home screen, choose the number of letters (3, 5 or 7) and the categories (إنسان، حيوان، نبات، جماد، بلاد, plus optional أكلة; at least three), then create a room (2 players online) or play «أبو ميدان» on your device (works offline). This is the traditional Arab version of the categories game; there is no official rulebook, so these are Maydan's house rules.

- **A letter:** both players see the same random letter (any of the 28 letters; letters flash by before it lands, and the phone that deals goes through the whole alphabet before any letter comes again, across matches) and write one word per category at the same time, within 90 seconds. Neither sees the other's words while writing, only how many boxes are filled.
- **«ستوب!»:** once every box holds a word on the letter, a player can call «ستوب!». The other player then has 5 seconds to finish.
- **The app checks the answers** against its own word list, with spelling forgiveness (أ/إ/ا, ة/ه, ى/ي, with or without «ال», and one-letter slips). A word on the wrong letter scores nothing. Then each player reviews all of the other's answers within 40 seconds and marks each ✓ or ✗; the app's own check stays beside each answer for verification. The players' marks decide (👤 in the result shows where a player overruled the app); unmarked answers follow the app's check, and unknown words nobody marked are accepted. The computer only decides on new words, accepting most of them.
- **Scoring:** 10 points for a word only you wrote, 5 when both wrote the same word, 0 for an empty, wrong-letter or rejected answer, and 5 extra to whoever called «ستوب!» if all their answers scored.
- **The list learns:** a new word the other player accepts gets a vote from the room creator's device. Once hosts of three different matches accepted it, it counts for everyone (Supabase `word_votes`, read with `learned_words()`). No AI is used.

The values live in `src/words/rules.ts` (`WORDS_RULES`) and the built-in list in `src/words/lists.ts`. Rooms use the same trust model as Saudi Hand: the room creator's device judges, and the other player's words stay hidden until writing ends.

### Friends (الأصدقاء)

Open «الأصدقاء» at the bottom of the home screen. Your six-character code is shown there; share it, or type a friend's code to add them (friendship is mutual). You can also add the player you just played online with «أضف كصديق» on the result screen. The list shows who has the app open now (green dot) and your record against each friend. While waiting in a room you created, tap «ادعُ» next to a friend: they see the invite on their home screen and join with one tap. Accounts are anonymous, so the code and friends belong to the phone and are lost if the app's data is deleted. Data lives in Supabase (`profiles`, `friends`, `invites`, `match_results`), reached only through functions.

## Development (cloud only)

Nothing is built on a personal computer. Work in a cloud environment (Claude Code on the web, or GitHub Codespaces using [`.devcontainer`](.devcontainer/devcontainer.json)); GitHub Actions builds, tests and publishes.

```bash
npm ci
```

```bash
npm run dev
```

| Command                 | What it does                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`           | Dev server at `/maydan/` (set `MAYDAN_DRAFTS=1` to include draft questions locally) |
| `npm test`              | Unit tests (rules engine, question selection, rooms, digits)                        |
| `npm run lint`          | ESLint and Prettier check                                                           |
| `npm run typecheck`     | TypeScript                                                                          |
| `npm run check:content` | Validates the question bank                                                         |
| `npm run build`         | Production PWA build in `dist/`                                                     |

For local two-window testing without Supabase, open the dev server twice with `?backend=local&user=a` and `?backend=local&user=b`.

### Project layout

- `src/game/` – pure, framework-free rules engine (`(state, action) -> state`).
- `src/hand/` – Saudi Hand rules: cards, melds, the turn checks, scoring, per-seat views and the computer player (`bot.ts`).
- `src/u/` – U rules: cards, the turn checks, «واحدة!», scoring, per-seat views and the computer player.
- `src/words/` – إنسان حيوان rules: the word list and spelling checks, the round, scoring, per-seat views and the computer player.
- `src/content/` – question bank loading, validation and board filling.
- `src/session/` – the host engine (timers, board building), local/online sessions, and the card room shared by Saudi Hand, U and إنسان حيوان (`cardRoom.ts`).
- `src/net/` – room codes and the Supabase realtime backend.
- `src/ui/` – Preact screens, Arabic strings, RTL styles.
- `content/` – categories and questions (JSON). `supabase/` – database migrations and their tests.
- `android/` – Capacitor Android project (built only in GitHub Actions).

### Questions

Questions live in `content/questions/<category>.json`. A map question adds `"map": "<ISO 3166-1 numeric code>"` (for example `"818"` for Egypt); the map is drawn from the bundled Natural Earth data in [`world-atlas`](https://github.com/topojson/world-atlas), and the content check rejects codes it does not contain. Every question needs a source URL and starts as `"verified": false`; it is set to `true` after an AI fact-check (web search for uncertain facts, and the `Check question sources` workflow confirming each source page exists). Only `"verified": true` questions ship in builds, and a category appears only when it has at least 3 verified questions per point value. To review: open the `source`, confirm the correct option is the one at `answer`, that the fact does not change over time, and that the difficulty fits the points, then set `verified` to `true`. Option order is shuffled in the game, so the position of the correct answer in the file does not matter.

### One-time setup by the repository owner

1. **Supabase:** create a free project, enable _Anonymous sign-ins_ (Authentication → Sign In / Providers), run [`supabase/migrations/`](supabase/migrations/) in the SQL editor, and optionally [`supabase/tests/rooms_test.sql`](supabase/tests/rooms_test.sql) to check access rules. Under Realtime settings, turn off "Allow public access" so only private channels are used.
2. **Repository secrets** (Settings → Secrets and variables → Actions): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. **GitHub Pages:** Settings → Pages → Source: _GitHub Actions_. Every push to `main` deploys the PWA.
4. **Android signing:** in the cloud environment run
   ```bash
   keytool -genkeypair -v -keystore maydan-release.keystore -alias maydan -keyalg RSA -keysize 4096 -validity 10000
   ```
   then add secrets `ANDROID_KEYSTORE_B64` (output of `base64 -w0 maydan-release.keystore`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Keep a backup of the keystore in a password manager and never commit it: losing it means players must uninstall to update.
5. **Release:** push a tag such as `v1.0.0`; the release workflow attaches `maydan-1.0.0.apk` to a GitHub Release.

A free Supabase project pauses after a week without activity. The daily cleanup workflow keeps it active; if it does pause, open the project in the Supabase dashboard and choose _Restore_.

### Licences

Fonts: [Tajawal](public/licenses/Tajawal-OFL.txt) and [Cairo](public/licenses/Cairo-OFL.txt), SIL Open Font License 1.1, self-hosted so the game works offline.

Reaction sounds, voice lines, card sounds and the «واحدة!» call in U (`public/sounds/`) were generated with ElevenLabs. The voices are original designed characters, not imitations of real people.

Reaction pictures (`public/emotes/`) and the joker's jester (`public/cards/joker.webp`) and the computer's picture (`public/avatars/`): [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, MIT License.

### Voice packs

Players can add their own voice clips without them ever shipping with the app: Settings → «حزمة الأصوات» → «استيراد حزمة», then pick a `.zip` holding a `manifest.json` and audio files. The pack is stored on that device only (IndexedDB) and shows as its own tab in the 🎙️ panel. In a match, the clip's emoji and label are sent; the other player hears the clip only if they imported the same pack, and a stand-in sound otherwise.

```json
{
  "id": "my-voices",
  "name": "حزمتي",
  "version": 1,
  "clips": [{ "id": "hi", "emoji": "👋", "label": "أهلين", "file": "clips/hi.mp3" }]
}
```

Limits: up to 64 clips, 1 MB per clip, 24 MB per pack; ids are `a-z`, `0-9` and `-`; labels are up to 40 characters.
