# Word Guess and the Games button — Design

**Date:** 2026-10-19
**Status:** Built 2026-10-19 (plan: `docs/superpowers/plans/2026-10-19-word-guess.md`). Since then a third game, Word Grid, joined the Games pop-up, and the three games' buttons were put in the same places; see `2026-10-19-word-grid-design.md` ("Shared layout"). For Word Guess that only fixed its left column at 130 px wide.
**Builds on:** `2026-10-19-word-circle-design.md` (same player, constraints, colors, font and touch rules)

## Purpose

Add a second game to the Word Circle site: **Word Guess**, our own big-print version of Wordle, plus a **Games** button so she can move between games. She already plays Wordle, so Word Guess copies its rules and look closely and changes only what her eyesight and dementia need: no losing, much bigger keys and squares, fewer letters to look at, and the same calm screen as Word Circle.

Each day, the first new word she starts is the real Wordle word for that day, so she plays the same word as everyone else and can text her result to family the way the NYT app does.

**Success looks like:** she can tap Games, pick Word Guess, play a word with no help, never see a loss, find her way back to Word Circle, and send "Wordle 1,948 4/6" to family.

### Decisions made in brainstorming

- **Our own games, not links out.** Real Wordle has ads, banners, a small keyboard, one word a day and a loss after six tries; a link from her Home Screen app opens a browser sheet she could get stuck in. Knotwords is an app only, with no web page to link to.
- **One game first.** Word Guess now. A Knotwords-style logic grid is a separate, later project, once we see how she takes to Word Guess: it leans on working memory (what dementia affects most) and needs a generator for puzzles with exactly one answer.
- **One Games button**, not a link per game: room at the top right is tight, and two taps to switch means a stray touch can't drop her into another game.
- **Names:** plain names that say what you do, matching "Word Circle": **Word Guess**; later perhaps **Word Grid**. The trademark "Wordle" appears only where it refers to the real daily word ("Today's Wordle", and the shared text).

## 1. Structure

One app, one page. A shared **frame** holds everything that is the same in every game; each game lives in its own folder.

**The frame** owns:
- the per-finger touch tracker (`input/touch.ts`, which also gains a callback so a key can show its pressed look) with the thumb safe zones, pointer listening, gesture blocking, resize and the portrait message;
- the **Games** and **Clock** buttons at the top right, the clock pop-up and schedule (`clock/`, unchanged), and the **Games pop-up**;
- the **"Well done!" card**: each game hands it what goes under the title (Word Guess: her word in squares), its lines of good news and its buttons; the frame shows it, routes its buttons, and moves on after the game's timeout;
- applying a waiting update right after a "Well done!" (as now);
- which game is showing, and the shared days-in-a-row.

