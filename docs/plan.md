# Build plan

Each package below is one thread and can be built from this repository alone. Nobody opens a pull request while the game is being made: every thread pushes to `develop`, as described in [`AGENTS.md`](../AGENTS.md).

**The aim.** The first day of the park comes online early, so that the owner can try it with a child while everybody builds on. Version 1 is complete here. Versions 2 and 3 stand in outline and get their packages when version 1 has been played.

**What is different from Pip's Burrow.**
- **There are no levels.** What was checked for each level there is checked here for hundreds of parks thrown together by a program.
- **The day is a program of its own** (`core/day/`), with a clear border: a park goes in, a plan comes out. Its rules can be replaced without anything else changing.
- **Another way of drawing:** pictures made beforehand from 3D models, with real light. Three.js is a tool here and no part of the game.
- **The two technical questions come first.** M0 measures on the oldest iPad; AR and GL bring everything together from 112 MB of pictures to under 75.
- **An iPad that disappoints changes one folder,** `render/gl/`. So nobody waits for the measurement ([architecture.md](architecture.md), section 5).
- **Nobody queues to push.** A quick check on your machine, everything on GitHub, and no file that two packages share when it can be helped.

## 1. Order

```mermaid
flowchart LR
  A0[A0 Foundation] --> M0[M0 Measuring page] & DY[DY The day] & BD[BD Building] & AR[AR Art bench] & S1[S1 Save, settings] & U1[U1 Play screen] & H1[H1 Start]
  CO[CO Coaster rules] --> CR[CR Coaster on screen]
  M0 --> iPad{{Oldest iPad}}
  AR --> GL[GL Drawing] & V1[V1 First visitors] & R1[R1 Carousel, ride form] & T1[T1 Stalls, friends] & T2[T2 Green]
  GL --> LA[LA Land, sea, clouds]
  GL & DY & BD & AR --> PK[PK The park moves]
  PK --> Look{{First look}} & WE[WE Weather, evening]
  BD --> FI[FI Fingers]
  PK & FI & U1 --> ON[ON First days, Pip's words]
  V1 --> V2[V2 Four more animals] & PP[PP Pip]
  R1 --> R[R2-R6 Rides] & CR & EL[EL Elephant]
  R1 & V1 --> SC[SC Sun Clock] & MF[MF Moonflower]
  A2[A2 Sound] & H1 & S1 & ON & R1 & T1 & V1 & PP & LA --> D1[D1 Day one online]
  D1 --> Test{{Child test}}
  DY --> BH[BH Behaviour]
  D1 --> FO[FO Follow, album] & FR[FR Free island] & GU[GU Regular guests] & BR[BR Icon, name]
  CR & PK --> RA[RA Riding along]
  A2 --> MU[MU Music] --> D1
  BD & DY --> TN1[TN1 Rails, train in the day] --> TN2[TN2 Train on the screen]
  PK --> TN2 --> RS
  GL & LA & T2 & R1 & T1 & PK --> TH1[TH1 Themes, Christmas] --> TH2[TH2 Two more themes]
  TH1 & RA & MU --> TH3[TH3 Themes in the ride]
  D1 --> SE[SE Small secrets]
  D1 & BH & FI --> TU[TU Turning and moving] --> D2
  GL & CR & TN2 & TU --> VW[VW Four sides, turning the view] --> D2 & RS
  RA & SC & MF --> RS[RS Along from a seat] --> TH3
  FO & FR & GU & RA & R & SC & MF & TN2 & EL & WE & BH & T2 & V2 & SE & TH2 --> D2[D2 The first week]
  CR & RA & VW --> LO[LO Loopings and other pieces] --> LO2[LO2 More pieces] --> PC
  D2 & BR & TH3 --> PC[PC Version 1 checked]
  SR --> EX1[EX1 A faster day] --> EX2[EX2 Day one again] & EX3[EX3 How it works] --> PC
  D2 --> R7[R7 Swing boat] & R8[R8 Chair swing] --> R9[R9 Mine train] & SN[SN Story corners] & TY[TY Tumble house]
  T2 & TU --> PG[PG Plants to put down]
  D2 --> TP1[TP1 Four beginnings] --> TP2[TP2 Story wood, western lake]
  PG & R7 & SN --> TP2
  RS --> LC[LC Little cars] & ST[ST Story ride]
  TY --> ST
  LO --> WA1[WA1 Water in the rules] --> WA2[WA2 Water on the screen] --> WA3[WA3 Drawing water] --> WA4[WA4 Lily boats] --> TP2
  WA2 --> LO2 --> WA5[WA5 Moon ferry] --> WA6[WA6 Nutshell run]
  WA1 --> LC
  WA4 --> WA7[WA7 Sleepy caves] & WA8[WA8 Tumble tubs]
  WA8 --> WA9[WA9 Bumble boats]
  WA3 --> WA10[WA10 Life on the water]
  D2 --> WA11[WA11 Splash garden]
  WA4 & WA5 --> WA12[WA12 Water checked] --> PC
```

A package can start when what it needs is done, or has made the push that is named. "Done" means that `docs/progress/XX.md` on `develop` says `Status: done` and the checks on `develop` are green. The waves are only a way to read it; nobody waits for a whole wave.

| Wave | Packages that can run at the same time | Need |
| --- | --- | --- |
| **1** | **A0, CO, A2** | Nothing. CO and A2 push after A0's first push |
| 2 | **M0, DY, BD, AR**, S1, U1, H1, MU | A0's first push. S1, U1 and H1: A0 done. MU: A2's first push |
| 3 | **GL**, V1, R1, T2 | AR's first push |
| | T1 | AR's first push, V1's first push |
| | FI | A0, BD's first push |
| | BH | DY |
| | TN1 | BD done. Its last part: DY done, beside BH |
| 4 | **PK** | The first pushes of GL, DY, BD and AR |
| | LA | GL's and BD's first push |
| | WE | The first pushes of GL and PK |
| | R2, R3, R4, R5, R6 | R1's first push |
| | EL | R1's first push |
| | SC, MF | R1's and V1's first push |
| | V2, PP | V1, and the owner's yes to its film |
| **First look** | The coordinator and the owner see it move | PK's first push |
| 5 | ON | U1, FI, PK's first push |
| | CR | CO, R1's and PK's first push |
| | TN2 | TN1's first push, PK's first push |
| | TH1 | GL, LA and T2 done; the first pushes of BD, PK, R1, T1 and U1 |
| 6 | **D1** | A2, H1, LA, MU, ON, PP, R1, S1, T1, V1 |
| 7 | Child test (people) | D1 |
| | FO, FR, GU, BR, SE | D1. FR also H1, GU also BH |
| | TH2 | TH1 |
| | TU | D1, FI, PK and T1 done; BH's work in `core/day/` pushed. **The sooner the better:** every package that draws or measures in the park meets `face`, and TU has a prototype that ages. Its drawing part: VW's first push |
| | VW | GL, CR and TN2 done; TU's first push (`face` in the contract, rules and save) |
| | RA | CR, PK, V1 |
| 8 | RS | RA, SC, MF, TN2, VW |
| | TH3 | TH1, RA, MU, RS |
| | LO | CO, CR, RA and VW done |
| | LO2 | LO. Its splash: WA2 |
| | WA1, then WA2, WA3 and WA4 | LO ("Water and water rides") |
| | WA5 | LO2's splash. Then WA6 |
| | WA7, WA8, WA10 | WA4; WA10 only WA3. Then WA9 |
| | **D2** | TU, VW, FO, FR, GU, RA, CR, EL, WE, BH, R2 to R6, SC, MF, TN1, TN2, SE, T2, TH2, V2 |
| | R7, R8, WA11 | D2. Then R9, SN and TY; then LC (also WA1) and ST ("New rides") |
| | PG | T2, TU |
| | TP1 | D2, FR, H1, S1. Then TP2: PG, R7, SN and WA4 (Lily boats on drawn water) |
| 9 | WA12 | WA4, WA5 |
| | EX1, then EX2 and EX3 | SR, SC |
| | PC | D2, BR, TH3, LO2, WA12, EX2, EX3. It waits for none of the other new rides, and counts those that are there |

**The shortest way to something that moves:** A0, then DY, BD and AR at once, GL, PK. **To a day that can be played:** U1, FI, V1, R1, T1, LA, then ON, PP and D1. When threads are scarce these go first, with M0 beside them.

### The three moments to look
1. **The oldest iPad,** when M0 is online. The owner opens the page, taps one button and sends back the text that it gives. What it changes stands in architecture.md, section 5.
2. **The first look,** when PK's first push is online. A made-up park with the pictures of the sketch: animals walk from ride to ride, the sun can be dragged, the view can be pushed. PK makes a film of 30 seconds at tablet size and one at phone size. Everybody who draws goes on meanwhile. **What to judge:** does it look like the sketch that was chosen, does the walking feel calm, is a park like this readable on a phone?
3. **The first visitors,** V1's stills and film of rabbit and duck. **Only after the owner's yes do V2 and PP start.** In an earlier game a body was made three times because it was shown late.

After that every package that draws something shows it in its own conversation: a still from four sides first, then a film.

### Shared files
Most files have one owner for good: the package that lists them. These few change hands, one owner at a time and in this order. Anyone else writes the wish in the report, and the next owner reads all reports first.

| File | Owners, in order |
| --- | --- |
| `package.json`, lock file, `vite.config.js`, workflow, lint settings, hook | A0, D1, BR, PC. DY may fill in the scripts `clip` and `days`, AR `bake` |
| `src/main.js`, `index.html`, `src/app/game.js` | A0, PK, D1, D2, PC. TH1 has its own few lines in `main.js` and `game.js`: the painter and view go through `render/themes/`, and the button "Feest" goes to `app/dressing.js` |
| `src/ui/play/dock.js`, `index.js` | U1. TH1 added the button `feast`; HB the hearts, and took the marks off the bar |
| The other files of `src/app/` | The package that names them |
| `src/contracts.js`, `src/contracts/` | A0, D1, D2, PC. Everybody may add an **optional** field or fill in the type of their own module, in a small commit of its own that names the packages it affects |
| `src/core/day/` | DY, then BH, then TU for its lines about `face`, then HB for stalls and balloons. `guests.js` in it belongs to GU, `passers.js` to SE, `trains.js` to TN1, with the few lines that call it |
| `src/shared/catalog/<kind>.js` | BD with all facts of version 1; then the package that makes the ride or thing. Its tests are BD's and DY's |
| `src/render/gl/`, `src/render/sky/light.js` | GL, then TH1 for snow, falling and the breath of colour, then VW, then WA2 for water |
| `src/render/{land,park,crowd}/`, `src/app/{camera,flight,evening,around}.js`, `src/input/` | The package that made them, then VW, and TU for its lines about `face` after VW's first push, then WA2 for water |
| `src/render/along/` | RA, then RS and LO, each for its own files, then TH3 |
| `src/core/park/` | BD, then SC for gifts only, TN1 for trains only, TU, then WA1 |
| `src/core/coaster/`, `src/render/track/` | CO and CR, then LO, LO2, WA5 and WA6. `site.js`: TN1 for the rails of the train, WA1 for posts at water |
| `src/app/building*.js` | FI, then SC for gifts, CR and TN2, each for its own line of the finger, then TU, WA3 and WA5 |
| `src/audio/` | A2, MU, then TH3, then MU2 |
| `src/shared/palette.js` | AR. The rows of a theme are in the theme's own file. Later areas get rows of their own, in a file of their own |
| Every `index.js` that only lists files (`catalog/`, `render/rides/`, `ui/names/`, `audio/voices/`, `art/models/`) | Everybody adds only their own lines, in the order of the alphabet. After a rebase, keep all lines |
| `tests/e2e/` | A0, D1, D2, PC. One file for each feature: `follow.e2e.mjs` belongs to FO |
| `docs/` except `progress/` | Everybody corrects the lines that their change makes untrue |

**Text to start a package with:**

> Build package **XX** of Pip's Sunfair in the repository `taurgis/pips-sunfair`. Check out the branch `develop`; `main` does not hold the plan. Read `AGENTS.md` first, then package XX in `docs/plan.md`, the sections it names, the lines for XX in `docs/lessons.md`, and the reports in `docs/progress/` of the packages it needs. Work only in the files that package owns. Do not open a pull request: push to `develop` with the steps in `AGENTS.md`, and never skip the hook. End your commit messages with the `Co-Authored-By:` line and nothing after it: no `Claude-Session:` line. When your change makes a line in `docs/` untrue, correct it in the same push. Finish with your report in `docs/progress/XX.md`, which goes through the "Done when" list.

**Every package that touches an animal** (V1, V2, PP, T1, EL, R1 to R9, SC, MF, TN2, CR, PK, RA, RS, LO, LO2, GU, SN, TY, LC, ST, WA4 to WA11) also gets the owner's demand in so many words: animals that move like the real ones, and nobody through anybody or anything. Look up first, measure, and look at rows of pictures of the movement.

**Every ride package** (R1 to R9, SC, MF, TN2, CR, EL, T1, SN, TY, LC, ST, WA4 to WA9, WA11) also gets this one: every design starts from the real ride. It begins with its sheet in [`rides/`](rides/README.md) and the measured drawing in it; where the two differ, the drawing leads. It looks at the linked photos when it can reach them, and mends every point under "Faults now". It makes a picture of ours, front and side, beside the drawing and the points of the sheet, and shows it in its conversation. The picture stays out of the repository.

## 2. Foundation (wave 1 and 2)

Every package also owns the tests of its files, in `tests/<same folder>/`, and the messages and CSS of its screens. New texts are written in Dutch and English; TR adds the other fourteen languages. Copied texts keep the languages they have.

