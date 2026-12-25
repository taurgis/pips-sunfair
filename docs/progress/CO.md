# CO Coaster rules

**Status: done, but for two numbers.** A track does not take under 50 ms, and a few steps of `trackSteps` are over 4 ms. Pip is taller than the room under a low rail (below).

## Done when

| Line | How it was checked | Result |
|---|---|---|
| Every track given back passes the whole table | `node tools/coaster/run.mjs 500`, which measures each track again apart from the planner | 0 of 356 tracks break it |
| At most 2 of 100 refused | the same run | 0 of 125 on an empty island, 1 of 125 on a half full one. A full island (much taken) takes 18 of 125, a stuffed one none: there is no lot for a station, or no way round |
| The same bytes everywhere | `node tools/coaster/same.mjs 100` | Node and Chromium 100 of 100. WebKit is not installed here: not checked |
| Under 50 ms | the run above, processor time | **not met:** middle 48 to 130 ms, 95 of 100 under 330 ms, worst 630 ms. With `trackSteps` nothing has to freeze, see below |
| A picture from above and from the side, steep slopes red | `node tools/coaster/draw.mjs <folder>` | red from 35 degrees, the limit is 40 |
| The sheet: twenty lines pass the table | covered by the 500 | yes. The pictures over the top of the lift and the wheels on the rail are drawing: CR |
| Nobody under a track touches it | `tests/core/coaster/headroom.test.js`, with the figures of the park | the lowest rail over a path leaves 1.14: rabbit with ears 0.75, umbrella 0.92. **Not Pip:** see "Not built" |

Shape is measured on eight shapes and a small circle (`shapes.mjs`), each in five places: 35 of 45 keep their shape on an empty island and 29 on a half full one (`shape.test.js`). It was 31 when CO was done: since then things count as tall as their models, which took one, and rides that look four ways moved a ride of the test park, which took another. Of the 500 program lines, many of which lie partly over the sea, the same holds for 97 of 125 empty, 68 of 124 half full and 42 of 107 full. "Keeps" is the planner's own measure (no part of either line further than 2 tiles from the other on average, both moved together). In pictures a heart or a zigzag that passes can still be soft.

## How it works
`ring.js` makes a smooth closed curve of the line. `fit.js` scales it (0.6 to 1.6) and moves it (up to 9 tiles) to where it lies on the fewest things, pushes single pieces aside and finds a station on a part that runs nearly along x. `heights.js` then lays the hills, `mend.js` moves only a piece at fault. When that finds nothing, the same is tried once with the small wiggles taken out. A plain round (`plain.js`) is the last way out, within 3 tiles of the line's middle where there is room.

The station is raised (rail at 1.44, the sheet says how it looks), and where no A-frame has room a portal stands. Together with the second try this took the child shapes on a half full island from 8 to 31 of 45. The three hard cases left are a scribble, shapes in the narrow north of the island and places where no post can stand.

## Room for who rides (added by RA)
A tree that grows by itself and would reach into the cars with its crown makes way too (`crowns.js`), from the saved points alone, so also beside a coaster that was saved before. Its tile stays free. No track changes.

**The first bend may start inside the station,** and was left so: every way tried to keep the rail straight until the station's last post costs shapes. Against 35 and 29 above: no mend in the first 5 to 5.5 tiles gives 33 and 25 (and one program line in a hundred is then refused), no rounding of a tight bend there 33 and 27, turning a bent exit down 33 and 26. The end railings of the station were made to stop halfway the platform (`art/models/rides/station.js`). The front post of the roof at the leaving end stands out at the outer corner above the platform: moved back along the platform, who walks to a car went through it. On 4 of the 100 full parks of `tools/ride-room.mjs` the car still meets the booth or another edge of the station as it leaves.

## For CR and whoever wires the finger
- **The station** is in the sheet, "The station": deck, stairs, platforms, where visitors get on and off. The lot stays 4 by 3, `door` and `exit` of the ride stay.
- `tall` in `shared/catalog/rides/coaster.js` should become 2.8 (the planner already counts that for a standing coaster).
- `supportsOf` has a new kind, `portal`: two upright posts (`feet`) and a beam between them under the spine. Under the station it gives a column under the rail: the deck's posts.
- Ties and spine must not reach more than 0.3 under the rail (`BELOW`), or they touch heads.
- `trackOf` is as before. Only the finger's lift asks for a track.
- `trackSteps(line, siteOf(park), high)` is the same planning as a generator: run it in slices and show the track being laid. In Node on the build machine 999 of 1000 steps take under 2 ms; the longest was 8 ms, on the first lines of a run, so 4 ms is not kept by every step. A whole track takes under 0.3 s for 95 of 100 there.
- A station is always along x.

## Lessons
- Movement as numbers, measured in Node: the planner and the train are plain numbers, the table is measured on hundreds of parks.
- No sine or arc tangent of the browser: `maths.js` has its own.

## Not checked
WebKit, a real iPad, how the track looks drawn or ridden. The step times were taken in Node on the build machine.

## Not built
- **Room for Pip.** Walking he is 1.28 with his ears, and his flag stands at 2.2: both are higher than the 1.14 under a low rail. A rail high enough for the flag over every path leaves no coaster on a half full island (0 of 45 shapes). What can be done is in his drawing: the flag tips and he ducks under a rail lower than 2.6 (PP, `render/pip`).
- A shorter station for a shorter train, a station along y, a lift of 35 degrees. Not needed for the shapes aimed at.

## In files of others
- PP: see "Room for Pip".
- CR: `tall` of the ride, see above.
- BD: `tests/core/park/park.test.js` no longer counts on a fixed number of points or one free spot beside the track. In `random.test.js` an ask now takes 5.6 ms on average where it took about 4.5, because a coaster line costs more than before: its limit is 8, and it went over it once during a full `npm run verify` before the last speed-up. If it does again, count coaster lines apart from the other asks.

## For the other Pip games
Nothing: no other game has a drawn track.
