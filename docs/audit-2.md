# Second audit, 30 December 2026

Looked at on commit `9bd943c`: the built game played on a phone (320, 375 and 430 wide) and a tablet, the code, every check, and sixty days worked out by program. Nobody played it on a real device, and no child did. The first audit is in [progress/AUDIT.md](progress/AUDIT.md).

All 1347 tests, lint, types, dead code, the iOS 15 floor, licences and the bake are green. No error came up in the browser anywhere.

## 1. What was found, the most important first

| | Found | Evidence | Mended in |
| --- | --- | --- | --- |
| 1 | **The park goes black for a moment** when a child gets on a coaster | Filmed in real time: 4 pictures black, with the buttons still there. `unseen()` in `render/along/index.js` readies the ride with drawings whose last step goes to the screen itself. A frame in which the park is not drawn too then shows an empty screen. `app/loop.js` skips every other frame on a slow device, so the oldest iPad is hit most. Getting ready also happens while the child walks along with somebody | Q1 |
| 2 | **On a phone the first choice is cut off.** Of three rides one and a half can be seen, beside 80 to 90 empty pixels of the tray | 320, 375 and 430 wide. `dock.js` gives `.play-items` a width that cuts through a card, and leaves the rest empty | Q2 |
| 3 | **On a phone Undo lies on the speaker of Pip's words** | "Look, there they come!" on day 1; noted in HB.md and never mended | Q2 |
| 4 | **Short words of Pip give a large, half empty box,** the speaker on a second line | "Rijd je mee?" at 320 and 375. The words have a basis of 8em inside a box as wide as its words, so whatever is shorter wraps | Q2 |
| 5 | **Fourteen of the sixteen languages are half English** | `ui/play/messages.js`, `ui/play/themes.js`, `ui/home/messages.js`, `ui/album/messages.js`, `input/messages.js`, `app/along.messages.js` and `app/water.messages.js` hold Dutch and English only, about 185 texts | Q9 |
| 6 | **After the first ride nothing invites to the other two.** Who follows Pip's hand ends day 1 with one ride, and hears nothing between minute 2 and minute 11 | Day 1 played by the hand alone: lines at ticks 0, 2, 102, 11, 52 and 93, then only at 1000 | Q7 |
| 7 | **From day 6 on helping hardly shows.** Who helps with the three balloons each day has 28 to 55 of 100 happy in the second week, and the help itself adds 2 to 5 of 100 | `npm run days -- weeks`. With twelve things a day instead of three: 56 to 85. Section 2 | Q5 |
| 8 | **The Moonflower takes a third of the reckoning of a frame** in the fullest park | `movesOf` in `render/rides/moonflower.js` goes past all seats again for each rider in each frame. With its answer kept for each round, drawing the park took 689 instead of 1117 ms in 8 seconds | Q3 |
| 9 | **The shapes can be sent 2 MB smaller,** without any loss | Each column of 16 bits as differences, low and high bytes apart: 2694 of 2694 sizes come back the same, unpacked in 35 ms on a desktop. First visit 9.0 to about 7.0 MB, everything kept 9.9 to about 7.6 MB. The limit is 10 | Q8 |
| 10 | **Green is one row of 40 cards,** 17 screens on a phone. Bin, bench, parasol and shelter, which answer a balloon, stand behind all the plants | `building-find.js`, `grouped()` | Q6 |
| 11 | **The checks on GitHub are nearly at their limit and answer late:** 15 to 19.8 of 20 minutes | 12 minutes of it are unit tests. The bake check comes last: twice today it said only after 13 and 20 minutes that pictures were out of date | Q4 |
| 12 | **In the evening of a tablet five equal buttons:** three kinds of tomorrow, look on, stop. Nothing says which one is the way on | Seen on day 10. On a phone the rows help | Q7 |
| 13 | **The pictures in a visitor's book are 18 to 22 pixels,** also on a tablet with room to spare | Following a visitor, 375 and 1024 wide | Q7 |
| 14 | **On a phone the first view shows neither Pip nor the gate,** which onboarding.md promises | 375x667; a tablet does show them | Q2 |
| 15 | The cross of a ride lies half over Home while the ride is made ready, and the hand still points at the button that was tapped | Same film as 1 | Q1 |

