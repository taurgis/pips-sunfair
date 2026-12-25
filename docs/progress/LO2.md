# LO2 More pieces of real coasters

Status: done, but for the splash. Nothing was run on a real iPad.

New in the line of a child, each with a sketch in the real park first: the corkscrew that visibly rolls (a row of e's), and by a tap on a hill handle the leaning looping, the sea serpent, the overbanked turn and the tunnel. [loops.md](../loops.md) says how they behave.

## Missing

- **The splash is not built.** It waited for water; WA2 and WA3 are there now, so it can be made. WA5 (the Moon ferry) needs it.
- **The double drop is left out.** With a level place halfway it fitted on 31 of 48 ovals, and from none of the four views it read as a stair.
- **The overbanked turn reads less well from the first view** than after a quarter turn of the look: its lean is then seen along its own line.
- **The cobra roll is the sea serpent.** A real cobra roll turns the train about, so it fits only where the line turns back.

## Done when

| Line | How it was checked | Met |
|---|---|---|
| For each piece what LO asks: no gap, no sudden turn, at most 3 g | `tests/core/coaster/pieces.test.js` | yes |
| Of nine lines on five places at least 40 of 45 keep a piece | `waiting.test.js`: 42 | yes |
| Fits where it is tapped | counted on 48 ovals: leaning looping 47, sea serpent 40, overbanked turn 46. Where one does not fit, the tap goes on to the next | yes |
| Nobody through anything, riders past the pieces | `tests/render/rides/coaster-pieces.test.js`, and a copy of `ride-room` over several parks for each piece | yes |
| A tunnel from four sides, nobody seen through the hill | the sheet from four sides; the built one from the first view and riding along, 84 pictures in a row without flicker | yes, but the built one was not looked at from all four sides |
| The splash, also over drawn water | | **no** |
| A tap shows every piece that fits and ends where it began | the row in `refit.js`; after the last one comes the plain hill, then the first again | yes, tests cover a part of the row |
| Three coasters with every piece keep to the budgets | a free island with three coasters that hold a looping, corkscrew, sea serpent, overbanked turn, steep first drop and leaning looping, at both sizes and three zooms: at most 28 drawings of 80, 39,168 triangles of live rides of 45,000, 44.5 MB of 100 (36 of 70 on a phone). The rails themselves add about 85,000 triangles that stand still | yes, but without a tunnel in that park, and no time per picture measured |
| A film of each | each of the five in the park and riding along, shown to the coordinator | yes |
| `verify`, `clip`, `e2e` green | `verify`: 1370 tests. `clip`: every zero a zero. `e2e`: 65, 56 passed, 9 skipped by themselves, none failed | yes |
| Pictures at both sizes, from four sides and in grey | sketches from four sides, stills at 375 wide and in grey. The corkscrew, tunnel, looping and serpent read in grey by their shape | yes, but the built pieces were not all seen from four sides |

## How long a child waits

Chromium with its clock six times slower, from letting go to the rails, without the drawing of the test browser (it has no graphics chip):

| Line | Wait |
|---|---|
| A plain oval, a tiny one | 0.3 to 0.4 s |
| A looping, a corkscrew | 0.5 to 0.6 s |
| A snail and hops | 1.3 s; up to 4 s of computing where the line is drawn so that a piece finds no place |
| No room on a full island | the line glows at once, "No room there" after 2.9 s, another place offered after 8.2 s |

The last one was more than 45 s: the other places got only a few ms of each picture. A new line, another choice or a push of the view ends the search. One place is offered, the first that fits. Much faster needs the planner in a worker.

## Lessons and the sheet

- **A sign that is seen in everything costs twice.** The only new sign is the row of e's, which was a sign already; all other pieces come by a tap, so plain lines are read as before.
- **Animals move like real ones.** Riders go round with the car and lean with it; with calm motion the view stays level, from beside.
- **Nothing into anything.** A post that would stand in a car stands outside the rails with an arm. Tree crowns make way for riders who hang beside the rails. No tunnel hill over a tree, a path, water or a thing of the child.
- **Grey and shape.** Each piece has its own icon on its handle; the overbanked turn has a board that shows its lean.
- The sheet of the coaster (`docs/rides/coaster.md`) holds for the plain way. These pieces lean past 40 degrees and turn the train over on purpose; [loops.md](../loops.md) leads for them.

## What I did not check

A real iPad, a real phone, Safari itself apart from the checks on GitHub, the sound on a piece, the time of a picture with the new pieces on a graphics chip, a child.

## Changes in files of others

- `src/app/building-lines.js`, `src/app/rails-offer.js`: the search for another place is paced like a line that was let go, asked for and allowed by the coordinator.
- `tools/ride-room.mjs`: one line, so that it rides a track with its pieces.

## For the other Pip games

Work that goes on after a finger let go should be paced as such, also the second and third try: one that is left at the pace of a finger that still draws looks like nothing happens.