### A0 Foundation
**Goal.** Burrow's app without Burrow in it: it builds, tests, deploys and starts, and every module exists, real or as a stub.
**Files.** Everything at the top of the repository, `.github/`, `.githooks/`, `tools/{lint-rules,license}/` and the checking tools, `public/`, `src/main.js`, `src/contracts.js`, `src/contracts/`, `src/app/`, `src/i18n/`, `src/platform/`, `src/shared/{iso,clock,pace,play-time,settings}.js`, `src/ui/base/`, `tests/{tooling,helpers}/`, and a stub in every other folder.
**Read.** [architecture.md](architecture.md), all of it, and "Pushing" in `AGENTS.md`.
**Build.**
1. **First push, as soon as possible:** settings, scripts, lint, hook, workflow and tests of Burrow with the names changed, the folders of architecture.md section 7 and `src/` nearly empty, so that the others can push. Say in the commit message `A0: first push, everybody can push`. **Look at the deploy:** the owner set Pages and the environment for `develop`, and this push proves it.
2. **`npm run quick`:** lint, types, dead code, and the tests that belong to the folders that changed since `origin/develop`; of a test file that takes over ten seconds only a part, unless what it measures changed. Under 60 seconds on a machine of four cores that is busy with something else. The hook runs it. `npm run verify` is everything but the browser and the full `clip`, under two minutes. **On GitHub:** `verify`, the browser tests in three parts, `clip`, `bake --check`, and only when all are green the deploy. One run goes at a time and of those that wait only the newest stays, so a thread looks at the first run that contains its commit. An older version never publishes over a newer one. Documents, `docs/rides/` and `docs/pictures/` start no run.
3. The copies of architecture.md section 9, then take out what belongs to Burrow: its core, levels, hill, goals, coach texts, icons and colours. Save key, manifest with its `id`, page title, base path, colours of the loading screen.
4. The import rules of architecture.md section 7 as tests, with 400 lines and 160 characters; the lint rule against functions that differ between devices in `src/core/`; "only the store touches `localStorage`"; buttons under 44 px; no name of Burrow left in `src/`, `public/` or `index.html`.
5. A stub for every module in the table of architecture.md section 2 that meets its interface. The stub picture draws coloured dots on squares. The stub day sends ten visitors round one ride.
6. **`src/app/game.js` wired for real,** in small files that each belong to one package later: `sun.js` (dragging, running, a new plan), `building.js` (ask, preview, undo), `help.js`, `evening.js`, `follow.js`, `along.js`, `album.js`, `islands.js`, `guests.js`, `coach.js`, `around.js`. With unit tests on stubs. What comes later only takes the place of a stub.
7. README, licence and `THIRD_PARTY_NOTICES.txt` true at the first deploy.

**Done when.** `npm run verify` passes on a clean clone and on GitHub, in the times above, with the numbers in the report. In a browser at 375x667 a ride can be put down, the sun dragged, and the evening reached, on stubs, with a browser test. The app starts without errors with the network off after one visit. The page is live. The report names the commit that was copied, and lists what in it was still open.

### M0 Measuring page
**Goal.** To know what the oldest iPad can do, before much is built on a guess.
**Needs.** A0's first push. **Files.** `measure/`, `tools/measure-page.mjs`, and its line in the build.
**Read.** architecture.md sections 5 and 8, [research/pictures.md](research/pictures.md), [`reference/park/`](reference/park/README.md).
**Build.** A page of its own at `/pips-sunfair/measure/`, outside the app and its offline store, made from the sketch by copying it at build time, not by a second copy in the repository. One large button. About a minute, then one text with large type and a button that copies it. No name of anybody, nothing is sent.
1. Which device: the size of the screen, the browser, what WebGL2 tells about the chip.
2. The full park of the sketch at three zooms, standing still and pushing: pictures a second, slowest of 100, and **each step apart:** shadows, lamps, land, sprites with and without depth for each pixel, enlarging, **and the halo of lamps** ([`reference/themes/`](reference/themes/README.md), its `draw.js`). A step is measured by running it 1, 2 and 4 times in a frame and reading back a pixel, because Safari has no clock for the chip.
3. The ride of the sketch on its three coasters.
4. The new picture format: one sheet turned over on the page and drawn beside the old one. Are the numbers read back exactly what was stored?
5. Memory: the sketch with its ride is about 107 MB; does it stay open? Then 60, 100, 140 MB of pictures, step by step, writing down after each step, so that the text is still there when the page is closed by iOS and opened again.
6. The day: 420 visitors in a worker and on the page. A worker without modules.
7. The notes of the music in `reference/music/`: how long making them takes, with the park running.

**Second round, before D2: the game itself** (`?only=game`), because the first round could only say what the sketch costs. The real painter, park, day and music from `src/`, no copies, in under two minutes: a quiet park and a full island with 420 visitors and twelve live rides, at three zooms, at noon and in the evening; standing still, pushing, the sun dragged. For each: pictures a second, own work and slowest of 100, one picture with the chip, and the live rides with their steps apart as in the first round. Then a new day in the worker and what the page notices of it, laying a coaster and a train under a moving finger, getting on the coaster when RA is there, and the first step of the music. The first question is **our own work for a picture:** the sketch took 4 to 6 ms there, and the game does more for each.
**Done when.** It runs to the end in Chromium and WebKit, on a phone size too, and survives being closed halfway. The report has a table that says, for each number, from where on which line of the ladder in architecture.md section 5 is needed. **The owner has the address with two sentences of what to do.** The package is done without the answer; whoever gets the answer writes it in `research/pictures.md` and says which steps follow, GL's owner first.

### DY The day
**Goal.** A park goes in, a whole day comes out: the same on every device, and never different before a change.
**Needs.** A0's first push, the types. **Files.** `src/core/day/`, `src/worker/`, `src/shared/animals.js`, `tools/{clip,days}/`, `tests/core/day/`.
**Read.** design.md sections 3 and 5, architecture.md section 3, [research/day.md](research/day.md), [`reference/day/`](reference/day/README.md). **And [behaviour.md](behaviour.md) sections 5, 6 and 9 with [`reference/behaviour/`](reference/behaviour/README.md):** newer than `reference/day/`, and where they differ this one leads.
**Build.**
1. **First push: the planner of the reference in small readable files,** behind `planDay` and `DayPlan`, with rides, food and the way home, for the parks of the sketch. So that PK can start.
2. A real line, as in behaviour.md section 5: a place in the yard is reserved, the ride takes the first ones, the others move up, as `steps` in the leg. A stall has four places. A ride that opens or goes.
3. **Nobody ever holds a way that ends on a path** (behaviour.md section 6): who strolls also holds the way on to the gate. This is the ground everything else stands on, so it comes before the rules for choosing. `opens` and `until` for rides, stalls, bins, trees, roofs and paths. Who is on the way to something that goes decides again. What goes leaves only when its yard or tile is empty, and nothing opens on that spot before (`stands`, `lies`).
4. Choosing as a list of rules in a fixed order, each with its `why`; a file for each need: food, drink, toilet, paper, shade that moves, rain with its umbrellas and puddles. `deeds`: what a giant does, whom it cools and who comes to look. `needsOn(day)` of [onboarding.md](onboarding.md). Friends who walk to their stall. Room for `look`, `sit` and `party`.
5. `balloons`, `score`, `litter`, `where` for any moment between two ticks.
6. The worker with its answer in typed arrays, the way without one, a newer question that ends an older one.
7. **`npm run clip`:** what architecture.md section 3 lists, over the full park, twelve parks of the reference and 200 parks thrown together, with something put down, moved or taken away at random ticks. `npm run days`: plays parks by program and prints happy visitors, waiting, rides for each visitor, hearts for each day.

The border holds: nobody outside `core/day/` knows how somebody chooses. **DY makes lines, stalls and walking as behaviour.md has them, and simple rules for choosing. BH then puts in the full rules, needs, characters and friends, and changes nothing below that.**
**Done when.** Every zero in the table of architecture.md section 3 is a zero. The same input gives the same bytes in Node, Chromium and WebKit, for twelve parks. A full park takes under 0.5 s of processor time on the build machine (on the old iPad about 3 s: see architecture.md section 8, "A new day"), and without a worker no step is over 4 ms at the middle and 8 ms at most. `npm test` checks a small part in under 10 s. In a park that a program built well, by `npm run days`, at least 90 of 100 are happy on an ordinary day and 85 on a warm or a rainy one, or the report says which rule explains the difference with the reference.

### BD The land and building
**Goal.** Everything about what stands where, without a picture.
**Needs.** A0's first push. **Files.** `src/core/{world,park}/`, `src/shared/catalog/` (form, and the facts of everything in version 1).
**Read.** design.md sections 3, 4 and 6, architecture.md sections 2, 6 and 9, `site/js/{world,park}.js` of the sketch, the size and seats in every sheet of `rides/`.
**Build.**
1. **First push: the land** of all six areas as data, with room for every giant by the lot in its [sheet](rides/README.md) (the goat 5 by 5, and one tile more depth for elephant, octopus and giraffe than the sketch has), with ids that may not change after D1; `createPark` with rides, stalls, green and paths; the parks of the sketch as test data.
2. The nearest place where it fits, and `can` for the preview: the same answer as `ask`. The way that grows. Yards with their places in a line, in the order of moving up, for at least one and a half rounds, with way in, way out and the strip of path of behaviour.md section 5. Every reason for "no".
3. Undo without limit until the next morning; yesterday's park. Moving, taking away, painting. The theme of a thing, an area and the park, saved and undone like paint; an ask for an area or the park clears the choices under it, and one undo brings them all back. A name it does not know is written back unchanged (architecture.md section 4, "Room for themes"). `dayInput` leaves paint and theme out. Everything put down gets the number of its day (`since`).
4. **Things come along with the sun** (`turnedTo`): everything put down today opens at u at the latest, and what was taken away today is gone from u on. Exactly the rules of design.md section 3.
5. Cart (at forty rides it brings no more), bench, hearts, areas that open, evening and morning. The free island: no cart or bench, every area that exists open.
6. `packPark` and `readPark`: a short text, versioned, with checks for nonsense. A part or kind that this version does not know is skipped in the park and written back when saving (`kept`), so an older version never throws away something newer.
**Done when.** 10,000 random asks and undos on 100 parks: undo gives exactly the earlier state, no two things overlap, every ride and stall can be reached from the gate, no low track over a path. `can` and `ask` always agree. The same park with and without paint and themes gives exactly the same `dayInput`. A full island is under 6 KB of text and comes back the same, also with made-up parts of a later version in it. An ask takes under 4 ms.

### CO Coaster rules
**Goal.** Any line of a child becomes a coaster that could be built and is lovely to ride.
**Needs.** Nothing; pushes after A0's first push. **Files.** `src/core/coaster/`, `tools/coaster/`.
**Read.** [rides/coaster.md](rides/coaster.md), which leads; design.md section 7; `site/js/{coaster,rail-room,ride-time}.js` and `site/ride/{path,clear}.js` of the sketch.
**Build.** From a stroke to a track: smooth, closed, station first. The table of the sheet: lift, drops, bends, bank from speed and radius, roll, track above track, free space, supports with their feet. Going round what stands there. Pulling a hill higher or lower, and everything else follows. The train: one speed, each car at its own place. `low`, `round` and the points as whole numbers. What cannot become a coaster says why (`too-short`), and nearly nothing may end there.
**Done when.** 500 strokes made by a program, long, short, crossing and wrinkled, on empty and full islands: **every one that is given back passes the whole table,** and at most 2 of 100 are refused on an empty and on a half full island (reached: 1 in 125 on a half full one; a full island takes about 1 line in 7). The same stroke gives the same bytes in Node, Chromium and WebKit. A track takes under 50 ms, so it can follow a finger. A tool writes a track from above and from the side as a picture, with every slope that is close to its limit in red.

### AR Art bench
**Goal.** One command turns a 3D model into the pictures of the park and the shapes of the ride.
**Needs.** A0's first push. **Files.** `tools/{bake,pack}/`, `art/`, `src/shared/palette.js`, `tools/gallery.html`.
**Read.** architecture.md section 4, [research/pictures.md](research/pictures.md), `bake/` and `tools/{bake,index-colours}` of the sketch.
**Build.**
1. **First push: every model of the sketch in the new format,** one file for each model, as it is, faults and all, packed in sets. So GL and PK start with a full park, and each ride package later replaces its own.
2. The kit: shapes, colours from the palette, light codes, ink. Live parts that have a shape and no pictures (`live: true`), packed with their set; seats with their way of sitting, **points to hang decoration, the point on the head, and colours with a role** (architecture.md section 4, "Room for themes"), outlines at the height of a visitor, 13 shadows for large things. The bake refuses a point on the ground outside the outline.
3. A rasteriser in Node that gives the same bytes everywhere. Try it first and at most for a quarter of the package; else the browser bake, with only `source` checked on GitHub.
4. `.shape.bin`: the simplified shapes, with limits for each model. The park draws live parts from them, so the middle size keeps legs, ears, eyes and paws: about 200 triangles for a horse, 300 for a visitor.
5. `npm run bake [name]`, `--check`, and a gallery that shows one model large, from four sides, in all its frames, in colour, in grey and as the ride shows it. It counts memory and triangles for each model. A switch shows the points, with a plain ball or string on each, and one shows every role in a loud colour, so that a forgotten one is seen at once.
6. `docs/how-to.md`: how to make a model, in one page.
**Done when.** All sets of the sketch together are at most 42 MB: a check of the format, once. What lasts is the share of each set in architecture.md section 8, with a test. The gallery shows old and new side by side for all models, and the report says what can be seen. `npm run bake` for one model takes under 20 s. `--check` finds one changed number in a model. A new model from nothing to the gallery follows the how-to without a question.