**Known, and not a package here.** After the garden opens on day 2 the hearts have no aim any more in version 1; the parties of version 2 answer that ([lasting.md](lasting.md)), so they are the best next step after version 1. The fullest island shows 125,000 live triangles where 45,000 is asked (PC in [plan.md](plan.md)). The second measurement on the oldest iPad never came.

**Good, leave it.** Look, evening light and riding along. The coaster that comes from a drawn line. Every button measured is at least 44 pixels and free of others. Keyboard and screen reader reach everything. Offline, two tabs, a photo after a reload, a park that cannot be read: all hold. The start screen is there in 1.6 seconds at six times slower.

## 2. What helping brings (for Q5)

The child of `tools/days/weeks.mjs` that helps, happy of 100 in the evening. "Longer" is `PATIENCE = { reach: 130, grace: 150, stalls: 6, tries: 40 }`, "quicker" also has `SERVE = 6`, "fewer" is `PER_RIDE = 11`.

| Day | Now | Longer | Longer and quicker | Fewer |
| --- | --- | --- | --- | --- |
| 3 | 58 | 71 | 71 | 86 |
| 4 | 44 | 33 | 60 | 77 |
| 5 | 49 | 46 | 73 | 87 |
| 6, warm | 28 | 28 | 44 | 43 |
| 7 | 34 | 48 | 58 | 58 |
| 8, rain | 28 | 35 | 42 | 32 |
| 9 | 43 | 48 | 56 | 60 |
| 10, warm | 34 | 29 | 33 | 41 |
| 11 | 49 | 44 | 55 | 59 |
| 12, rain | 39 | 41 | 40 | 46 |

So a quicker stall and slower growth both help; more patience alone does not. On a rainy day some 100 of 420 get wet whatever a child does, and on a warm day 50 to 65 are hot.

## 3. Packages

The rules of `AGENTS.md` hold for each: own files only, `npm run verify` once before the push, a report in `docs/progress/`, straight to `develop`.

**At the same time, now:** Q1, Q2, Q3 and Q4. **Then** Q5, once Q4 is in, and Q6, once Q2 is in. **Q7** after Q2. **Q8** after WA5, because both change `tools/pack/`. **Q9** last, when no package adds texts any more.

### Q1 Getting on without a black flash
**Files.** `src/render/along/index.js`, `scene.js`, `targets.js`; `src/app/along.js`, `along.css`, `ride-here.js`; their tests; one new file in `tests/e2e/`, at the end of the alphabet.
**Build.** What is drawn only to ready a program goes into a small picture of its own, of the same kind as the screen, and never to the screen. From the tap on: the button, Pip's hand and his words go, and Home, run and pause make way for the cross.
**Done when.** A test counts the drawings that go to the screen: while a ride is made ready, by a tap and while walking along, there is none outside the park's own. It also fails on the old code. A film in real time, with every other frame skipped, has no dark picture, for coaster, wheel, Moonflower and train, also in calm motion. The first picture of a ride does not take longer than before (long tasks at six times slower, before and after).

### Q2 Phone: everything in sight
**Files.** `src/ui/play/dock.js`, `dock.css`, `cards.css`, `layout.css`; `src/app/camera.js`; `docs/screen.md`; their tests, `tests/e2e/zones.e2e.mjs`.
**Build.** Cards that all fit when they stand a little closer are all shown; else the row fills the whole tray and is cut at its edge, half way through a card. With the tray open Pip's words leave room for Undo and Redo. A short line keeps the speaker beside it. On a phone the first view of day 1 holds the gate and Pip, with a free place for the first ride.
**Done when.** At 320, 375, 390 and 430 wide: three rides whole on day 1, no empty strip in any tray, Undo and Redo touch neither words nor speaker, also for a left hand and in the longest language. Every line of up to 16 letters has a box of one row. Coverage in `zones.e2e.mjs` is not higher than it was. Tablets look as before.

### Q3 The Moonflower reckons once
**Files.** `src/render/rides/moonflower.js`, `elephant.js`, their tests.
**Build.** `movesOf(round)` keeps its answer for each round (a `WeakMap`). It also sets `began`, which must go on happening on every call. The same for `movesOf` of the elephant. Then profile the fullest free island once more and mend what is as plain as this.
**Done when.** Every place of every rider at every tick is the same as before, on ten parks with a Moonflower, calm or not. The reckoning of a frame of the fullest park is at least a quarter less, both numbers in the report.

