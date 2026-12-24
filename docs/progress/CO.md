# CO Coaster rules

**Status: the track keeps every rule and nearly nothing is refused, but two things are missing.**
1. A line does not come back as itself often enough on a half full park (8 of 45 child shapes; on an empty park 33 of 45). What stands in the way is under "For the design".
2. A track does not take under 50 ms (middle 52 to 92 ms, 95 of 100 under 260 ms on the build machine).

## Done when

| Line | How it was checked | Result |
|---|---|---|
| Every track given back passes the whole table | `node tools/coaster/run.mjs 500`, which measures each track again apart from the planner | 0 of 285 tracks break it |
| At most 2 of 100 refused | the same run | 0 of 125 on an empty island and on a half full one. A full island (much taken) takes 35 of 125, a stuffed one none: there is no lot for a station, or no way round |
| The same bytes everywhere | `node tools/coaster/same.mjs 100` | Node and Chromium 100 of 100. WebKit is not installed here: not checked |
| Under 50 ms | the run above, processor time | not met, see above |
| A picture from above and from the side, steep slopes red | `node tools/coaster/draw.mjs <folder>` | red from 35 degrees, the limit is 40 |
| The sheet: twenty lines pass the table | covered by the 500 | yes. The pictures over the top of the lift and the wheels on the rail are drawing: CR |

Shape is measured in `tests/core/coaster/shape.test.js` on eight shapes and a small circle (`shapes.mjs`), each in five places. Of the 500 program lines, many of which lie partly over the sea, 89 of 125 keep their shape on an empty island and 49 of 125 on a half full one. "Keeps" is the planner's own measure (no part of either line further than 2 tiles from the other on average, both moved together). In pictures a heart or a zigzag that passes can still be soft.

## How it works
`ring.js` makes a smooth closed curve of the line. `fit.js` scales it (0.6 to 1.6) and moves it (up to 9 tiles) to where it lies on the fewest things, pushes single pieces aside and finds a station on a part that runs nearly along x. `heights.js` then lays the hills, `mend.js` moves only a piece at fault. A plain round (`plain.js`) is the last way out, within 3 tiles of the line's middle where there is room.

## For CR and whoever wires the finger
- `trackOf` is as before. Only the finger's lift asks for a track.
- `trackSteps(line, siteOf(park), high)` is the same planning as a generator: run it in slices and show the track being laid. 99 of 100 steps take under 2 ms here (12 ms six times slower), the first run has one of about 40 ms. A whole track takes about 0.4 s six times slower, 95 of 100 under 1.7 s: more than the one second asked for.
- A station is always along x.

## For the design
On a half full island the station's low end is what fails most often. The rail leaves at 0.375, so station, level brakes and the start of the lift need about eleven tiles in a row without a path or anything on them. The curve may bend there, but the park is full of paths.

An experiment with the rail of the station at 1.44, just above path height, so that brakes and lift may cross paths: the child shapes that keep their shape go from 8 to 29 of 45 on a half full island and from 33 to 36 on an empty one. It was not kept: it needs a raised platform with stairs in the sheet and in CR's pictures.

## Lessons
- Movement as numbers, measured in Node: the planner and the train are plain numbers, the table is measured on hundreds of parks.
- No sine or arc tangent of the browser: `maths.js` has its own.

## Not checked
WebKit, a real iPad, how the track looks drawn or ridden. The step times were taken in Node on the build machine.

## Not built
Portal supports with a leg on each side of a path, a shorter station for a shorter train, a station along y, a lift of 35 degrees.

## In files of others
- BD: `tests/core/park/park.test.js` no longer counts on a fixed number of points or one free spot beside the track.
- DY: Pip's tile is kept clear (`site.js`).
- TN1: `src/core/coaster/site.js` is free for the rails of the train.

## For the other Pip games
Nothing: no other game has a drawn track.