### A2 Sound
**Goal.** Everything you hear except the tunes.
**Needs.** Nothing; pushes after A0's first push. **Files.** `src/audio/` except `music/` and `voices/`, `tools/sound-levels.mjs`, `tools/sounds.html`.
**Read.** design.md section 11, the evening and sound of every sheet in `rides/`, the lines on sound in lessons.md.
**Build.** First push: the copy of Burrow's `src/audio/` with Pip's voice, the reader and the watch over the context, so that MU can start. Then an effect for building (hammering, a path that grows, taking away), balloons, the sun that is dragged (soft, up and down with it), stalls, the bin that eats, hearts, clouds, letters, photo. The park round the place you look at: voices of animals by how many are near, birds in the morning, crickets in the evening, rain, sea at the edge. `around`: each ride's own noise, the nearest few only. `along`: wind and rails with the speed, the clack of the lift.
**Done when.** Every sound has a test for length and peak, and `sound-levels.mjs` puts each within its target. No audio exists before the first tap, and none while muted. A full park with everything round it never makes more than 24 voices at once. `tools/sounds.html` plays everything, so that **the owner can judge the effects by ear.**

### MU Music
**Goal.** Every ride plays its own voice of one song, and a fuller park makes a fuller song.
**Needs.** A2's first push. **Files.** `src/audio/{music,voices}/`, `src/app/around.js`.
**Read.** [`reference/music/`](reference/music/README.md), which led until [MU2](progress/MU2.md) replaced the tunes; design.md section 11.
**Build.** The files of the reference over the engine of A2, with their tests. The door `setVoices`, and the rule which ride has which voice, one line in `voices/<kind>.js`. How near each kind is to the place you look at, from the camera and the plan; a ride that stands still is silent. The place changes only when it has been in the middle for two seconds. When the sun is dragged the music goes soft, never a screech. Notes are made when no finger is on the screen. README and `THIRD_PARTY_NOTICES.txt` name the origin.
**Done when.** All tests of the reference. Music between -21 and -25 LUFS with everything on, in every theme. Notes at most 8 MB in all, and the report says what it costs to go back to 4. Work in Chromium at six times slower beside a full park: no step over 16 ms. No flicker at the border of two areas, in a recorded walk. `tools/sounds.html` lets the owner hear one, three and ten rides.

### S1 Save, settings, islands
**Goal.** Nothing is ever lost, and the settings of the other Pip games.
**Needs.** A0. **Files.** `src/app/{state,merge-saves,preferences,play-time,menus}.js`, `src/platform/`, `src/ui/{settings,prompts}/`.
**Read.** architecture.md section 6, the settings of Burrow.
**Build.** Three islands, each with its free one; yesterday's park; photos in IndexedDB with a limit of 30 an island, and the save that goes on without them; backup, two tabs, sanitising, merging. Settings and grown-ups corner in the same names and order as the series, with calm balloons. A play-time limit that never stops a day halfway.
**Done when.** Two tabs, a full store, no store, nonsense in the store and a save of a later version each have a test, and none loses a park. Three full islands with thirty photos each stay under 300 KB of text. All words at 320x568, 375x667, 667x375 and 1024x768.

### U1 Play screen
**Goal.** Everything on the screen around the park.
**Needs.** A0. **Files.** `src/ui/play/` except `coach.js`, `src/ui/names/`.
**Read.** design.md sections 3, 4, 8, 9 and 10, `PlayUi` in the contract, `site/js/{ui,icons}.js` of the sketch.
**Build.** The arc with the sun: drag, run, pause, what happened as small marks, day and evening. Balloons: a picture, how many, a hand that points off the edge when it is out of view; three at most, two on a phone. The strip with its tabs, what is on the cart, the bench. Undo, Pip as help, his words with read-aloud. The evening card with three letters. The card of a visitor with its book in pictures. Buttons that come when they are first of use. In grey everything reads.
**Done when.** A page of its own shows every state. All eight needs can be told apart in grey at 40 px. Nothing covers the middle of the park at 375x667, and the park keeps at least 60% of the height there. Buttons 52 px, none under 44. Everything works by keyboard and is read out by a screen reader. The arc follows a finger in the same frame.

### H1 Start screen
**Goal.** Start as in the other Pip games, with the park behind it.
**Needs.** A0. **Files.** `src/ui/home/`.
**Build.** Globe, speaker and gear, Pip, the name, one large Play, three islands with a face each. Behind it the park of the last visit in evening light, first as its last picture, then alive when everything is loaded. The first visit: the empty island at sunrise.
**Done when.** It is there within a second on the build machine, before the large pictures are in. At 320x568, 375x667, 667x375 and 1024x768, with a long name. No step over 50 ms at six times slower while it loads.

## 3. The park on the screen (wave 3 to 5)

### GL Drawing
**Goal.** The look that the owner chose, in half the memory, fast enough for an old iPad.
**Needs.** AR's first push. **Files.** `src/render/{gl,sky}/`.
**Read.** architecture.md sections 4, 5, 8 and 10, `draw.js` and `light.js` of the sketch, M0's report and the answer of the iPad when it is there.
**Build.**
1. **First push: the painter of the contract** with sets, still blocks, moving things, shadows, lamps, light for each moment, enlarging. It draws the full park of the sketch, standing still.
2. Three sizes and three qualities. Loading in pieces, dropping, a graphics context that is lost. Every program made behind the start screen.
3. Rows of paint, 256 at most, for what moves, what stands still and the land (`map` with a row for each tile). Picking out, holes for what stands in the way, the wet look. **Little lamps glow:** in the evening every bulb on a string, a ride or the coaster has a small warm halo and lights what is near it, and a lantern is lit from inside. The way is in [`reference/themes/`](reference/themes/README.md) and in [themes.md](themes.md), "The evening": what is a lamp is kept in the drawn park, made soft at a quarter of the size and added. Three drawings and 0.45 MB, however many lamps. `sparks` and `turn` of the contract.
4. **Live rides** (`live`): what moves on a ride, riders too, drawn from shapes in the same pixels (architecture.md section 4, "What moves on a ride"; shaders in [`reference/live/`](reference/live/README.md)). All rides in one drawing, a row of paint for each part, whole pixels, ink between parts, their shadow. The small picture of a ride stays valid, so that far rides can be renewed less often. **Each point of a shape is on the chip once,** with a list of numbers (architecture.md section 8): at most 4 MB for everything that lives.
5. What the iPad asks for, down the ladder, in that order.
**Done when.** **The same park at the same moment, at six moments of the day and three zooms, beside the picture of the sketch:** a mean difference of at most 4 of 255, and what differs has been looked at. Everything together under 75 MB with all sets of the sketch. At most 45 drawings for a standing park in the slowest view, and our own work under 1 ms at six times slower. No step of loading over 16 ms on the build machine. In WebKit as well as Chromium. **A baked and a live figure over each other differ by at most one pixel at the outline;** twelve rides with their riders take 4 drawings and at most 1.5 ms of our own work at six times slower; at most 25 pixels of a ride of 8,000 flicker (`measure.mjs` of the reference).

### LA Land, sea and clouds
**Goal.** The island itself.
**Needs.** The first pushes of GL and BD. **Files.** `src/render/land/`, `art/models/land/`.
**Read.** design.md sections 6 and 11, the land in the sketch.
**Build.** Six kinds of ground with their edges, paths that grow and look worn, sea with waves and foam, the gate with turnstiles, clouds over closed areas with something sticking out, and the moment they blow away. Grass, ground and paths take their colours from a row of the palette, never from the shader. The gate has points to hang decoration. What grows by itself makes way.
**Done when.** **A set of its own, `land`,** for gate, posts, clouds, mountain, arch, lighthouse, big tree and big flower, loaded beside `common`: at most 4.5 MB (architecture.md section 8). Beside the sketch at three zooms, at least as beautiful. In grey a path, a yard and grass can be told apart. A path that grows costs no step over 8 ms. Clouds away in calm motion too. Inside the drawings of GL's budget.

### PK The park moves
**Goal.** The plan on the screen, at any moment, forwards and back.
**Needs.** The first pushes of GL, DY, BD and AR. **Files.** `src/render/{park,crowd,rides/index}`, `src/app/{game,sun}.js`, `src/main.js`.
**Read.** architecture.md sections 1 to 3, `RideShow` and `ParkView` in the contract, `scene.js` of the sketch.
**Build.**
1. **First push, for the first look:** a park of twelve rides from a list, visitors from the plan with the animals of the sketch, rides that turn (**live as soon as GL and R1 have them: the film for the owner must show rides that move smoothly**), the sun that is dragged and runs, a view that can be pushed. It is what `#look` at the end of the address opens, until D1. **With the two films, and a picture beside the sketch** at the same place, moment and zoom, by day and in the evening, so that anything lost of the look that was chosen is seen at once.
2. The real visitors in their seats, as live parts with their own paint and `on`, from the frame in which they land on the seat; the line that moves up; posture and picture for each need; who holds an umbrella, an ice cream, a paper.
3. A new plan takes over without a jump. Putting down, moving and taking away: a cloud of dust, hammering, never a flash.
4. What a finger hits: a body first, with room round it. The ghost, and trees that step aside for it.
5. Balloons at their place. Pushing, zooming, gliding, flying to a balloon; in calm motion a soft change.
**Done when.** 420 visitors: our work 4 ms on average and never over 16 at six times slower, 80 drawings at most, no garbage while the sun is dragged. A test holds what is drawn against the plan for 1,000 moments: everybody at their place, everybody who rides in a seat, no feet that slide more than 0.03 tile a step. After putting something down nobody on the screen moves further than one step. The sun dragged over the whole day in a second shows every frame a right one.

### FI Fingers and building
**Goal.** Putting something down without aiming.
**Needs.** A0, BD's first push. **Files.** `src/input/`, `src/app/building.js`.
**Read.** design.md sections 4 and 10, lessons.md "Fingers and screens".
**Build.** One finger pushes or puts down, two zoom, with a glide that ends soon. The place that will be taken lights up and holds still while a finger trembles. A stroke for a path and a coaster. Long press and second tap for throwing away. Picking up. A marker for the keyboard. Guards for every finger that lands at a wrong moment.
**Done when.** A simulated finger that is up to 24 px off its aim puts down what was lit in all of 2,000 tries. Tap, stroke and pinch are told apart in recorded and made-up tracks. In the browser: every tab, by touch, mouse and keyboard, at both sizes, while the day runs and while a new one is worked out.

### V1 The first visitors
**Goal.** Rabbit and duck, and the form for every animal after them.
**Needs.** AR's first push. **Files.** `art/models/animals/{form,rabbit,duck}.js`, their pictures, `src/render/crowd/looks.js`.
**Read.** [postures.md](postures.md), which leads for what is needed; design.md sections 5 and 11, [research/movement.md](research/movement.md), the animals of the sketch (they are the look that was chosen), `docs/research/animals.md` of Burrow.
**Build.** The figure from all sides, standing, for the owner to see **before** any movement. Then every walk and posture for visitors of version 1 in postures.md. Scarves and hats, so that a hundred rabbits are not one rabbit. The point on the head for every picture, so that a theme can give hats (architecture.md section 4). The same figure as shapes, standing and in each way of sitting: on a ride they are drawn live from it, with their own paint. Pictures of sitting only for benches.
**Done when.** Stills from four sides, a film of walking and one of all postures, and **the owner's yes.** At 16 pixels a tile rabbit and duck are still told apart in grey. Feet stand still on the ground, with a test. Each posture is told by its shape. All six animals together will fit in 8 MB, by what these two take.

### V2 Four more visitors
**Needs.** V1 with the owner's yes. **Files.** `art/models/animals/{hedgehog,penguin,mouse,mole}.js` and their pictures.
**Build.** As V1, each with its own rhythm: short steps, a waddle with the head still, quick little steps, a heavy trot. **Done when.** As V1, and six in a row in grey can be told apart at every size. All six at most 8 MB.