### Q4 Checks that have room
**Files.** `.github/workflows/deploy.yml`, `docs/architecture.md` section 10 if it names the jobs.
**Build.** The unit tests go over three runners (`--test-shard`), the bake check has a job of its own, and lint, types, dead code, build, floor and licences stay together. The page still waits for all of them. No limit of time goes up and no test goes.
**Done when.** The longest job but the browser's takes under 9 minutes, and a picture that is out of date is told within 5. All 1347 tests run, counted over the shards. `npm run verify` on a machine is the same as it was.

### Q5 Helping shows
**Files.** `src/core/day/rules.js`, `constants.js`, `needs.js`, `around.js`; `tools/days/`; `docs/behaviour.md`; their tests.
**Build.** Start from section 2: a quicker stall, and visitors that grow more slowly with the rides. For rain and heat: one shelter or parasol serves more of those who are near. Day 1 stays as it is, tick for tick.
**Done when.** By `npm run days -- weeks`, who helps with the balloons of the morning has at least 60 of 100 happy on days 3 to 5 and 50 on ordinary days of the second week, 45 in rain and heat, and the help of a day adds at least 8 of 100 on average over days 6 to 14. A balloon still hangs on at least 50 of 59 mornings. The garden still opens on the evening of day 2 for who helps. `npm run clip` is 0 on every line. What was, stays. If a mark cannot be met, give the numbers and stop there: do not weaken a rule for it.

### Q6 What helps stands in front
**Files.** `src/app/building-find.js`; the messages of its groups; `docs/screen.md`; tests.
**Build.** In Green, a group "helps" stands in front with what answers the balloons of today (bin, bench, parasol, shelter and the like), what is asked for now first. After it: what was planted last, trees, flowers, the rest. The kinds come from the catalogue, so that a new one falls into place by itself.
**Done when.** With a balloon for paper, waiting, heat or rain in the park, what answers it is in sight as Green opens, at 320 wide. Nothing has gone from the row, and a card that is being looked at never moves under the finger while the tray is open.

### Q7 The first day, the evening and the visitor's book
**Files.** `src/app/coach-lessons.js`, `coach.js` (398 lines: split first), `src/ui/play/messages.js`; `evening.css`, `follow.css`; `docs/onboarding.md`; tests.
**Build.** When the story of the ice cream is over and a while nothing is built, Pip points at Build once and offers the next ride, and once more in the afternoon while one is left. He never insists. In the evening the three kinds of tomorrow stand together as the way on, larger and in colour; looking on and stopping are quieter, as large to hit and as friendly. The pictures in the visitor's book are at least 28 pixels on a phone and 36 on a tablet.
**Done when.** A program child that only follows the hand has three rides on the evening of day 1. No line is said twice. A child that builds by itself never hears the new line. Pictures at 375x667 and 1024x768, in grey too.
**Mind.** `evening.js`, `say.js` and `guest.js` are taken by the engine package that shares the speaker button: change only their style sheets, or start after it.

### Q8 Smaller shapes
**Needs.** WA5 pushed. **Files.** `tools/pack/`, `src/render/gl/shapes.js` and whatever else reads a shape file; the contract; `docs/architecture.md` section 8; tests.
**Build.** Points: six columns of 16 bits, each as the difference with the one before (zigzag), low bytes and high bytes apart. Corners: the difference with the highest corner so far, bytes apart. The measuring page reads the same files. Two versions of the game share the names of these files, so an old game must never read the new form: give them a new name or number. The 92 sizes that are kept twice are kept once.
**Done when.** Every shape is the same, number for number, after unpacking. First visit at most 7.3 MB and everything kept at most 8 MB, and the limits in the tests go down to that. Unpacking what the start needs adds no step over 50 ms at six times slower. An update from the version that is live, with and without network, still draws every ride.

### Q9 All sixteen languages
**Needs.** Q2, Q6 and Q7. This is TR of version 3, brought forward. **Files.** The seven message files of finding 5; tests.
**Build.** The other fourteen languages, with the words that the other Pip games use for the same things. Short, warm, for a child of seven, no gendered address where a language can avoid it.
**Done when.** A test refuses a key that lacks a language. No text is cut or runs over at 320 and 375 wide, in the longest language of each screen; pictures of every screen in the three languages with the longest texts, and in Arabic, which runs from right to left. A second look at each language by somebody else than who wrote it.
