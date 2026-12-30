# LO2 More pieces of real coasters

Status: done. Nothing was run on a real iPad.

New in the line of a child, each with a sketch in the real park first: the corkscrew that visibly rolls (a row of e's), and by a tap on a hill handle the leaning looping, the sea serpent, the overbanked turn and the tunnel. Later, when drawn water was there: **the splash**, by itself over a large pond. [loops.md](../loops.md) says how they behave.

The splash, in short: the rails come down to just over the water, without posts or a strip of land under them; a crown of water where the first car touches it, much larger than what follows; long drops and broad water beside every car; seen from the seat a wall at both sides, a few drops on the picture and the sound of rushing water; riders squeeze their eyes shut and shake themselves, about six times a second, head first for Pip. With calm motion only foam and shut eyes. A tile from every path and boat.

## Missing

- **The splash does not come on every pond.** It needs some 3 tiles of open water under the rails, after the lift. Rails that cross less make the pond ripple with a picture that says it may be bigger; after that the child draws again or taps a hill, the coaster does not change by itself. It never comes over the sea: rails cannot go there.
  - Measured on lines that stay where they are drawn, over 16 ponds each: a small round pond 5 (0 before the short splash), a long one 6 (3), a large one 9 (6).
  - On the 13 ovals of the first measure it stays 6. Of the other 7, 6 ran off the open grass, so the coaster was laid elsewhere and never crossed the pond, and 1 crossed only two corners of it.
  - What is left fails near the lift or the brakes, or where the way down would come too low over a path or too steep.
- **Visitors on the bank are not splashed,** and do not look or cheer at it.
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
| The splash, over drawn water, a tile from every path, wetting no visitor | `tests/core/coaster/splash.test.js`, `tests/render/sky/spray.test.js`; films from the built game | yes; over the sea it cannot come |
| A tap shows every piece that fits and ends where it began | the row in `refit.js`; after the last one comes the plain hill, then the first again | yes, tests cover a part of the row |
| Three coasters with every piece keep to the budgets | a free island with three coasters that hold a looping, corkscrew, sea serpent, overbanked turn, steep first drop and leaning looping, at both sizes and three zooms: at most 28 drawings of 80, 39,168 triangles of live rides of 45,000, 44.5 MB of 100 (36 of 70 on a phone). The rails themselves add about 85,000 triangles that stand still | yes, but without a tunnel in that park, and no time per picture measured |
| A looping keeps its gate when boats come later | `tests/core/park/gates.test.js` (it fails without `core/park/hung.js`), also after reading the park back | yes, for gates; masts go the same way but have no test of their own |
| A short splash, and the pond that may be bigger | `tests/core/coaster/splash.test.js`; stills from the built game at 1024x768 | yes, but the picture was not seen on a phone or in calm motion |
| A film of each | each of the five in the park and riding along, shown to the coordinator | yes |
| `verify`, `clip`, `e2e` green | `verify`: 1445 tests. `clip`: every zero a zero. `e2e`: 65, 56 passed, 9 skipped by themselves, none failed | yes |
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
- For the splash: `art/models/animals/visitor.js` and `art/baked/visitors/` (one more shape a look, `sit-shut`: a sixth more shape data for riders); `src/render/park/rides.js` (which shape a rider with shut eyes gets); `src/render/along/coaster-ride.js` (Pip's eyes shut, and Pip shakes); `src/render/land/index.js` (tells the spray where water is).

## For the other Pip games

Work that goes on after a finger let go should be paced as such, also the second and third try: one that is left at the pace of a finger that still draws looks like nothing happens.