### PP Pip in his park
**Needs.** V1 with the owner's yes. **Files.** `art/models/pip.js`, `src/render/pip/`, `src/app/help.js`.
**Build.** **First two stills for the owner: Pip as in the other games, and the new fox of Burrow** ([`src/render/pip/`](https://github.com/taurgis/pips-burrow/tree/develop/src/render/pip)); the coordinator asks which. Then: he walks through the park by the same ways as everybody, waves at the gate, points, builds, sits in the first car, tends the bins. Found at once when zoomed out: his colour, his scarf, a small flag. His head finely finished for the ride, where it comes very near ([rides/pip-in-the-car.md](rides/pip-in-the-car.md)). The three steps of help.
**Done when.** The owner's choice stands in the report. A film. His pictures in a set of their own, `pip`, at most 2 MB. Nobody passes through him: he is in `clip`. At the smallest zoom somebody finds him within a second on ten pictures. `help` always gives a step that is possible, on 200 parks.

### T1 Stalls, friends and small things
**Needs.** AR's and V1's first push. **Files.** `art/models/things/{icecream,chips,drinks,toilet,bin,bench,parasol,shelter,lamp,carried}.js` with pictures, facts, names and voices of each; `src/render/crowd/friends.js`.
**Read.** [rides/stalls.md](rides/stalls.md).
**Build.** Every point of the sheet. Friends of Pip behind the counter, who scoop, bend and hand over in two seconds, with the postures for friends and staff in [postures.md](postures.md). A shutter. What visitors carry: ice cream, chips, cup, paper, umbrella. A bin that eats. Bench, parasol and shelter that differ by shape.
**Done when.** The "Done when" of the sheet: all stalls in grey beside each other can be told apart, and the smallest visitor looks over each counter. Somebody who buys takes it over in the picture. In a ride past them no side is empty. Every stall and lamp has its points and roles for themes; a friend has the point on the head.

### T2 Green and decoration
**Needs.** AR's first push. **Files.** `art/models/green/`, `art/models/decor/`, their facts and names.
**Build.** Trees of meadow and garden, bushes, flowers in many colours, fences, flags, lamps, a fountain, balloons on a string, a bandstand. Some move a little in the wind on the graphics chip. **Joined for each block in the ride.** Painting: rows of colours for flags, tents, cars and roofs, by role. Trees, lamps, fences and the bandstand have points to hang decoration (architecture.md section 4, "Room for themes").
**Done when.** At least 25 things to put down. A garden of 200 of them stays in the drawings of the park, and in the ride within 20 drawings. In grey shade givers can be told from what gives none.

### R1 Carousel, and the form for rides
**Goal.** One ride completely, and the way in which every other one is made.
**Needs.** AR's first push. **Files.** `src/render/rides/{form,carousel}.js`, `art/models/rides/{form,carousel}.js`, its pictures, facts, name and noise; `tools/ride-sheet.mjs`.
**Read.** [rides/README.md](rides/README.md) and [rides/carousel.md](rides/carousel.md), research/movement.md.
**Build.** The form first, and push it: still part and live parts, seats, **each seat a part of its own on a mounting point, so that a later ride of the child's own can put a swan on another movement** ([lasting.md](lasting.md) section 4), points to hang decoration and colours with a role (architecture.md section 4, "Room for themes"), soft start and stop, the tick of the day beside the time in the round (`t`, for a later ride that looks at the hour), booth, fence, step, entrance and exit; the friend in the booth. A tool that puts our ride on one page: from four sides, a row of pictures of a round, one from a seat, and the drawing and points of the sheet beside it. Then the carousel, by its sheet.
**Done when.** The page of the tool, with a yes or a reason at **every** point of the sheet, and all faults mended. Eight seats, eight visitors, sitting astride with a paw on the pole; rider and pole do not cut each other, measured on the shapes. Movement in both the park and the ride from the same numbers. **It moves smoothly:** a test for all rides that takes `parts()` 60 times a second through a whole round: at full speed no two moments the same, no jump, no step in the turn. A film at 60 pictures a second. At most 1 MB of pictures and 4,500 triangles at normal zoom with all riders. `docs/how-to.md` has a page on making a ride.

### R2 to R6 The other rides
**Needs.** R1's first push. **Files.** As R1, for one ride each. Five packages that can run at the same time.

| | Ride | Sheet | What asks most care | Also done when |
| --- | --- | --- | --- | --- |
| **R2** | Caterpillar train | [sheet](rides/caterpillar-train.md) | Rails at one distance, wagons that turn one after the other, the wave from tail to head | A lap in pictures: all wagons on the rails |
| **R3** | Teacups | [sheet](rides/teacups.md) | The floor carries the cups; each cup its own speed | A mark on the floor stays under the same cup |
| **R4** | Sunflower wheel | [sheet](rides/sunflower-wheel.md) | Two rings, gondolas that hang and swing out, boarding at the bottom | From the side every gondola hangs between two rings; `clip` with the legs in it |
| **R5** | Swan pond | [sheet](rides/swan-pond.md) | Sitting in the boat, a bean-shaped way, wake and ripples, a landing stage | From behind and above you look into the boat |
| **R6** | Giraffe slide | [sheet](rides/giraffe-slide.md) | Stairs, platform and slide; one after the other. The round becomes 28 ticks | One visitor from stairs to yard, always touching something |

**Done when,** for each: as R1, with its own sheet, the test for smooth movement, a film, and at most 1 MB of pictures, 1.5 for R5 and R6. The wheel (R4) may have 5,400 triangles at normal zoom: its twelve riders alone cost 3,768.

### SC The Sun Clock, and gifts
**Goal.** The ride that belongs to this game: turn the sun, and the animals of the hours run out and back in.
**Needs.** R1's and V1's first push. **Files.** As R1, for `sun-clock`, and `art/models/rides/hours/` with a file for each few animals. **For gifts:** the lines about `once` in `src/core/park/`, `src/app/building-find.js` and `src/ui/play/dock.js`, with their tests.
**Read.** [rides/sun-clock.md](rides/sun-clock.md), [`reference/shows/`](reference/shows/README.md), [onboarding.md](onboarding.md) section 3.
**Build.**
1. **First push, gifts:** a ride with `once` comes into `known` on its own morning (a small list: Sun Clock day 3; Moonflower the first morning after the garden opened, from day 4 on; never two on one morning), not with its area. It costs nothing on the cart and gives nothing back to it. In the strip it stands in front with a bow, without the number of the cart, also when the cart is empty, and is gone while it stands in the park. It brings two friends as every ride does. A park saved before this gets its gifts on the next morning. On the free island both are there from the start.
2. The clock by its sheet: tree and house as a picture; cabins, ropes, pendulum, hand, bird, doors and animals live. Everything but the cabins follows the tick of the day, with or without riders.
3. Thirteen animals, each moving as the real one does: look them up. Simple shapes, about 250 triangles each at the middle size. Only one is there at a time.
4. The chime: six notes of the meadow's tune, then the little bird; silent while the sun is dragged.
**Done when.** As R2 to R6, with its own sheet, and: a film of the thirteen hours, forward and back; the thirteen beside each other in grey, each known without its name. Roof and cabins inside the lot at every height. At most 0.8 MB of pictures. For gifts: 1,000 random days with asks, undos, moving, removing and saving; never two of a kind, the cart never wrong.

### MF The Moonflower
**Goal.** The evening of the park gets a middle.
**Needs.** R1's and V1's first push. For the last part GL's live rides. **Files.** As R1, for `moonflower`, and `art/models/rides/moth.js`.
**Read.** [rides/moonflower.md](rides/moonflower.md), [`reference/shows/`](reference/shows/README.md), architecture.md section 4, "What moves on a ride".
**Build.** By its sheet: cup and bridge as a picture; disc, leaves, heart, petals and moth live. **First the petals, shown to the coordinator before the rest:** three or four stiff pieces each, joined with `joins`, from bud to open. Stiff pieces cannot follow every bend of the sketch, so look at the closed bud and at the first crack from all sides. Show both ways of the sheet to stay inside the lot, with riders in their seats and a line in front; the clip test decides what is possible. By day a calm turn with the moth asleep under the bridge. In the evening the whole show. Her light by a row of paint and `glows`. Fireflies as `sparks`. How a hawkmoth hovers and how its wings beat: look it up.
**Done when.** As R2 to R6, with its own sheet, but with 14,500 triangles close by, 6,000 at normal zoom, 800 far out for the flower itself (its riders come on top, as with every ride), and at most 0.5 MB of pictures. No hole in the bud, no petal through a petal, a visitor or the lot's edge, at 60 moments a second of a whole round, measured on the shapes. The light never grows by more than 20% in a third of a second. `npm run days` on 50 parks with the flower: how many of the 18 seats are taken in the evening round. If it is under nine in more than one park in five, tell BH: visitors may like her more from tick 1000 on. A film of an evening round, and one of the day.

### CR The coaster on the screen
**Needs.** CO, the first pushes of R1 and PK. **Files.** `src/render/track/`, `src/render/rides/coaster.js`, `art/models/rides/{station,car}.js`, their pictures, facts, name and noise.
**Read.** [rides/coaster.md](rides/coaster.md), design.md section 7.
**Build.** Drops of at most 40 degrees by CO, and a car as a live part with its exact turn, slope and lean, so that the wheels stand on the rail in both views. Rails, ties, spine, supports, chain and brakes as shapes that take the same light, with their shadow. The station as in the sheet: raised, on a deck with two stairs, two platforms, gates and roof, in two directions as pictures, and `tall` of the ride becomes 2.8. Supports from `supportsOf`, also the portals. Cars have no pictures any more. Together at most 2 MB. A train of six cars that follows the slope and leans with the track, in the park and in the ride. The stroke of the finger that becomes a track while drawing; hills that can be pulled.
**Done when.** Every point of the sheet, with a row of pictures over the top of the lift. Wheels on the rail, measured. Three coasters cost at most 12 drawings. The track follows a finger without a step over 16 ms at six times slower.

### TN2 The train on the screen
**Goal.** The whistling kettle goes through the park of the child, on rails that lie where the finger went.
**Needs.** The first pushes of TN1 and PK. The models can start before that. **Files.** `src/render/trains/`, `art/models/train/`, `src/app/rails.js`, its pictures (set `train`), name, noise and texts; in turn the lines for the rails in `src/app/building*.js` (CR has the same gesture: whoever is first makes it for both).
**Read.** [rides/park-train.md](rides/park-train.md) with its drawing; [`reference/train/`](reference/train/README.md); architecture.md section 4, "What moves on a ride" and "Room for themes".
**Build.**
1. **First the kettle and one basket, standing, from four sides, for the coordinator.** Then wheels and rods that turn as far as it goes, the lid, the mouse who drives, baskets that each turn on their own wheels, riders with their own paint and `on`. All of it live, with points to hang decoration and colours with a role.
2. Rails, sleepers, bridge, planks, platform and barriers, given once and only again when they change. **One name of `lines` for the rails of all trains,** at most 64 triangles a tile. Lamps on the platform, in each basket and ahead of the engine; steam that stays where it came out.
3. The finger: the rails lie there as a ghost while it draws, and letting go gives just that. A tap on the train: a bell to push for each stop, and buttons to ride along and to take away. In the strip beside the coaster. Everything by keyboard too.
4. The whistle of a kettle, the rattle over planks and the bell of a stop, by the engine of A2; silent while the sun is dragged.
**Done when.** Points 3, 6, 7 and 8 of the sheet. Every wheel on the rail in every bend, measured. The movement test of R1 for the train, at every place of a loop. What is drawn against the plan at 1,000 moments: everybody in their seat, nobody in the train or a barrier. Three trains cost at most 6 drawings and no step over 8 ms at six times slower. `clip` with the real outlines. A film: drawing, a stop, a crossing, the evening. Pictures at phone and tablet size, and in grey.

### EL The elephant
**Needs.** R1's first push. **Files.** `art/models/giants/elephant.js`, `src/render/giants/`, her facts, name, voice and trick.
**Read.** [rides/elephant.md](rides/elephant.md), research/movement.md, the elephant of the sketch.
**Build.** Asleep under her cloud: breathing, an ear. Waking slowly, as a real one does, for the moment the clouds go. As a ride: basket with railing, stairs, fourteen seats. Her trick: spraying water; it stays cool round her. Head, ears, trunk and tail apart from the body, as live parts where they turn or bend, so that it costs less and **moves smoothly by the rule of architecture.md section 4:** no point more than 2 pixels between two pictures.
**Done when.** Her sheet. Film of waking, and in calm motion. Asleep at most 1 MB, awake 2 (the sketch took about 16 in the old way): the body that stands still is a picture, what moves is live. The trick is in the day as `deeds`, and passes all checks of DY.

### WE Weather and evening
**Goal.** Weather and evening on the screen. What they do to visitors is in DY.
**Needs.** The first pushes of GL and PK. **Files.** `src/render/sky/` except `light.js`, which is GL's.
**Build.** Warm air; a shower that can be seen coming on the arc and over the sea; umbrellas, puddles that ducks and penguins like; wet that is darker and shinier; lamps one after the other; a small fireworks, whose sparks fly out, stand still for a moment, fall and fade, as in [`reference/themes/`](reference/themes/README.md), and which follows from the tick, so that the sun can go back through it; hearts that drift.
**Done when.** What a child sees of rain, shade and puddles is where the plan has it, with a test. Inside GL's and PK's budgets on a rainy evening, the heaviest moment. In calm motion too. No flash: nothing gets brighter by more than 20% within a third of a second over a quarter of the picture. A film from morning to night.

### TN1 Rails, and the train in the day
**Goal.** One stroke of a finger becomes a small railway, and visitors take the train without anybody ever being in its way.
**Needs.** BD done. For step 4 also DY done. **Files.** `src/core/train/`, `src/core/day/trains.js`, `tools/train/`. For trains only, in small commits: `src/core/park/`, `src/core/coaster/site.js` when CO is done, and the lines of `src/core/day/` that call `trains.js`. Who works in the same file is told first.
**Read.** [rides/park-train.md](rides/park-train.md), which leads; [`reference/train/`](reference/train/README.md); architecture.md section 3; `Train`, `TrainDay`, `trying` and the asks `train` and `stop` in the contract.
**Build.**
1. **First push, so that TN2 can draw:** `readTrain` and `trainAt`, with three railways from a list: a loop, a line, and one with crossings and a bridge. Lengths by `Math.sqrt`, nothing that differs between devices.
2. From a stroke to rails, stops and paths, **in steps of at most 4 ms**, so that the ghost follows the finger. A stroke from rail to rail changes that piece, and a stop is pushed along the rails. What does not fit says where.
3. In the park: `ask`, `can`, `trying` and undo; saved under `L`; removing; at most three; from day 8 on, and on the free island from the start. Everything under "In the game" of the sheet: paths that cross later, rides that keep off, a coaster above.
4. In the day: the timetable, crossings reserved, three lanes on the platform, a place on the path before somebody gets off. Who takes it: mostly the shy ones, for the view; as a way only when it is faster. As one rule in the order of BH, with its own `why`. Trains in the random parks of `npm run clip` and `npm run days`.
**Done when.** Points 1 to 5 of the sheet, and: 2,000 strokes on empty and full islands, each railway that is given back keeps every rule of the sheet, and the same stroke gives the same bytes in Node, Chromium and WebKit. 1,000 random days with trains laid, changed and taken away between other asks, with undo and saving: nothing on the rails, no park lost. **A park without a train gives byte for byte the day of before.** With a train a new day still stays within 0.5 s on the build machine at six times slower. A train is at most 200 characters in the save.

### BH How guests and staff behave
**Goal.** Visitors who look alive, and choose in a way that a child can follow.
**Needs.** DY. **Files.** `src/core/day/` after DY.
**Read.** [behaviour.md](behaviour.md), [research/behaviour.md](research/behaviour.md), [`reference/behaviour/`](reference/behaviour/README.md) with its traps, [postures.md](postures.md).
**Build.** Sections 2, 3, 4 and 7 for version 1: the list of rules with its numbers in one file, needs in three steps, kinds with their nerve, benches and strolling, who turns round at once for a new ride, friends at stalls and rides, and one free tool, the broom. A balloon counts from 4 visitors, or 1 in 60. Room for `party` and `wish`, which GU and version 2 fill. Nothing outside the folder changes.
**Done when.** Every limit of behaviour.md section 9, on our own parks, **and every check of DY, unchanged.** Every walk has one `why`. Friends change the happy visitors by chance only. What was not in the study: friends who walk to their stall in the morning, coasters, shade that moves. `npm run days` before and after, in the report. A film at one place for five minutes of a day, looked at with the question: do they do something that nobody understands?

### ON The first days
**Goal.** A child of 7 plays the first day without an explanation.
**Needs.** U1, FI, PK's first push. **Files.** `src/shared/first-days.js`, `src/ui/play/coach.js`, `src/app/{evening,coach}.js`, their messages.
**Read.** [onboarding.md](onboarding.md), which leads.
**Build.** Days 1 to 7, Pip's lines, the hand, buttons that come when they are first of use, the evening and the next morning.
**Done when.** Program children play day one, by touch at 375x667 and 1024x768: one who follows the hand, one who taps everywhere, one who never touches the balloon, one who drags the sun at once. Each reaches the evening, and no line comes twice or at a wrong moment. On day one exactly one balloon comes, in 50 different first parks. With the sound off and all words hidden, the pictures still tell what to do; the report shows them.

### D1 Day one online
**Goal.** The owner gives it to a child.
**Needs.** A2, H1, LA, MU, ON, PP, R1, S1, T1, V1. Stand-ins of the sketch where a later package is still at work. **Files.** The shared files, `tests/e2e/`, `docs/playtest.md`, `docs/how-to.md`.
**Build.** Everything connected; sounds and hooks all called; the start of a visit without a stutter; offline after one visit; updates only while hidden; the sheet for the child test. The numbers of the budget for a real first day, in a test.
**Done when.** A first and second day can be played at the live address, in Chromium and WebKit, with the network off after one visit. Closing at any moment and coming back loses nothing. Everything in architecture.md section 8, measured, with what is over it named. **The owner has the address and the sheet,** and is asked to open the page once on the oldest iPad; nobody waits for that. All films of this day in the report's conversation.

## 4. The first week (wave 7 to 9)

### FO Following and the album
**Needs.** D1. **Files.** `src/app/{follow,album}.js`, `src/ui/album/`, its part of the play screen.
**Build.** Walking along with somebody all day, with its book; trees that step aside; the camera; the album; back to a moment, also in the park as it was then, with a clear way home to today. Photos from an older set of rules.
**Done when.** From a photo in a park that has changed since, the picture is the same as when it was taken, weather and theme too, for 50 photos on random parks. Coming back changes nothing of today. Following survives a change of the plan: the same animal, one step at most.

### RA Riding along
**Needs.** CR, PK, V1. **Files.** `src/render/along/`, `src/app/along.js`, `tools/ride-room.mjs`.
**Read.** architecture.md sections 6 and 8, research/pictures.md, [rides/pip-in-the-car.md](rides/pip-in-the-car.md), `site/ride/` of the sketch, which works.
**Build.** The ride of the sketch in small files, from the shapes of AR. Where the eyes are is one function of the tick that the track gives, so that later another seat than that of a coaster can give it. The way to fewer drawings is in research/pictures.md: plants and stalls joined, visitors of one distance in one drawing, shadows near by only. Everything is prepared while the train is followed, spread over frames, so that getting on has no slow one. Everything that moves in the park moves here too, the giants as well. **Pip in the front car is alive,** as in pip-in-the-car.md. Going uphill his head may not fill the view. **The car leans with the track; the horizon stays level.** Giants keep their round shape at the change. Evening, lamps, rain, fireworks. Looking round. Sound with the speed. Getting off at any moment. Calm: seven views with a veil.
What looks east, north or west stands turned that many quarters in the ride too ([turning.md](turning.md) section 2), as soon as TU has pushed. When VW is there, the dive begins from the side that is seen, and getting off ends there.
**Done when.** `ride-room` finds nothing that touches the car or the eyes, on 100 tracks of CO's program in full parks, for the whole ride, Pip's raised paws included. No step over 50 ms at six times slower on getting on. At most 60 drawings and 45,000 triangles in the middle, with shadows. Pip covers at most a quarter of the picture at any moment, on those 100 tracks. The giants at the change, from close by, beside the pixel park. The two pictures at the change differ by at most 12 of 255 on average, there and back, by day, evening and rain. The picture never tilts and turns at most 45 degrees a second. 20 MB at most, all given back afterwards. **A film for the owner, who has not judged the ride yet.** The numbers of M0 for the ride again, on the real thing.

### RS Riding along from a seat
**Goal.** Sitting in the Moonflower while she opens, in a pine cone when the animal of the hour walks past, and in the front basket of the train.
**Needs.** RA, SC, MF, TN2, VW. **Files.** In turn `src/render/along/`, `src/app/along.js`; `src/render/along/veins.js`.
**Read.** The three sheets, "Riding along"; RA's report; `ride-rail.js` of [`reference/train/`](reference/train/README.md).
**Build.** The eyes follow `carry` of the ride instead of a track, next to a real visitor who has that seat. Getting on waits for the next round, or asks the sun to go there. The bud from the inside: deep purple above, warm below, veins of light that climb the petals (about 3,000 triangles, only while it is shut), fireflies between the faces, then the sky through the first crack. **The disc leans, the horizon stays level.** Built for any ride with `carry`, so that wheel and boat can follow when children ask for it. **In the train** the child sits on the back bench of the front basket, with Pip on the bench ahead who points at what comes by, and looks half sideways to the inside of the park.
**Done when.** RA's budgets and its test at the change, for all three. `ride-room` finds nothing that touches the basket or the eyes on 100 railways of TN1's program: tree, platform, sign, barrier or the rails of a coaster above. The picture turns at most 45 degrees a second: disc and leaf turn together, so measure the sum. The eyes never in or behind a petal, a rope or a neighbour. The moth passes over the head and never through the picture. The round cross is there all the time, and brings the child back within a second to the same moment. Calm: views with a veil; the train starts without a dive. A film of each.

### FR The free island
**Needs.** D1, H1. **Files.** `src/app/islands.js`, its part of H1's screen.
**Build.** A second island for each park, without cart or bench, every area that exists open from the start (the clouds over later areas stay, with their giants asleep, as `newState('free')` has it); balloons off until they are turned on; changing between the two. **Done when.** Forty rides, three trains, 400 things and 420 visitors stay in every budget. Neither island ever changes the other.

### GU Three regular guests
**Needs.** D1, BH. **Files.** `src/core/wishes/`, `src/core/day/guests.js`, `src/app/guests.js`, `src/ui/guest/`, what they wear in `art/models/animals/`.
**Read.** design.md section 8, [behaviour.md](behaviour.md) section 4 with its field `wish`.
**Build.** The shy rabbit, the mouse in the raincoat, the old mole, three wishes each. They come as visitors like everybody, and like certain things better. A wish is checked by the plan. A wave at the gate; a book; when it comes true a photo, and now and then a colour.
**Done when.** Each of the nine wishes comes true in a park where a program tries to grant it within ten changes, in 20 parks out of 20, and is seldom true by itself (the report says how often). In the study the mouse's wish came true by itself in 9 of 12 parks, so her wheel has to stand near the sea; and one mole of four could not get enough shade. A guest never stands in the way of a test of DY.

### SE Small secrets
**Goal.** Six things that a child finds by accident.
**Needs.** D1. **Files.** `src/core/day/passers.js`, `src/render/secrets/`, `art/models/secrets/`, `tools/secrets/`.
**Read.** [lasting.md](lasting.md), the rules and section 1.
**Build.** The owl in an old tree, the ducklings that cross in a row, the fireflies, and three of your own, shown to the coordinator as one line each before you make them. Each follows from the park and the tick alone. **Who walks on a path reserves its places in the day like everybody.** The real animal first, as always. No word, no list, no sound that calls.
**Done when.** A program plays a hundred parks for thirty days and prints when each secret can first happen: spread, never two new ones on the same day in more than one park in ten, and each in at least 80 of the 100. All checks of DY with the ducklings in it. With the sun back and forth a secret is the same each time. A film of each. At most 1 MB together, in a set `secrets`.

### TH1 Themes, and Christmas
**Goal.** One ride, an area or the whole park dressed for a feast, with one tap.
**Needs.** GL, LA and T2 done; the first pushes of BD, PK, R1, T1 and U1. **Files.** `src/shared/themes/`, `art/models/themes/christmas.js`, `src/render/themes/`, `src/ui/play/themes.js`, `src/app/dressing.js`; in turn `src/render/gl/` and `light.js`.
**Read.** [themes.md](themes.md), architecture.md section 4, "Room for themes".
**Build.** The button "Feest" with its row of themes and "without"; dressing a thing, an area, the park. Rows of colours. The list of small pieces that hang on the points, cut in blocks like the land. Snow that falls on what faces up, in the shader. What falls through the air, the colour of lamps, the shape of the fireworks. **All of it is tried and looked at in [`reference/themes/`](reference/themes/README.md).** Then Christmas complete: rides, stalls, green, land, gate, giants, the great piece in the middle, visitors with hats, Pip.
**Done when.** A park with every ride and thing of that moment is dressed **without one line in the files of a ride or thing.** The day is byte for byte the same with and without. At most five drawings more, whatever the number of rides, and at most 0.5 MB for the theme, in a set called `theme-<name>`. Changing takes no step over 16 ms at six times slower. Stripes, paths and needs stay readable in grey. Pictures by day and in the evening, of one ride, one area and the whole park. In calm motion nothing falls.

### TH2 Chinese New Year and Halloween
**Needs.** TH1. **Files.** `art/models/themes/{lunar,halloween}.js`, `src/shared/themes/{lunar,halloween}.js`.
**Read.** themes.md, section 3 with its rules for a feast that belongs to people.
**Build.** Only pieces, rows and numbers. If it needs a change in TH1's code, tell TH1.
**Done when.** As TH1, for each. In grey the three are told apart by shape. Three themes at once in one park stay in the budget of memory. The list of what somebody who celebrates Chinese New Year should look at is in the report.

### TH3 Themes in the ride, and their voices
**Needs.** TH1, RA, MU, RS. **Files.** In turn `src/render/along/` and `src/audio/`.
**Build.** The colour rows on the shapes of the ride; strings and pieces joined for each block; hats; falling snow, blossom and leaves; Pip in the front car dressed too. The music of the feasts, by themes.md section 7: no existing carol, nothing that makes a joke of somebody's music.
**Done when.** The two pictures at the change differ by at most 12 of 255 in each theme. `ride-room` finds nothing on 100 tracks in dressed parks. RA's limit of drawings with at most five more. Films with sound of each theme.

### BR Icon and name
**Needs.** D1. **Files.** `tools/brand/`, `public/icons/`, the pictures of the install window and the README.
**Build.** Three to five icons for the owner to choose from, with Pip, on a ground that no other Pip game has (taken: `#173f45 #8fd0c2 #353c82 #1d6f91 #c6e9fb #ffc53d`). The name in the letters of the series with something of its own. The tool from Burrow. **Done when.** The owner chose. Readable at 40 px and in grey. Everything made by one command.

### TU Turning and moving
**Goal.** A stall or ride turns to the path by itself. Who taps it can turn it, move it and take it away.
**Needs.** D1, FI, PK, T1; BH's work in `src/core/day/` pushed. **Files.** `src/shared/catalog/facing.js`, `src/app/building-{pick,light,friend,scrap}.js` (new), `src/input/`, and in turn the lines about `face` in the shared files: `src/core/park/`, `src/core/day/{yard,stalls,rides,serve,where,sim,pip,around}.js`, `src/app/{building*,game,sun,noises,around}.js`, `src/render/{gl,park,crowd,land,sky,themes}/`, `tools/clip/`, with their tests. **CR, TN2, GL and TH2 may be working in some of these:** ask first who has them, push the contract and `core/` as one step and the drawing as another, and do it within a day.
**Read.** [turning.md](turning.md), which leads, [research/turning.md](research/turning.md), design.md section 4, lessons.md "Fingers and screens" and "Own to this game", FI's and PK's reports.
**Begin with the prototype.** The branch `claude/project-thread-3sjud5` of this repository holds one that works in the real game: rules, day, light, buttons. It was made on `develop` at a693f56 and it has passed the tests, `clip` and the lint of that moment, but not `e2e`. Take it over file by file onto the newest `develop`; do not merge it.
**Build.**
1. **The contract,** in a commit of its own that names DY, BD, PK, GL, FI, RA, RS, TH1.
2. **The rules:** four ways to look, each a quarter turn on, south and east first when a path lies there ([turning.md](turning.md) section 2), the place that finds the path (section 3 of turning.md, also the tree that hides a counter), `grew`, and the save with a list of its own for what does not look south.
3. **The day:** the yard and the stall in all four ways, and the ground that is free only when the last one is out.
4. **The picture, after VW's first push:** give `face` to the painter for still pictures, live parts, riders, friends, shadows, ghost, lamps, noises, and hats and strings of a theme. **Nothing is mirrored and nothing is baked for it:** VW makes the other sides, so the mirror bit and the extra light rows of the prototype are not taken over.
5. **The fingers:** choose, three buttons, carry what is chosen, `R`, the sun that hastens (`building-pick.js`, and `building.js` in smaller files). **New since the prototype,** all in section 1 and 3 of turning.md: the buttons that stay with the thing, Take away that stands apart, Undo that lights up, the row that closes on a phone, and Turn that shifts two tiles at most. Words in Dutch and English. The hand of the coach (`coach-gestures.js`) and Pip's words about moving go along with it.
6. The tests in `tests/app/building.test.js` that described picking up with one tap and the bin after a long press say the new way in the prototype, and check no less. The browser tests still have to follow.
**Done when.**
- 10,000 asks and undos in all four ways: `can` and `ask` agree, no overlap, Undo exact. Turning four times brings everything back, tile for tile, also the path.
- 200 old parks come back letter for letter. 200 new ones with things turned, read and written by the version on `main` or `develop` before this package, come back whole.
- `npm run clip`, all parts, with half of the moves made on the spot: all zeros. Nobody stands in the yard of something that has gone for more than 150 ticks, in 200 parks.
- 2,000 fingers up to 24 px off their aim: what was lit is what came, also its way. In 40 parks each stall within three tiles of a path has its path straight ahead or beside its front, and none grows a path of more than one tile there.
- Every ride and stall in all four ways, by day, at dusk, in the evening, under snow and in each theme, looked at beside each other: the light comes from the same side, nothing is inside out. No more drawings than before, `can` under 4 ms.
- By touch, mouse and keyboard at 375x667 and 1024x768: choose, turn, carry, move, take away, undo, for a stall, a ride in use and a tree. The buttons cover neither Undo nor the strip, and are never more than 24 px from what is chosen: measured for every kind at 30 places on the screen, also in its corners. In grey, and in calm motion.
- **To show:** a film of a stall that is carried past two paths and turns by itself, and one of a full carousel that is turned.

### VW Four sides, and turning the view
**Goal.** A ride or stall that looks to any side is drawn right, and two fingers, a button or a key turn the park in quarters.
**Needs.** GL, CR and TN2 done; TU's first push. **Files.** `src/render/gl/{turned,prints}.js`, `src/app/look-round.js` (new); in turn `src/render/gl/`, `src/render/land/{index,clouds}.js`, `src/render/park/{index,view,hit}.js`, `src/render/sky/`, `src/render/crowd/friends.js`, `src/app/{camera,flight,evening,rails-honour,around,game}.js`, `src/input/`, `src/ui/play/`, `tools/bake/` for the shapes of small frames. TU is at work in some of these: tell each other first.
**Read.** [view.md](view.md), which leads; [research/turning.md](research/turning.md), "Turning the view"; [turning.md](turning.md) section 2; architecture.md sections 4, 5 and 8; the reports of GL, TU and M0.
**Begin with the prototype,** on the branch `claude/project-thread-3sjud5`. It works in the real game, but stands on an older `develop` and on the first, two-way prototype of TU, and it never ran `e2e`, `clip` or `verify`. Take it over file by file, do not merge, and leave out the mirror bit and the light rows for it.
**Build,** each step a push of its own.
1. **First push, because TU waits for it: four sides seen from the front.** In the contract, optional and in a commit of its own that names GL, LA, PK, FI, U1, TU, RA: `face` for what the painter puts down, and `Painter.look`, `side`, `seen`, `back`, `FingerCallbacks.onTwist`, `PlayCallbacks.onSide`, `PlayUi.side`. The pictures of sides 1 to 3 made on the device from the shapes, only what is on the screen, spread over frames. No new baked pictures.
2. **The view in quarters:** side (face + view) mod 4, everything that is built drawn live while it turns, clouds that keep off.
3. **The bake:** shapes for the small frames over a stall, the doors of the toilet, the drops of the shelter, the fence of the Moonflower, and the elephant asleep.
4. **What still thinks in side 0,** the whole table in view.md section 3: fireworks, rainbow, dust, sound left and right, what a finger finds, room for giants' heads, serving friends, the side that a photo keeps, the hand of the coach.
5. **Fingers, button, keys.** The button in both hands' layouts and on a phone on its side, its label in every language the game has. **On day one of the own park it is not there,** unless the view is turned: that day has enough that is new. No day teaches it.
6. **Memory:** the shares of architecture.md section 8. The picture of live rides and that of the turn are never there together, and a phone turns with a smaller one.
**Done when.**
- From the front, with everything facing south, the picture is the same as before pixel for pixel, with the clock held still, by day, at dusk and in the evening.
- Every ride, stall and thing in 4 faces by 4 views, looked at in rows, by day and in the evening, in snow and in each theme: the four of one sum are the same picture, light comes from the same side of the island, and who stands before whom is right. A baked and a made picture of side 0 beside each other: nobody can tell which is which.
- By real touches at 375x667 and 1024x768: 0.9 rad turns one side, 0.12 rad does nothing, a pinch with 0.15 rad only zooms, and what lay between the fingers lies there still, to 2 pixels. Button and keys do the same. In calm motion a fade and no turning.
- 2,000 taps in each view: what was lit is what came. In no frame of a turn in the fullest park is anything blank or missing, and no step of ours takes over 50 ms at twelve times slower.
- Memory of the fullest park in every view and during a turn within its shares, by the painter's own count. At most 60 drawings a frame. A lost graphics context comes back in the view that it had.
- **The day, the save and the tiles know nothing of the view:** the same park gives the same bytes in every view. `e2e` and `clip` are green.
- The measuring page (M0) turns the view, so that the old iPad says whether a turn stays above 25 pictures a second and the page stays open. If not: calm motion's fade for that device, not less of the park.
- **To show:** a film of a park with a stall that is turned all the way round, by day and in the evening, and one on a phone.
- For the child test of D2: turn the park twice, then "where is your ice cream stall?" and "how do you get back?"

### LO Pieces of real coasters in the line
**Goal.** What a child draws in its line becomes a piece of a real coaster: a curl a looping, a snail a helix, a point a steep drop. Afterwards it can be changed like a hill.
**Needs.** CO, CR, RA and VW done. **Files.** `src/core/coaster/`, `tools/coaster/`, `src/app/coaster-*.js`, `src/render/track/`, `src/render/rides/coaster*.js`, `src/render/along/turned.js`; in turn `src/render/along/{camera,index,seat}.js` and `src/core/park/`. RA may still mend something in its files, and RS begins in them: tell each other first.
**Read.** [loops.md](loops.md), which leads; [research/coaster-pieces.md](research/coaster-pieces.md); [rides/coaster.md](rides/coaster.md); the reports of CO, CR, RA and VW.
**Begin with the trial,** commit 6b52f93 on the branch `claude/project-thread-uygg33`. Take it over file by file, do not merge: `develop` has moved on in the same files, and the trial never ran `clip`, `e2e` or the build.
**Build,** each step a push that leaves the game working.
1. The contract in a commit of its own, `pieces`, `weave`, `pieced`, `piece-posts`, drawing and train.
2. Signs and planning. Close to the mountain a sign was often left out in the trial: better than that.
3. Handles and `refit`: larger, smaller, gone, and a tap for the next piece.
4. Riding along: the look goes round with the car, with calm motion a level view from beside. Here, and only here, the picture tilts, against the rule of RA. And the coach: Pip shows a curl once, on the second coaster, not the first.
5. `clip` with pieces: nobody through anybody, visitors under a piece, riders through a gate.
**Done when.** No gap in the rails, no sudden turn and at most 3 g, for every piece at its least and its most. Every sign at eight angles, on both sides and in three sizes becomes its piece; of nine lines on five places of the free island at least 40 of 45 keep a piece (34 in the trial). A hundred lines with signs on a full island: every track that is given back passes the table, with a table of its own for the pieces. **The plain shapes of `shapes.mjs` give what they gave, and a saved track without pieces stays the same to the byte.** `can` and `ask` stay under the limit of `random.test.js`, which is not raised, and no planning step takes over 16 ms at six times slower. `verify`, `clip` and `e2e` green. A film of a line with each sign, changed afterwards and ridden along; pictures at both sizes, from four sides and in grey.

### LO2 More pieces
**Goal.** As many real things as a child can recognise: tunnel, splash, double drop, cobra roll, leaning looping, overbanked turn, in this order.
**Needs.** LO; the splash also WA2. **Files.** Those of LO; in turn `src/render/land/` for the mouths of the tunnel, `src/render/sky/` for the splash, `src/audio/voices/`.
**Read.** [loops.md](loops.md) sections 3 and 7; LO's report.
**Build.** One piece at a time, each with its sketch in the real park first and a push of its own. A real one is looked up before each. A piece that is dull or unclear at our size is left out, with the reason.
**Done when.** For each piece everything that LO asks for. A tunnel looks right from four sides, nobody is seen through the rock, and `ride-room` finds nothing that touches the eyes in it. The splash comes over drawn water as over the sea, stays a tile from every path, and wets no visitor ([water.md](water.md) section 6). A tap still shows every piece that fits and ends where it began. Three coasters with every piece on a full island keep to the budgets of drawings, triangles and memory. A film of each.

### New rides
The owner asked, on 25 December 2026, to build the rides that children know from a day out and that were missing. **None waits for version 2.** Seven packages, each with the text for ride packages in section 1.

| | Ride | Sheet | Lot | Needs, beside R1, V1 and D2 |
| --- | --- | --- | --- | --- |
| **R7** | Swing boat | [sheet](rides/swing-boat.md) | 4 x 3 | |
| **R8** | Chair swing | [sheet](rides/chair-swing.md) | 5 x 5 | |
| **R9** | Mine train | [sheet](rides/mine-train.md) | 6 x 5 | |
| **SN** | Story corners | [sheet](rides/story-corner.md) | 4 x 4 | |
| **TY** | Tumble house | [sheet](rides/tumble-house.md) | 4 x 5 | |
| **LC** | Little cars | [sheet](rides/little-cars.md) | station 4 x 3 | TN2, RS, WA1 |
| **ST** | Story ride | [sheet](rides/story-ride.md) | 6 x 6 | RS, TY's report |

**Order.** R7 and R8 first: nearly every park has them, and their sheets are complete. Then R9, SN and TY at the same time. LC and ST last, they are the large ones. **LC comes after WA1** (water in the rules), because both touch the line of the finger. The sky rail has [an outline](rides/sky-rail.md) and no package: first a sketch in the real park.

**For all of them:**
- **Where they come from.** `area: 'garden'` in the catalog, so that they stand in the tray of the free island at once. On the own island they do not all come when the garden opens: **one at a time, on the long way from 200 to 900 hearts,** by a small list as the one for gifts (SC). R7 makes that list, with itself at 350 hearts and R8 at 500; who comes later adds a line. Nothing says beforehand that something is coming.
- **What they weigh.** A set of its own for each, at most 1 MB of pictures, 1.5 for R9, 4 for SN and 5 for ST. R7, R8 and R9 bring the megabyte that was kept for them in the areas they leave (architecture.md section 8). For the other four the sum of that section is made again before the first is built.
- **The download is nearly full:** on 25 December everything in `dist` was 9.77 of 10 MB, of which 1.45 are sets that a visitor does not get yet. R7 looks first at what may be sent later: a set that is fetched when its ride first stands in a park, or after the first screen, and is there offline from then on.
- **No name, figure, setting or tune of a real park or of one of its rides,** also not in a sheet or a commit. Old tales are everybody's; the way somebody drew them is not.

**Done when,** for each: as R2 to R6, with its own sheet. `npm run days` still brings the garden when it did, and no day brings two new things. And:
- **R7.** The boat never comes nearer than its sheet says to frame or line, at 40 degrees too.
- **R8.** Speed and angle belong together from start to stop. Nothing that is put down beside it comes under a flying chair.
- **R9.** Nobody is seen through the rock, from four sides. `ride-room` finds nothing that touches the eyes in the tunnel.
- **SN.** One ride kind with four stories, changed by a tap. The turnip first, with a still from four sides and a film, then the other three. Who stands behind still sees the stage.
- **TY.** At 64 turns nothing of the room comes inside the circle of the drawing. At most 4,500 triangles with its six riders.
- **LC.** The planner of the train with other numbers, not a copy. The road and its timetable in Node first, with `clip`: a hundred drawn roads, what was stays, and a park from before opens as it was. Then the cars, then the seat at the wheel.
- **ST.** One room with one wagon first, sketched in the real park and shown. Then the other two, then riding along.

### HB The happy balloon
**Goal.** A child of 7 sees within two seconds that what it put down helps, and sees who is happy. The owner chose this on 25 December 2026, after an ice cream stayed on the sun bar beside a new ice cream stall.
**Needs.** D2, BH, U1 and the calmer play screen. **Files.** `src/core/day/{balloons,answer}.js`; in `src/core/day/` in turn the lines about a stall in `stalls.js`, `serve.js`, `calls.js`, `rules.js`; `src/app/{gladness,hanging,help,evening,coach-story}.js` and its lines in `game.js`; `src/ui/play/{hearts,balloons,arc,shower,evening}.js` with their CSS and messages; `contracts.js` and `contracts/screens.js`; their tests.
**Read.** [research/happy.md](research/happy.md), which leads; [behaviour.md](behaviour.md) sections 3, 5 and 6; [screen.md](screen.md) section 3; rules 5 and 6 of `AGENTS.md`.
**Build.**
1. **First how many a stall can serve,** or a new balloon comes every minute. Two may walk in front of a counter at once when they stay clear of each other all the way, and a turn at the counter is 10 ticks.
2. The friend stands in a new stall from the first tick after it, and who walks near it and wants just that turns round.
3. The contract in a commit of its own: what helps against a balloon (`BalloonAnswer`), how a balloon looks, hearts, the evening card.
4. The day says who gets something at the new stall within a minute. Then the balloon flies there within a second and is pink, also while the sun stands still. It bursts into hearts when the first has it.
5. The bar is only the sun, and the shower on a rainy day. Who got something has a heart, at most eight on the screen. The evening card has faces and "53 happy visitors", and a bar of hearts that fills up to a cloud.
**Pitfalls, from the trial.** What the balloon promises must come from the worked-out day, never from a circle on the ground. The balloon and the hearts run on the clock of the screen, or nothing happens while the sun stands still. Two balloons that go to one stall are one, also when the second comes after the burst. Nothing up to the tick of building may move: the friend and the call are there from the tick after it. A balloon whose stall is too far must not look like a fault: it hops once in its place. The story of day one has a balloon of its own.
**Done when.** `clip` finds nothing in every park it knows; `days` has no more parks to look at than before. In 24 small and 32 large parks somebody has what the balloon asks for within a minute in at least nine of ten, when the stall stands beside it. In calm motion nothing flies. In grey a helped balloon differs from one that waits. Nothing covers a button at 320x568, 375x667, 667x375 and 1024x768. Day one goes as in onboarding.md.
**To show.** A film on phone and tablet: a stall while the sun runs, one while it stands still after a tap on a balloon, one stall that is not enough and then a second, and the evening card.

### PG Plants to put down
**Goal.** What grows by itself on beach, wood and rocks can be planted anywhere.
**Needs.** T2 and TU. **Files.** `src/shared/catalog/things/{cactus,redrock,palm,pine}.js`, their lines in the index and in `src/ui/names/`, their share in the tray.
**Build.** The four have pictures in `common`. They lack a spec, a name, a place in the tray and a voice. Look at how a red rock stands in the way of who walks, of the train and of the posts of a coaster.
**Done when.** `verify` and `clip` are green with a hundred of each on a full island. The tray reads at 375x667, in grey too: a cactus is no small tree.

### TP1 Four beginnings
**Goal.** Who opens the free island chooses a picture and has a whole park at once, which is theirs to change. The owner chose this on 25 December 2026, with names and a look of our own.
**Needs.** D2, FR, H1, S1. **Files.** `src/app/beginnings/`, `src/ui/beginnings/` with its CSS and messages, `tools/beginnings/`, their tests; in turn `src/app/islands.js` and its lines in `src/ui/home/index.js`, `src/app/game.js`, `src/platform/save-shape.js`, `contracts/screens.js`.
**Read.** architecture.md section 6; FR's report; [design.md](design.md) section 4; the rules under TP2.
**Build.**
1. The contract in a commit of its own: beside `free`, an island keeps a park for each beginning, with its own `unread`, `spare` and place of the sun. `free` stays what it is and becomes the card "empty island". A save from before opens as it was.
2. **A recipe is a list of placings in tiles,** played by the park's own rules (`npm run beginnings`), which writes the text of `packPark` to a file. The device only reads that text. The large things first: one of a kind, train, coaster; then rides, paths, stalls, green. In another order a coaster loses its looping. A placing that is refused or that lands more than 4 tiles away is a fault, never a silence.
3. **The screen:** cards with a picture and a name: empty island, village fair, and later story wood and western lake. A tap opens the park. **Each card is a park of its own,** so nothing is ever written over and nothing has to be asked. A card that was changed shows its own last picture and says "go on building"; a small button begins it anew, with undo, and the park that stood there goes to `spare`.
4. A beginning that nobody changed takes no room in the save.
5. **The village fair,** from rides that are there now, on meadow and garden, without water or train. In a trial with 11 rides and 120 things it was the fullest of three to look at when it opened: 82,000 triangles of live rides in view, and 72 MB on a phone. So **at most ten rides and 120 things, spread out:** no more than five that turn in the opening view.
**Done when.** For each beginning: its text gives the same day in Node, Chromium and WebKit. `clip` finds nothing, also after a hundred random changes. Everything in it can be moved, turned, taken away and put down again from the tray. At most 12 rides, 180 things, one train and 3,000 characters. At most 80 drawings, 90 MB on a tablet and 65 on a phone, at three zooms, by day and in the evening; at most 65,000 triangles of live rides in the opening view, and the number is in the report. Three islands with all their parks full and ninety photos stay under 300 KB of text. Changing one card never changes another. By keyboard and by screen reader. At 320x568, 375x667, 667x375 and 1024x768, in grey.
**To show.** The screen at both sizes, the fair by day and in the evening, and ten seconds from the tap to the first change.

### TP2 Story wood and western lake
**Goal.** Two beginnings that a family recognises as a kind of park, and that are nobody's.
**Needs.** TP1, PG, R7, SN and WA4 done, and the owner's look at both. **Files.** The two recipes in `tools/beginnings/`, their texts, pictures and names.
**Build.** The wood: a lake of about 9 by 11 tiles with boats, the train all round, the Moonflower, the Sun Clock, a carousel, three story corners, dark trees and toadstools. The west: a lake of the same size with a coaster that makes its looping above the water, swing boat, wheel, red rocks and cactuses, and the train along the shore. The mine train comes in when it is there. **Round the lake:** a bridge over the way of the boats needs a straight path, with a ramp at each end and no side path on a ramp; and nothing high grows in front of a quay, or it hides the boats.
**What may not be in it.** No name, figure, building, emblem or tune of a real park, and nothing that sounds or looks like one. No map of a real park beside you while you draw: each beginning has a plan of its own. The game says nowhere that a park is like a real one.
**Done when.** All that TP1 asks. Somebody who was told nothing names the kind of park. The owner has seen both parks and their names before they go online.

### Water and water rides
The owner asked, on 25 December 2026, for water that is laid as a path is, and for rides on it or partly in it. [water.md](water.md) leads: it was tried out in the real game, and the trial goes along with WA1 to WA4 as a patch on 01e982b. Take it over file by file, do not merge. What it lacks is in section 9 there.

| | What | Sheet | Lot | Needs |
| --- | --- | --- | --- | --- |
| **WA1, WA2, WA3** | Water in the rules, on the screen, under the finger. One thread, one after the other: they pass on the same few files | | | LO |
| **WA4** | Lily boats | [sheet](rides/lily-boats.md) | 4 x 2 at drawn water | WA3 |
| **LO2** | The splash of a coaster, also over drawn water | | | WA2 |
| **WA5** | Moon ferry | [sheet](rides/moon-ferry.md) | 4 x 3 and a hill of 5 x 3 | LO2's splash |
| **WA6** | Nutshell run | [sheet](rides/nutshell-run.md) | 4 x 2 | WA5's first push |
| **WA7** | Sleepy caves | [sheet](rides/sleepy-caves.md) | 3 x 3 over a canal | WA4 |
| **WA8** | Tumble tubs | [sheet](rides/tumble-tubs.md) | 4 x 3 at a canal two wide | WA4 |
| **WA9** | Bumble boats | [sheet](rides/bumble-boats.md) | 3 x 2 at a lake | WA8 |
| **WA10** | Life on the water | | | WA3 |
| **WA11** | Splash garden | [sheet](rides/splash-garden.md) | 4 x 4 | D2 |
| **WA12** | Water checked, with the old iPad | | | WA4 and WA5; again after WA9 |

**Order.** WA1 to WA4 and the splash first, then WA5: these belong to version 1. The others follow, at the same time where nothing in the table says no.

**For all of them:** what "New rides" says about weight, the download and names holds here too. Water itself adds code only; WA4 adds 50 kB to the download (measured), WA5 about 60, each ride after it about 40 (estimates). Water and its rides are on the free island at once. On the own island water comes on a day of its own after the train, the lily boats with it, and the others one at a time by the list of R7.

### WA1 Water in the rules
**Goal.** Water is laid and taken away as a path is, in the rules, the save and the day.
**Needs.** BD, TN1, TU, VW and LO done. Tell D2 first which shared files it takes, and for how long. **Files.** `src/core/park/{water,boats}.js` (new), `src/shared/water.js` (new); in turn `src/contracts.js`, `src/core/park/{stays,grid,index,time,wild,edit,place,pack}.js`, `src/core/day/rides.js`, `src/core/coaster/site.js`, `src/core/train/`, with their tests.
**Read.** [water.md](water.md) sections 1, 3 and 4; architecture.md section 6; the reports of BD, TN1 and LO.
**Build.**
1. The contract in a commit of its own: `ParkState.water`, the asks `water` and `dry`, the refusals `no-water`, `boats` and `bridge`, `boats` on `RideSpec` and `Ride`. It names DY, BD, CO, TN1, GL, LA, FI.
2. Laying, filling a round, taking away, Undo, the sun, the morning. What makes way, what keeps dry land.
3. The place of ramps under section 3, and who gives way.
4. The way of the boats, and that it is worked out again.
5. Coaster over water and in it, the train's low bridge, posts out of the way of boats.
6. The save: a key of its own that an older version keeps and writes back. An older version may have built on the water: then that stays, and the water there goes.
7. A kind that needs water, in the tests that put down every kind: a helper that lays a ring behind it.
**Done when.**
- 10,000 random asks with water, paths, bridges, rides and undos: `can` and `ask` agree, Undo exact, nothing lies on water that may not.
- 200 old parks come back letter for letter. 200 with water, read and written by the version before, come back whole.
- **What was, stays:** water at tick t changes nothing up to t. The same park gives the same day in Node, Chromium and WebKit.
- What the child put down stays where it stood under every lake, and Undo gives back every wild tree and flower: 1,000 parks, compared tile for tile.
- 500 drawn waters: every way of boats is one ring without a tile twice. 1,000 changes under sailing boats: always a way, or a refusal.
- A path over boats always has its ramps, in all four directions, and no gate or side path on one.
- `can` under 4 ms for every new ask, and laying 150 tiles under 10 ms. `npm run clip` all zeros with water in half of its parks.

### WA2 Water on the screen
**Goal.** Water with a bank and bridges, as light as grass, from four sides.
**Needs.** WA1's contract. **Files.** `src/render/land/bridges.js` (new); in turn `src/render/gl/{index,land-shader}.js`, `src/render/land/{ground,index}.js`, `src/render/crowd/index.js`, `src/render/park/index.js`, `src/render/along/scene.js`, `src/measure/`.
**Read.** water.md sections 2, 3 and 8; architecture.md sections 4, 5 and 8; view.md.
**Build.** Water, bank and rim. **Strokes along the screen in every view.** Low decks in at most 60 triangles a tile, arches in at most 216. Steps of who walks, also for Pip, staff and guests. No path stones under a ramp. Water that runs in, a tile every 40 ms. **Light of the evening in the water** (water.md section 2): the sky in its strokes, a broken warm streak under each lamp. Rings of rain, the rim of snow. The nearest water when riding along. A lake on the measuring page.
**Done when.** At dusk the water is no darker than the paths beside it by more than a third, and a lamp at the bank is seen in it. From four sides, by day, dusk and evening, in rain, snow and each theme, in grey, at 375x667 and 1024x768: looked at in rows. A park without water gives the same picture as before, pixel for pixel. Nobody's feet are more than 0.03 tile above or in a deck. Bridges stay under 2 MB with 80 tiles of them. **To show:** a lake with an island and three bridges from four sides; a walk over an arch, frame by frame. The measuring page on the old iPad: a lake that fills the screen stays at 25 pictures a second or more; if not, first the light strokes go, then the round rim.

### WA3 Drawing it
**Goal.** A child of seven draws a lake with an island and a bridge without a word of help.
**Needs.** WA1, WA2. **Files.** `src/app/water-card.js` (new), `src/ui/names/{water,dry}.js` (new); in turn `src/app/building*.js`, `src/ui/play/dock.js`, `src/app/coach*.js`, `src/i18n/`, `src/audio/voices/`.
**Read.** water.md section 1; screen.md; onboarding.md; lessons.md "Fingers and screens".
**Build.** The row Path, Water, Grass. The white line, the water that will come shown under the finger. Refusals with their light and words of Pip in all languages of the game. By keyboard and screen reader: arrows and Enter lay tiles, and say "water" and "bridge". Sound of water that runs in, and a soft murmur near it. The hand of the coach, once, on a day of its own.
**Done when.** Real touches at 375x667 and 1024x768: round, second stroke beside it, island, bridge, grass, undo. Shaky fingers: 200 rounds that miss their beginning by up to 1.5 tiles still close, and 200 open lines stay open. No button more than before on the screen. No day brings two new things. `e2e` green. **To show:** a film of a whole drawing with a finger, on a tablet and a phone.

### WA4 Lily boats
**Goal.** Leaf boats sail round on the child's water, and find a new way when it changes.
**Needs.** WA1 to WA3. **Files.** the set of files of the ride `lily-boats`; in turn the indexes, `src/render/along/` for the seat.
**Read.** Its [sheet](rides/lily-boats.md); water.md section 4; R5's report.
**Build.** The trial's quay, boats and lantern, then what it lacks: a wake, bobbing, the calm version, who is on the water when the way changes, a second quay on the same water, riding along from a boat.
**Done when.** The sheet. In 200 drawn waters: boats never leave the water, never touch bank, bridge, quay or each other, measured in 3D with riders, ears and lantern. **The same for all that stands at the edge:** stalls with their canopy, wheels and serving friend, trees, lamps, benches, each kind on each bank and in all four ways it can look. And in the picture, from all four sides, the riders are never drawn over a stall or tree that stands nearer, nor under one that stands further. Never more than 2 pixels between two pictures at usual zoom. A way changed ten times with boats out: nobody jumps. **To show:** a round from the park by day and evening, and one ridden along under a bridge.

### WA5 Sorts of track, and the Moon ferry
**Goal.** A second coaster with a story: under a hill of fireflies, up to the moon and down into the water.
**Needs.** LO2 with its splash; WA2. **Files.** `src/core/coaster/sorts.js` (new), the set of files `moon-ferry`; in turn `src/core/coaster/`, `src/render/track/`, `src/render/rides/coaster*.js`, `src/app/coaster-*.js`, `src/render/along/`.
**Read.** Its [sheet](rides/moon-ferry.md); water.md section 5; loops.md; the reports of CO, CR, LO and LO2.
**Build.**
1. **First push: `sort` in the track data,** with the numbers of the table in water.md section 5 in one file. A track without it is a coaster and stays the same to the byte.
2. The card among the rails. Boat, station and the hill with the boathouse. The hill comes over the first straight stretch.
3. Looking for water within 6 tiles for its splash. None there: the hand draws a small lake at the place. It rides without, too.
4. Riding along under the hill: fireflies, the mole, the moon at the end of the lift.
**Done when.** The sheet. A hundred lines on a full island: at least 85 of those that a coaster takes, the ferry takes too. All that LO asks for of slopes, speed and room. `clip` with hill and boat; `ride-room` finds nothing that touches the eyes. `can` and planning stay under their limits. **To show:** a line drawn over a lake, changed by its handles, ridden along.

### WA6 Nutshell run
**Goal.** A trough of water on posts that a child draws, with one hill for each hill in its line, and a big splash.
**Needs.** WA5's first push. **Files.** `src/core/coaster/trough.js` (new), `src/render/track/trough.js` (new), the set of files `nutshell-run`; in turn the files of WA5.
**Read.** Its [sheet](rides/nutshell-run.md).
**Build.** Speed by current, lifts with a belt, up to three hills. The trough in at most 60 triangles a tile, water that runs in it. Up to four shells one after the other, each a boat of its own in the day. It ends over drawn water where it finds some, else in a basin of its own.
**Done when.** The sheet. Shells never closer than 0.4 tile, also where one waits for the other. A hundred lines on a full island. Two runs of 60 tiles in view stay within the live triangles. **To show:** a film of drawing, one of the last drop, one ridden along.

### WA7 Sleepy caves
**Goal.** Boats sail through little halls with sleepy scenes.
**Needs.** WA4. **Files.** the set of files `sleepy-caves`, a set of its own for the pictures.
**Read.** Its [sheet](rides/sleepy-caves.md).
**Build.** One cave as a sketch in the real park first, and show it. Then the other two, changed by a tap. The front opens while a boat is inside. Turning and moving along the canal.
**Done when.** The sheet. No boat, rider or lantern touches the rock. A quay whose canal goes away gives its caves back to the cart, with Undo. At most 1 MB of pictures for all three.

### WA8 Tumble tubs
**Goal.** Round tubs that turn and dance on a wild canal.
**Needs.** WA4. **Files.** the set of files `tumble-tubs`; in turn `src/core/park/boats.js`.
**Read.** Its [sheet](rides/tumble-tubs.md).
**Build.** The way of section 4 for water two wide. White water and rocks come by themselves along the way. A tub turns by an amount that follows from its place, not from chance.
**Done when.** The sheet. In 200 waters: tubs never touch bank, rock or each other; nobody upside down; at most a turn in 4 s. Calm: no turning, small waves.

### WA9 Bumble boats
**Goal.** Six round boats on a small lake, each on its own way, that bump softly.
**Needs.** WA4, WA8. **Files.** the set of files `bumble-boats`, `src/core/day/bumble.js`.
**Read.** Its [sheet](rides/bumble-boats.md); lessons.md on `clip`.
**Build.** All ways worked out ahead for a round, in the worker, from the shape of the lake. A bump is planned: rims touch, press in 0.04 and part. **Never through each other** (rule 5).
**Done when.** The sheet. 500 lakes: rims never overlap by more than 0.04. The day takes at most 5 percent longer. The same in Node, Chromium and WebKit.

### WA10 Life on the water
**Goal.** Water that lives, also without a ride.
**Needs.** WA3. **Files.** `src/render/land/water-life.js`, `src/core/day/ducks.js`, its models; the feast things in `art/models/themes/`.
**Read.** water.md section 2. **Look up first how ducks swim, dip and lead their young,** and write it in `docs/research/`.
**Build.** A duck with four young, dragonflies, floating things of the three feasts, visitors who stop on a bridge and look.
**Done when.** They never meet a boat, bank or bridge post. A row of pictures of swimming, turning, dipping, shaking. Calm version. Two drawings more at most.

### WA11 Splash garden
**Goal.** A place to run through water on a hot day.
**Needs.** R1, V1, D2. **Files.** the set of files `splash-garden`.
**Read.** Its [sheet](rides/splash-garden.md); the text for ride packages in section 1.
**Done when.** The sheet. `clip` with twelve who run about.

### WA12 Water checked
**Needs.** WA4 and WA5; again after WA9. **Files.** Small repairs everywhere.
**Build.** All budgets with a full island that has 300 tiles of water, 80 of bridges and every water ride. The oldest iPad once. Everything by keyboard, by screen reader, in calm motion, in grey, without sound. Children draw a lake and look for the boats: what do they draw first, what do they expect a bridge to do?
**Done when.** The lines of water.md section 8 have a number from the iPad. What children stumble over is mended or in a list for the owner.

### D2 The first week
**Needs.** TU, VW, FO, FR, GU, RA, CR, EL, WE, BH, R2 to R6, SC, MF, TN1, TN2, SE, T2, TH2, V2. **Files.** The shared files.
**Build.** Days 2 to 8 of onboarding.md connected: the chest of rails, the garden that opens, drinks, bins, letters, toilet, the first guest, the button for themes, the two gifts, and on day 8 the train. **Coming back softly** after a pause of a week or more ([lasting.md](lasting.md) section 2); the save keeps the last day that was played. Sets of areas and giants of later versions leave the download (architecture.md section 8). Everything of the child test of D1 that is agreed.
**Done when.** Program children play fourteen days on a phone and a tablet size. By `npm run days` the garden opens on the evening of day 2 for who helps, and at the latest on day 4. No day brings two new things to learn, and no morning two gifts. A clock put ten days ahead, in the middle of a day and with an album that is empty or full: Pip's line is right, asks nothing and says nothing of time. `npm run days` also plays sixty days and prints when nothing is left to help; that is the number that version 2 has to better. A park saved before day 8 and one saved before there were trains both get the train. All budgets hold in a full island in version 1, with three trains on it. The moment the elephant wakes is on film.

### Q1 to Q9 What the second audit found
[audit-2.md](audit-2.md): the findings in order, nine packages with their files and their "Done when", and which can go at the same time. They come before PC; Q9 brings TR forward.

### RI What is chosen, and how it goes there
**Needs.** HB, SR. **Files.** `src/app/about*.js`, `src/ui/play/about*`, the edge in `src/input/marks.js`, `pick` in `src/render/park/`.
**Build.** [research/ride-info.md](research/ride-info.md) section 4. The owner said yes to the pictures of a trial.
**Done when.** The chosen ride is told apart by day, in the evening, in grey and in calm motion. Every number on the card is counted in the day up to the sun. The card covers neither the ride nor its buttons at 320, 375, 768 and 1024 wide. All sixteen languages. [The report](progress/RI.md).

### EX1 to EX3 Explaining the game better
[explaining.md](explaining.md) leads: what is wrong now, the behaviour, the words, the files and the "Done when" of each. They come before PC.
- **EX1** The button for a faster day, and the sun that turns back in sight. **Needs.** SR, SC.
- **EX2** The first day told again, and the later days in two beats. **Needs.** EX1.
- **EX3** "How it works", a book in Pip's backpack. **Needs.** EX1. Can go beside EX2.

### PC Version 1 checked
**Needs.** D2, BR, TH3, LO2, WA12, EX2, EX3. **Files.** Everything, with small repairs.
**Build.** All budgets again on the real game (the points below), the measuring page now with the real game in it, and **the oldest iPad once more**. Everything by keyboard, by screen reader, in calm motion, in grey, without sound, without network. Every document held against the code. A list of what the child test and the iPad ask for.
**Counted on 25 December,** in a browser without a graphics chip, on a tablet with double pixels: the fullest free island of version 1 holds 74 MB of pictures and has up to 125,000 triangles of live rides in view, where 45,000 is asked. In a trial with all six areas open, forty rides and 400 things it was 141 MB and 245,000: over the limit of 100, so that has to be solved before version 2 opens an area. **For whoever takes the triangles** (`src/render/gl/`): taking two of eleven rides out of a park did not lower the most in view, so look first at the padding of a shape's last block and at what rides at the edge and far out cost.
**Done when.** Version 1 of design.md section 12 is complete, and everything that is not is named. Then the coordinator and the owner decide on version 2.

## 5. Versions 2 and 3 in outline

The packages are written when version 1 has been played, with what it taught. **First what keeps the game alive, then new areas,** in the order that the owner chose: parties, a ride of one's own, a park that grows, tours, hide and seek. By then the cart is full and the own park needs them more than another area does. **No area needs a change of the land, the save or the day's form:** a ride, thing, animal and giant are files with their name.

| Version 2: beach and forest | Version 3: rocks and mountain |
| --- | --- |
| **FE1, FE2:** a party at a place and an hour, stalls from a chest that leave in the evening, party things for each theme ([lasting.md](lasting.md) section 3). The hunger and thirst of dancers measured on the real day first | **QI1, QI2:** islands with a question, made by a program from good islands with one to four things taken out (section 8) |
| **OR1, OR2, OR3:** a ride of one's own from parts; the cart brings parts when it is full; a ride that goes back is kept as it was (section 4). First two movements and five seats, with the memory on paper | |
| **GR1, GR2:** a park that grows along by days that were played: nest, calf, a friend of a guest (section 5) | |
| **TO:** a tour from photos. **HI:** hide and seek with the sun. Small ones (sections 6 and 7) | |
| AB and AF: land, green and light of beach and forest, stalls in their own style | AK and AS: rocks and mountain on fixed terraces. **First a package for the terraces:** ground, shadow, walking, tapping |
| Five rides, one package each: octopus mill, water slide, frog tower, turtle mill, climbing net. [Their sheets](rides/README.md) are there; water slide and climbing net still need the owner's yes | Four rides, one package each, all proposals that need the owner's yes: balloons, sledge run, bob carousel, chairlift. [Their sheets](rides/README.md) are there |
| **One of a kind,** each a gift with its area, as SC and MF: a ship in a bottle where the sea climbs over you (beach; tried out in [`reference/shows/`](reference/shows/README.md)), a house of slippers where a family of mice has a day of its own (forest) | An organ of rocks on which the visitors are the notes (red rocks), a flight with geese through a mountain where it is summer (snow). Lots up to 8 by 9 are there already |
| Octopus and giraffe, one package each, with their tricks | Turtle who walks a way that the child draws, and goat with her bell. **The turtle first on paper:** as live parts (shell with deck, head, four legs) she needs hardly any pictures |
| Days: school trip, daredevils, shy mice, hungry bears. Courage. The green face | The cricket with a violin, and a parade |
| Families who stay together, the lost cuddly toy | Twelve more regular guests |
| Nine more regular guests, and more animals with their own walk | Pieces of track that [loops.md](loops.md) calls "Later", if children ask for them |
| Riding along in wheel, boat and giants when children ask for it | **TR:** the other fourteen languages, all screens at four sizes |
| V2 go live, with a check of memory: every ride of every area on one island fits at once (architecture.md section 8) | **FC:** final check. The privacy page and moving to `main` need the owner |

**Moving to `main`,** once everything is finished: the workflow, the `github-pages` environment and `AGENTS.md` then say `main` and pull requests, as in the other finished games.

## 6. What only the owner can do

| When | What | Until then |
| --- | --- | --- |
| M0 online | Open the measuring page on the oldest iPad, tap once, send back the text | Building goes on. Only GL's last step waits |
| PK's first push | Look at two short films, or at the live page | Everybody goes on |
| V1 | Look at rabbit and duck: do they look and walk right? | V2 and PP wait. Everything else goes on with the animals of the sketch |
| PP | Which Pip: as in the other games, or the new fox of Burrow? | |
| A2, MU | Listen to effects and music | Goes on, approved in advance |
| D1 | Open the live page once on the oldest iPad. Play day one with a child, on a real device, with the sheet | Everybody goes on. D2 works in what it shows |
| RA | Take a ride | |
| BR | Choose an icon | |
| PC | The iPad once more; version 2 yes or no | |
| The end | The privacy page, an address for crash reports, `main` | Crash reports have no address, so nothing is ever sent |

## 7. If something slips

- **The iPad is too slow:** the ladder in architecture.md section 5. Only when the last step but one does not help either does the owner decide about that device.
- **The rasteriser in Node takes too long:** the browser bake. Nobody else notices.
- **The owner has no time to look:** D1 goes online with the animals and Pip of the sketch. The yes for V1 and PP can come afterwards.
- **BH is late:** D1 goes with DY's simple rules, which are complete by themselves.
- **A ride is late:** the ride of the sketch stays in its place. D1 needs only three.
- **RA is late:** D2 goes without, and "ride along" follows the train from above, as in the sketch.
- **Everything is late:** leave out, in this order: T2's less common things, three of the six secrets, two of the three guests, the bandstand, R6, RS. The themes, the Sun Clock and the Moonflower are the owner's choice for version 1, so only the owner can move them. **Never** the sun, the free island, the tests of architecture.md section 3, or the calm version.