**Each game** has the same four parts Word Circle has today: rules with no screen code, pure layout math, drawing, and a controller. The frame tells the current game when to draw itself (with the frame's geometry: safe zones, play area, top-right buttons), forwards taps on the game's own buttons and, for Word Circle, letter tracing; it asks the game whether it's busy (mid-animation) before opening a pop-up; and it tells the game when it is shown, hidden, or the app goes to the background.

**Files:**

```
src/
  main.ts                 entry point: font, styles, data, starts the frame
  pwa.ts                  unchanged
  styles.css              shared styles; game styles in their own sections
  shared/random.ts        unchanged
  shared/store.ts         the KeyValueStore interface (moved out of game/storage.ts)
  shared/days.ts          dayKey, previousDay, milestones, shared days-in-a-row (moved out of game/stats.ts)
  input/touch.ts          adds buttonPressed / buttonReleased callbacks
  clock/                  unchanged
  ui/fit.ts               unchanged
  ui/dom.ts               small DOM helpers shared by the views
  ui/icons.ts             the SVG icons shared by the views
  frame/
    frame.ts              controller (what src/app.ts did, minus Word Circle's rules)
    layout.ts             safe zones, play area, Games and Clock buttons, full-screen cards and their buttons, Games pop-up cards
    view.ts               top-right buttons, clock pop-up, Games pop-up, "Well done!" card, portrait message
    games.ts              the interface every game implements, and the list of games
    storage.ts            word-games:v1
  circle/                 Word Circle, moved from src/app.ts, src/game/ and src/ui/{layout,view,ring}.ts, not rewritten
  guess/
    rules.ts              colors for a guess (with repeated letters), known letters, carried-down letters, hint, keyboard states
    words.ts              the word-list type and the accepted-guess check
    daily.ts              reading daily-word.txt; when the daily word comes up
    share.ts              the shared text
    celebration.ts        the lines of good news on its "Well done!" card
    storage.ts            word-guess:v1, including the regenerated-list check
    layout.ts             board, keyboard, left buttons
    view.ts               draws and animates the board and keyboard
    screen.ts             controller
  data/puzzles.json       unchanged
  data/guess-words.json   generated: { answers: string[], accepted: string[] }
scripts/
  build-puzzles.ts        also writes guess-words.json and adds the answers to the review page
  guess-lib.ts            builds and checks the Word Guess lists
  daily-word.ts           fetches the daily Wordle words (§4)
  daily-lib.ts            reads the NYT replies and writes daily-word.txt
```

**Step one is only the move:** Word Circle must look and behave exactly as before (all existing tests passing, browser check) before any Word Guess code goes in.

## 2. Word lists

Generated by `npm run puzzles` alongside the Word Circle puzzles, from the same sources.

- **Answers (1,851):** SCOWL size ≤ 35, five letters, lowercase `a–z`, plain dictionary words only (same AGID and `not-plain.txt` rule as Word Circle's slots), never on the never-use list or SCOWL's taboo lists, and never on the Word Guess skip list.
- **Skip list:** `words/guess-skip.txt` holds words that are never the Word Guess answer but still count as guesses, and don't affect Word Circle. The owner chose 68 touchy words for it (death, illness, violence, crime, drink and drugs, insults, other upsetting words) after reviewing the answers. Word Grid uses the same list for its answers (and added 12 odd short words of its own). `words/blocklist.txt` still removes a word from every game entirely.
- **Play order:** most common first. The words in SCOWL size ≤ 10, then size 20, then size 35, each group shuffled with a fixed seed so builds are reproducible.
- **Accepted guesses (5,022):** SCOWL size ≤ 60, five letters, `a–z`, plurals and endings included, never blocked. Every answer is also accepted.
- **Build checks** (the build fails on violation): every answer is five letters, plain, not blocked, not skipped and accepted; no duplicates; at least 1,500 answers.
- **Review page:** `docs/puzzle-sample.html` has a Word Guess section listing every answer in play order, so the owner can skim it.
- **End of list:** after the last answer, wrap around to the first.

## 3. How Word Guess plays

### The screen

```
┌──────┬──────────┬───────────────────────┬────────────────┬──────┐
│      │ [Hint]   │  [S][T][A][R][E]       │ [Games][Clock] │      │
│ safe │ [All     │  [S][L][A][ ][E]       │                │ safe │
│ zone │ letters] │  [ ][ ][ ][ ][ ]       │                │ zone │
│      │ [Yellow  │  [ ][ ][ ][ ][ ]       │ [ the sign:  ] │      │
│      │  help]   │  [ ][ ][ ][ ][ ]       │ [ which word ] │      │
│      │          │  [ ][ ][ ][ ][ ]       │                │      │
│      │ [Q][W][E][ ][T][Y][U][I][O][P]                     │      │
│      │   [A][S][D][F][G][H][J][K][L]                      │      │
│      │    [Z][X][C][V][B][N][M]                           │      │
│      │ [     Enter     ] [     Back      ]                │      │
└──────┴────────────────────────────────────────────────────┴──────┘
```

- **Safe zones and play area:** exactly as Word Circle (left `clamp(width − 890, 130, 200)`, right 130); nothing is drawn in them.
- **Keyboard** across the bottom of the play area: QWERTY in Wordle's three rows (10, 9 and 7). Each key is `(play width − 9 gaps) / 10` wide (about 65 px on a 1024-wide iPad, more on bigger ones), 8 px apart, and 64 to 84 px tall: as tall as its letter needs, at most 8.5% of the screen height. The letter is as big as fits, with a W still inside the key's colored band (50 px or more; 82 px on a 1366-wide iPad) (bigger since 2026-12-30, owner's request).
- **Enter** and **Back** have a row of their own under the letters (changed 2026-12-30, owner's request; they were one and a half keys wide at either end of the bottom row). Each is half the keyboard wide (about 350 to 490 px) and `clamp(9% of screen height, 64, 84)` px tall, with a 5 px black border and just the word. Enter stays on the left and Back on the right, 24 px apart and 12 px below the letters. The row makes the squares about 10 to 12% smaller than they would be without it.
- **Board** above the keyboard: six rows of five squares, as large as fits (63 px or more on the smallest iPads, 74 px on a 1194-wide iPad Pro, 97 px on a 1366-wide one, at most 110 px), 6 px apart, letters as big as fits (about 90% of the square; bigger since 2026-12-30, owner's request). It sits right beside the left buttons, which leaves the most room for the sign, and doesn't touch the top-right buttons.
- **Left column** (130 px wide): **Hint** in the top-left corner (130 × 96 px, where Hint is in every game) and **All letters** below it (the same size), then **Yellow help**, and once she has finished today's Wordle, **Share Wordle** (§4), all the same size and up to 16 px apart.
- **The sign** (added 2026-12-30, owner's request) fills the space right of the board, below Games and Clock, down to the board's bottom edge. It says which word she's on (§4) in the biggest letters that fit (60 px or more; about 110 px on a 1366-wide iPad). There's nothing on it to tap, so it may reach into the right safe zone.
- **Top right:** the frame's **Games** and **Clock** buttons (84 px tall; sizes in section 5), in the same place as in Word Circle.
- **Sizing** is computed by a pure layout function and tested at 1024×768, 1080×810, 1133×744, 1180×820, 1194×834 and 1366×1024.

### Colors (black letters on white)

Changed 2026-12-30 (owner's request): every letter is black on white and as big as it can be, so color only ever goes around a letter, never behind it.

| Element | Look |
|---|---|
| Empty square, typed letter, key not used yet | white, 3 px black `#141414` border |
| Next square to fill | white, 6 px orange `#E07B24` border |
| Enter, once all five squares have a letter | white, 8 px orange border: orange always marks what to tap next. If Enter refuses the word, the orange moves to Back until she changes it |
| Right letter, right spot (square or key) | white, black border with a thick dark green `#1F7A3A` band inside it |
| Right letter, wrong spot (square or key) | white, black border with a thick bright yellow `#FFC400` band inside it |
| Not in the word (square, or key while **All letters** is on) | white, 5 px red border and no band, so it differs from green in shape as well as color |
| Key, not in the word | hidden, leaving its gap |
| Key while pressed | orange `#E07B24` border plus orange ring, like a selected letter tile |
| Yellow help's corner letters | black on a small pale yellow tile, or pale green when the letter has only one square left; the one place a letter isn't on white |
| Hint / All letters | white, 4 px gold `#B8860B` / purple `#6A4FB3` border and icon; All letters on: purple border plus a check |
| The whole screen on today's Wordle | white, with a 10 px black frame around the edge |
| The whole screen on any other word | the app's light blue |

The bands are 8% of the square and 7% of the key's height, at least 5 px.

### Typing and checking

- Keys are buttons in the per-finger tracker (down and up on the same key within 2 seconds), so her resting thumb never blocks them. A key shows its pressed look while her finger is on it.
- **Letters** fill her current row left to right, skipping squares that already hold a carried-down or hinted letter. Typing into a full row does nothing.
- **Typing a green letter again** (added 2026-12-30, owner's request): she can type the whole word or only the missing letters. When she reaches a square that's already filled in and types its letter, it isn't put in a second time; the green square pops instead. (Before, GRAIN with the A green came out as GRAAI.) Real double letters still work: with one L of HELLO green, the row becomes HELLO whether she types L once or twice. When only one L (or S) has been typed and doubling it makes a real word, the row shows that word, and changes if she goes on to spell another (GUESS, then T makes GUEST). An extra letter never spoils a finished word. Back always removes one letter she can see.
- **Back** removes the last letter she typed; it never removes a carried-down or hinted letter.
- **Enter** on a row that isn't full, or that spells a word not on the accepted list: the row wiggles gently once and her letters stay. A word that isn't on the list also moves the orange border from Enter to Back.
- **The message for a word that isn't accepted** (added 2026-12-30, owner's request): the sign beside the board changes to **"That word isn't on our list"**, then **"Tap Back"** in bigger letters (about 53 and 74 px on a 1194-wide iPad), in the same thick orange border as Back. It stays until she changes the word (Back or Hint), then the sign goes back to normal; there's nothing to close. It says "our list" because the list leaves out some real words. A row that isn't full only wiggles.
- **Enter** on an accepted word: the squares' borders color in one at a time, left to right; then the keyboard updates. Colors follow Wordle's rules, including repeated letters: right-spot letters are marked first, then wrong-spot letters up to the number of times that letter is in the answer; any extra copies count as not in the word. A key shows the best it has earned (green over yellow over not in the word), and is hidden only if the letter isn't in the word at all.
- **Carry-down:** her next row starts with every letter known to be in its right spot (from any guess or hint), already filled in and locked, as in Wordle's Hard mode.
- **More than six guesses:** the board always shows six rows. After the sixth, the rows glide up one, the oldest leaves the top, and a fresh row appears at the bottom. Every guess stays saved, and the keyboard keeps everything she has learned.
- **Getting it:** the row turns green square by square, then the "Well done!" card (§6).

### Hint

- Free and unlimited on every word except today's Wordle. Puts the right letter into the highlighted square (the next one she would type in), keeping the letters she typed before it. When her row is full, it goes in the leftmost square whose letter isn't yet known to be right, replacing the letter she typed there. That letter is locked and carries down like any right-spot letter.
- If the hint makes all five letters known, the word is complete: "Well done!".
- After 2 minutes without a guess, the Hint button gently pulses every 4 seconds until she guesses or taps Hint. It never reveals anything by itself.
- **No hints on today's Wordle** (added 2026-10-28, owner's request): while the daily word is her word on its own day (the sign says Today's REAL Wordle), tapping Hint reveals nothing. Instead a card like the clock's (gold border, lightbulb) says **"No hints on today's Wordle"**: it's the real Wordle, the same word everyone is playing today; a hint would give the answer away, so they're off for this word; hints are back with her practice words. It has a big **Close** button and closes by itself after 30 seconds. The Hint button doesn't pulse on today's Wordle. After midnight the word finishes like any other, hints and all.

### All letters

Shows the hidden keys again with red borders, for when she wants to try a word that uses a ruled-out letter. Tapping it again hides them. Each new word starts with them hidden.

### Timing

| Situation | What she sees | Timing |
|---|---|---|
| Taps a letter | letter pops into the next empty square, or the green square pops if it's already there | 150 ms |
| Not a word, or row not full | row wiggles once, letters stay | ~400 ms |
| Accepted guess | borders color in one square at a time, then the keys update | 250 ms per square |
| Seventh guess and later | rows glide up by one | 500 ms |
| Taps All letters | hidden keys fade in / out | 300 ms |
| Gets the word | row turns green square by square, then "Well done!" | 250 ms per square |

No sound, no flashing, no shaking of the whole screen.

## 4. The daily Wordle

### Getting the word (automatic)

- **Scheduled job:** the existing GitHub Actions deploy workflow also runs every morning (`cron: '0 9 * * *'`, about 4–5 AM Eastern) and can be run by hand from GitHub ("Run workflow").
- **Fetch:** before building, `npm run daily-word` (`scripts/daily-word.ts`) reads `https://www.nytimes.com/svc/wordle/v2/YYYY-MM-DD.json` for yesterday through two days ahead. Each reply has `solution`, `print_date` and `days_since_launch` (the puzzle number; 1,948 on 2026-10-19). Fetching ahead means the new word is ready at her midnight whenever the job runs, and one missed run doesn't matter.
- **Checks:** a word is used only if it is five letters `a–z` and not on the never-use list or SCOWL's taboo lists; otherwise that day is skipped and she gets our list.
- **Output:** `public/daily-word.txt`, written during the build and **not committed** (it is in `.gitignore`), so the repository never gets a daily commit. One line per day: `2026-10-20 1949 crane`.
- **Failures:** on a push deploy, a failed fetch never fails the build; the file just holds whatever was fetched. On a scheduled run where nothing could be fetched, the job stops before deploying, so the last deploy (which holds words up to two days ahead) stays live.
- **Known limits:** the NYT address is unofficial and could change or block GitHub's servers without warning, and automated reading of their site may go against their terms of use; if it stops working, she simply gets words from our list. GitHub switches off scheduled jobs in a public repository after 60 days with no commits; it emails a warning first, and re-enabling takes one click. Words up to two days ahead are visible at the file's address.

### In the app

- **Fetching:** the app fetches `daily-word.txt` (bypassing caches) when it opens, when it comes back to the foreground, and every 5 minutes while visible, like the schedule. The last text is kept in `localStorage` (`word-guess:daily`) so it works offline. The file is not precached by the service worker. Lines that can't be read are skipped; only the line for the iPad's local date counts.
- **When it comes up** (changed 2026-12-30, owner's request): today's Wordle always comes first. It takes her word's place when she opens the app, comes back to it, or comes back to Word Guess from another game, and when it arrives while she isn't in the middle of a word (she hasn't started it, or hasn't touched it for 10 minutes). It never takes a word away while she's playing it; then it comes next. A word she had started is set aside with its guesses, and comes back once she has finished today's Wordle. The list position doesn't move. Only one word is set aside at a time (the latest).
- **Accepted:** the daily word is always an accepted guess, even if it isn't on our list.
- **Obvious** (changed 2026-12-30, owner's request): the real Wordle has its own look, and no other word shares it.
  - **Start card:** before her first guess, a full-screen white card in a thick black frame says **"Today's REAL Wordle"** in very large letters, then "The same word everyone is playing today.", with a **Start** button. It shows once a day (again if the app restarts before her first guess) and stays until she taps Start.
  - **While she plays:** the screen turns white with a black frame, and the sign beside the board says **"Today's REAL Wordle"** with the weekday and date.
  - **Every other word:** the light-blue screen, and the sign says **"Practice word"**; once she has finished today's Wordle it adds "You finished today's Wordle".
  - Until she has finished it, the Word Guess card in the Games pop-up adds a line, **"Today's Wordle"** (it read "Today's Wordle is ready" until 2026-12-30, in much smaller letters).
- **After midnight:** a daily word she hasn't finished by the end of its day stays her word and finishes like any other word: the sign says Practice word, and there's no Share.

### Sharing

- On the daily word's "Well done!" card, a **Share** button sits beside **Practice word** (its Next button). Tapping it opens the iPad's share sheet (Web Share API, `navigator.share({ text })`) with the text ready; she taps a family member's face or Messages, then Send.
- For the rest of that day, a **Share Wordle** button (share icon) sits in the left column until she has shared it.
- If the iPad has no share sheet (`navigator.share` missing), neither Share button appears.
- **The text**, in Wordle's own format (light-mode squares):

  ```text
  Wordle 1,948 4/6

  ⬜🟨⬜⬜⬜
  ⬜🟩🟨⬜⬜
  🟩🟩⬜🟩⬜
  🟩🟩🟩🟩🟩
  ```

  - One row per guess: 🟩 right spot, 🟨 wrong spot, ⬜ not in the word. The number uses a thousands comma.
  - More than six tries: the first line reads `Wordle 1,948 in 8 tries` (never Wordle's `X/6`), and every row is included.
  - Hints aren't shown. If a hint completed the word, the text ends with a 🟩🟩🟩🟩🟩 row, counted as a try.
- The share text is saved with her daily result, so the later Share button works after a reload.

## 5. Games button, Games pop-up, opening the app

- **Games button:** a white button with a dark-blue border, a grid icon and the word "Games" in black, 12 px left of the Clock button, in the same place in every game. Tapped through the per-finger tracker.
- **Size of the Games and Clock buttons** (changed 2026-12-30; they were 72 px squares with 20 px words): 84 px tall, with the words as big as the corner allows: 34 px on an 11-inch iPad Pro, 40 px on a 13-inch one, 28 px on an iPad mini and 24 px on the smallest iPads. Each button is as wide as its word, so Games is wider than Time. The width is limited by Word Circle, which needs about 205 px beside them for Extra words. The words keep at least 5 px of air inside a 3 px border, because blurred they run into a border that's any closer.
- **Games pop-up** (bigger since 2026-12-30, owner's request): like the clock pop-up, a card filling the screen (16 px margin, dark-blue border), titled **"Pick a game"** in black. The games are big white cards **two by two**, inside the play area and clear of the safe zones, with black borders. Names are as big as fits (80 px on a 1194-wide iPad, 98 px on 1366; they were 52 and 64): two-word names go over two lines beside a picture, because "Circle", "Guess" and "Grid" are what tell the games apart; "Jigsaw" goes under its picture. Pictures: **Word Circle**, a yellow circle of letters; **Word Guess**, three rows of three thick-bordered squares (five across were too small to see); **Word Grid**, a small outlined crossword; **Jigsaw**, four joined pieces. The game she's in has a thick purple border and a check on the card's corner. With three games the last card sits in the middle of the second row; with two there's one row; the cards stay the same size. **Close** and **Your stats** are at the bottom. Sizes come from `gameCardSizes` in `src/frame/layout.ts`.
  - Tapping a card: that game slides in (500 ms) at her saved place. Tapping the game she's in, or Close, goes back. It closes by itself after 60 seconds. While it's open, only the cards and Close respond.
  - It doesn't open while she's tracing a word, during an animation, or during "Well done!" (same rule as the clock).
- **Opening the app:** opens in the game that was showing when she last used it. Before she has ever switched (including her first launch after this update) that is Word Circle.

## 6. "Well done!" card for Word Guess

- The same full-screen card as Word Circle's: **"Well done!"**, then her word in five green-bordered squares, then her good news, one line each (at most four), only ever good news:
  - **"Got it in 4 tries"** ("Got it in 1 try"): only when she typed the winning word herself in six or fewer tries.
  - On the daily word (changed 2026-12-30, owner's request) the card has the real Wordle's black frame, the title is **"You got today's REAL Wordle!"** over two lines, and the only lines are **"In 4 tries"** and the days in a row, so they can be bigger.
  - **"5 days in a row"**: shared with Word Circle (a day counts if she finished a puzzle or word in either game); shown from day two.
  - **"3 words today"**.
  - **"Word number 48"**: Word Guess words finished, with the orange highlight at the same milestones as Word Circle (10, 25, 50, 100, 250, 500, 750, 1,000, then every 500).
- To make room for her word, this card's title and lines are a little smaller than Word Circle's (title 12% and lines 6.5% of the card's height, word squares 9%). The lines shrink together if the widest is too wide (as Word Circle's do).
- **Buttons:** **Next word** (arrow icon), or **Today's Wordle** when that comes next; on the daily word, **Practice word** with **Share** beside it. Both sit inside the play area, clear of the safe zones.
- **Stays up** until she taps a button, or 5 minutes (changed 2026-12-30, in every game; it was 15 seconds, or 60 on the daily word, too short for her to read it). Looking back at the puzzle from the card has the same 5 minutes. It never moves on while the share sheet is open. Timers stop while the iPad sleeps, so when she comes back the card goes if its 5 minutes are up or it's another day: "You got today's REAL Wordle!" never shows about yesterday's word, and the new day's Wordle comes next.
- The next word is saved as her place before the card appears, so closing the app mid-celebration loses nothing.

## 7. Saving

All in `localStorage`; damaged or missing data never costs her progress elsewhere.

- **`word-circle:v2`** — unchanged.
- **`word-games:v1`** — `{ current: 'circle' | 'guess', streakDays, lastPlayedDay }`. On first load it is created with `current: 'circle'` and the streak copied from Word Circle's saved stats, so her current run carries over. Both games update it when she finishes a puzzle or word, and both cards show its count.
- **`word-guess:v1`** — `{ index, word, daily, guesses, hinted, aside, dailyDone, stats }`:
  - `index`: her position in the answer list; `word`: the word she's on;
  - `daily`: `{ date, number }` when the word is a daily word, else `null`;
  - `guesses`: her checked guesses in order; `hinted`: square positions filled by Hint;
  - `aside`: the word set aside for today's Wordle (`{ word, daily, guesses, hinted }`), if there is one;
  - `dailyDone`: `{ date, share }` for the last daily word she finished (its share text);
  - `stats`: `{ totalSolved, todaySolved, lastPlayedDay }`.
  - If `daily` is `null` and the answer at `index` is no longer `word` (the list was regenerated), that position starts fresh, as Word Circle does.
- **`word-guess:daily`** — the last fetched `daily-word.txt` text.
- Letters typed but not yet checked, and the All letters setting, are not saved.

## 8. Changes to Word Circle

- The **Games** button appears left of the Clock button; **Extra words** narrows to make room (about 220 px wide on the smallest iPad). Chips that don't fit drop off screen as now; all stay saved.
- Its **"days in a row"** shows the shared count.
- Its **play time** pauses while Word Guess is showing, so switching never spoils a record.
- Nothing else changes.

## 9. Testing

- **Unit tests (Vitest), written before the code:**
  - `guess/rules`: colors for a guess, including repeated letters in the guess and the answer; carry-down and locking; Back skipping locked squares; typing a locked letter again, checked for every answer with every set of locked squares; hint placement (the highlighted square, or the leftmost unknown one in a full row, replacing a typed letter), and completing a word; key states and hidden letters; the six-row window after six guesses.
  - `guess/share`: six or fewer tries, more than six, finished by hint, number with comma.
  - `guess/daily`: reading the file (only today's line, bad lines skipped); when the daily word comes up; setting a started word aside and bringing it back; after midnight.
  - `guess/sign`: what the sign says on today's Wordle, on practice words, and after she has finished today's.
  - `scripts/daily-word`: parsing a pretend NYT reply, skipping blocked or malformed words, the date range, strict mode on scheduled runs.
  - `guess/storage` and `frame/storage`: round trips, regenerated list, damaged data, streak copied from Word Circle.
  - `shared/days`: shared days-in-a-row across both games.
  - Layout (frame, Word Circle and Word Guess) at all six iPad sizes: nothing in the safe zones, nothing overlapping, keys and squares at least their minimum sizes, Games and Clock in the same place in both games, both "Well done!" cards and the Games pop-up fit.
  - Word list build checks (§2).
- All existing tests keep passing; `npm test` and `npm run build` stay green.
- **Browser checks** at 1024×768, 1133×744, 1180×820 and 1366×1024 on the `127.0.0.1:5173` address (so the owner's own saved progress isn't touched).
- **iPad Simulator:** the Share button opens the share sheet from a tap. iPadOS only allows the share sheet during a user action; the tap arrives as a pointer event, and Safari counts it (checked 2026-10-19), so no `touchend` fallback was needed.
- **On her iPad (owner):** sharing with Guided Access turned on.

## 10. Build order

Each stage ends with a stop for the owner to look before the next; commits as we go.

1. **Frame:** move the shared parts out of Word Circle. Word Circle unchanged; all tests pass; browser check. *Stop.*
2. **Word lists:** `guess-words.json`, build checks, review page. *Stop: owner skims the answers and blocklists any.*
3. **Word Guess** rules, screen and saving, the Games button and pop-up, opening in her last game, shared days-in-a-row, the "Well done!" card. The app's side of the daily Wordle (reading the file, the label, Share) is built here too, but stays hidden until a `daily-word.txt` exists. *Stop: owner plays it in the browser.*
4. **Turning on the daily Wordle:** the fetch script, the scheduled workflow, trying a made-up daily word in the browser (so no real answer is spoiled), and the share sheet checked in the Simulator. *Stop.*
5. **Docs:** this spec's status, the Word Circle spec (structure and Word Circle changes), README (daily word, re-enabling the schedule), setup guide. Then ask before pushing anything live.

## Out of scope

The Knotwords-style game (a separate, later project), levels for Word Guess, Wordle's Hard-mode rule for wrong-spot letters, sound, a statistics screen, the NYT archive, and the native iPad app.
