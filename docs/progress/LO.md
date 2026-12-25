# LO Pieces of real coasters in the line

Status: done, but for what "Missing" says. Nothing was run on a real iPad.

What a child draws in its line becomes a piece: a curl a looping, curls in a row loopings in a row, a snail a helix, waves a row of hills, a sharp point a steep drop. A tap on the handle makes the next kind of piece, a pull makes it larger or smaller, and pulled far down it goes. [loops.md](../loops.md) says how it behaves.

## Missing

- **The corkscrew and the roll are built but not offered.** From the side a child looks from they read as a plain hill (see "A corkscrew that visibly rolls").
- **The step times are not those of an old iPad.** They are the least of three runs at six times slower, so a cold first step and pauses to clear memory are not in them, and an iPad Air 2 computes about twelve times slower than the machine that builds: there a long step takes about twice as long.
- **Loopings in a row stand in one line.** Leaning them apart made the rails turn suddenly at the ends, or lost pieces on other lines.

## Done when

| Line | How it was checked | Met |
|---|---|---|
| No gap, no sudden turn, at most 3 g, for every piece at its least and most | `tests/core/coaster/pieces.test.js` and `shape.test.js` | yes |
| Every sign at eight angles, both sides, three sizes | `signs.test.js` | yes |
| Of nine lines on five places at least 40 of 45 keep a piece | `waiting.test.js`: 42 | yes |
| A hundred lines with signs on a full island pass the table | 100 lines on five full parks, the plain way against `table.mjs`, the pieces by the planner's own look at them: 70 given, none breaks a line | by a script, not by a test in the repository |
| Nobody through anything, riders past the pieces | `tests/render/rides/coaster-pieces.test.js`: each piece, the train with everybody's arms up against every gate, mast and post, and over the paths | yes, for one line of each piece |
| Plain shapes unchanged, saved track without pieces the same to the byte | the plain shapes compared with `develop` before LO, to the number | yes |
| `can` and `ask` under the limit of `random.test.js` | `npm run verify` | yes |
| No planning step over 16 ms at six times slower | 45 lines with signs and 45 without, each step timed on the machine that builds and taken six times, the least of three runs: longest 14 ms | yes, but not measured on a slow device |
| `verify`, `clip`, `e2e` green | `verify`: 1247 tests. `clip`: 995 days, every zero a zero, closest two bodies 0.300 tile. `e2e`: 44 tests, all on the build machine | yes |
| Coach: Pip shows a curl once, on the second coaster | the hand draws a round with a curl, once, after it showed the handles; what it draws is read as a looping (`coaster-handles.test.js`) | yes |
| A film of a line with each sign, changed and ridden along | shown to the coordinator: each sign, a looping changed, a ride through a looping. The other pieces were not ridden in the film | in part |
| Pictures at both sizes, from four sides and in grey | each sign at 375x667 and 1024x768 and in grey; four sides for the looping, the curls in a row and the first pictures of the signs, shown to the coordinator | yes, but not every piece from four sides |

The three lines of 45 that lose their piece are curls in a row, waves and "all at once" on the narrow end of the island. The child gets a plain coaster there, never a refusal for it: of the hundred lines, none was refused that would be given without its signs.

## What the last measuring found

The gates of a looping had slanting arms that went through the side of the train inside the looping, the mast of a helix had arms through its floor, and on the drop a beam lay across the rails. All mended: an arm comes from the side or from under the rails, no beam goes under a nearly upright part, and there a post stands behind the track.

## How long a child waits

Measured in Chromium with the page's own clock six times slower, from letting go to the coaster: a looping about 1 s, the two heaviest lines 3.8 and 4.7 s (7.6 s before). The planner stops looking after a fixed number of steps, the same on every device. After half a second the game gives it 70 ms of each picture instead of 28, so the sparks then run at about 12 pictures a second.

## Lessons and the sheet

- **A sign that is seen in everything costs twice.** A row of hills is read only from small points (at most as high as a point drawn alone may be), so scribbles stay plain.
- **Animals move like real ones.** Riders go round with the car; with calm motion the view stays level, from beside.
- **Nothing into anything.** The place of a piece is checked against what stands and against the rails; `npm run clip` is green.
- **Grey and shape.** Each piece has its own icon on its handle.
- The sheet of the coaster (`docs/rides/coaster.md`) holds for the plain way. The pieces break two of its lines on purpose: a drop is steeper than 40 degrees, and the train turns over. [loops.md](../loops.md) leads for them.

## A corkscrew that visibly rolls

The one that is built turns the rails once round an axis along the way, little wider than a train, so from the side it is a hump. To be seen as turning over it needs three things: a radius of about 1.2 tiles (now about 0.6), two turns so that the screw shows, and riders and ties that are seen under the rail at the top, from the side. That makes it about 9 tiles long and 2.5 high, too large for most lines of a child, so it wants a place check of its own, like the helix. Try the look first, in the real park, before the planner.

## What LO2 must know

- A piece is a set of places along the way with its own heights, sideways shifts and roll (`src/core/coaster/pieces.js`); it is saved as `kind at size count side`. A new kind needs: `PIECES`, a curve, `placed` and `costAt` in `marks.js`, a sign or a place in the tap cycle (`refit.js`), an icon in `src/app/coaster-handles.js`, and if the train goes over, `turned.js`, `pieced.js`, `piece-posts.js` and `render/track/geometry.js`.
- **The turn test is strict:** between two samples at most 0.3 radians of turn, pitch or roll. Tight shapes fail at their ends first.
- **Room is the limit, not the planner.** On the narrow end of the island a long piece finds no place. Every new kind makes the search longer: keep `BUDGET` in `marks.js` and `waiting.test.js`.
- **What is easy to see** in this view: something tall and thin against the ground (looping, drop), something seen from above (helix). What turns about the way itself is hard to see.
- Tunnel: the way now bends round mountain and wood; it needs a new rule of the ground that a track sees. Splash: a flat stretch low down with water, `src/render/sky/`. Double drop: two drops in a row, the cheapest of the six. Cobra roll: two half loops, needs the roll to read first. Leaning looping: a loop with a roll of its own. Overbanked turn: a bend with more than 40 degrees of lean, which `table.mjs` forbids for the plain way.
- A faster wait than now needs the planner in a worker: it then has the whole picture's time and the screen stays at full speed.

## What I did not check

A real iPad, a real phone, Safari itself apart from the checks on GitHub, the sound on a piece, a child.

## Changes in files of others

- `src/app/building-lines.js` (FI): the longer slice after half a second, asked for by the coordinator.
- `src/render/park/dust.js`: the end of a very long line was black, because the room for its dots ran out. Mended, asked for by the coordinator.
- `src/app/coach-gestures.js`, `src/app/coach-lessons.js`, `docs/onboarding.md`: the curl that the hand shows, as the plan asks of LO.
- `develop` was red on GitHub from `cf1c1e7` on (two WebKit tests and the fourteen days at 1024x768), not from LO; its owner is mending it.
- `tests/e2e/words.e2e.mjs` (its owner): "the words on the two bottom rows" takes 500 s of its 600 s on GitHub and timed out on a slow runner on 25 December.

## For the other Pip games

A line that a child draws can be read for signs, and each sign given back as a thing of its own that can be changed afterwards. Nothing of the code is needed elsewhere now.
