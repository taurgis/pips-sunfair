# PK The park moves

Status: the park is on the screen and moves. **Missing: the speed budget** (the first "Done when" line); everything else of
the list is checked, with the limits named below.

The park of the day plan is drawn at any moment, forwards and back. It opens with `#look` at the end of the address, until D1:
twelve rides, stalls and green from a list (`src/app/look.js`), on an early day on which visitors only get hungry. Nothing of
it is saved.

- `src/render/park/`: the view. `rides.js` puts the rides, their live parts and who rides them, `stalls.js` the friends,
  stalls, bins and shelters (with T1's `crowd/friends.js`), `blocks.js` what stands still, `dust.js` the cloud where something comes or goes, `hit.js` what a finger finds, `show.js` the rides that have no
  show of their own yet (their whole-round pictures), `models.js` what the bake knows of a model.
- `src/render/crowd/`: the visitors. `index.js` places them, `frames.js` finds their pictures.
- `src/app/`: `flight.js` glides to a balloon (calm: a soft change), `noises.js` is the bell and the getting on.

## The "Done when" lines

- **420 visitors: 4 ms of our work on average and never over 16 at six times slower, 80 drawings at most, no garbage while
  the sun is dragged.** **Not met, but for the drawings** (at most 22 calls). All measured in Chromium with graphics in
  software, on a build machine; a real iPad has a graphics chip.

  The whole time of a frame's callback at six times slower, built game, `#look` (212 visitors):

  | | mean | longest |
  | --- | --- | --- |
  | 1024x768, the day runs | 16.3 ms | 27 ms |
  | 1024x768, the sun dragged | 18.2 ms | 67 ms |
  | 375x667, the day runs | 12.2 ms | 19 ms |
  | 375x667, the sun dragged | 14.3 ms | 43 ms |

  Once with **420 visitors** (26 rides and 30 stalls on all areas, not in the game; profile of the unminified game at six
  times slower, 1024x768), for a frame:

  | | our computing | graphics calls | garbage collector | of the computing, PK's files |
  | --- | --- | --- | --- | --- |
  | the day runs | 24 ms | 1.6 ms | 1.7 ms | 3.4 ms |
  | the sun dragged | 28 ms | 1.8 ms | 0.5 ms | 4.2 ms |

  The computing is spread thinly. The five dearest functions: `gl/live.js` `reach` 1.0, `core/day/where.js` `legAt` 0.7,
  `gl/live-list.js` `add` 0.6, `park/index.js` `draw` 0.6, `crowd/index.js` `put` 0.5 ms with the day running;
  `ui/play/index.js` `sun` 1.1, `where.js` `legAt` 0.8, `live-list.js` `add` 0.8, `gl/sheets.js` `id` 0.7 and
  `gl/live-poses.js` `poseOf` 0.6 ms with the sun dragged. By file the most is `where.js` (about 2 ms), then
  `render/gl/live.js`, `rides/form.js` (2 ms dragged) and `shared/elephant/rig.js` (1.1 to 1.4 ms).

  **Garbage,** the whole game in Chromium (heap sampling, 1024x768, 212 visitors): about 270 KB a frame with the day running,
  345 KB with the sun dragged; the park and the crowd make about 6 KB of it, mostly numbers. Of the thirty largest places:
  `render/gl/` 55 to 80 KB (`layers.js` `derive`, `live.js` `reach`, `light-table.js` `fillLight`, `shapes.js` `size`,
  `rows.js`), the shows of the rides 40 to 75 KB (`seatAt`, `seat`, `cupAt`, `parts`), `render/sky/` 30 to 40 KB (`sky.js`
  `lying` alone 25), `app/around.js` 20 KB, `render/land/` 20 KB while dragging, `crowd/friends.js` 10 KB.
- **What is drawn is held against the plan for 1,000 moments** (`tests/render/park/drawn.test.js`, forwards and then
  anywhere): everybody at their place, friends at their stalls, riders of a ride with its own show exactly where that show
  puts them and drawn with the ride, riders of the others in a baked seat, walking pictures that follow the ground.
  **Feet:** all six animals have walking pictures, chosen by the ground covered, on the paths and on a ride's lot
  (`park/feet.js` measures that from the places the ride's show gives). Who waits at a door or on a bank stands; no
  distance is no step, tested. A rabbit and a duck slide at most 0.016 tile a step; **not measured** for the other four.
- **After putting something down nobody on screen moves further than one step:** in the same test.
- **At the last tick of the day everything still stands,** under the evening card: in the same test.
- **The sun dragged over the whole day shows every frame right:** every place and picture follows from the tick alone, and the
  test jumps to and fro.
- **First look judged:** pictures beside the sketch and two films were made for it, and the coordinator looked at them.

## Lessons

- Step from the ground covered: walking pictures are chosen by `far`, not by the clock.
- Slow side: the sun runs at the plan's speed; dust takes 0.9 s; a flight to a balloon eases in and out.
- No garbage: `where` writes into one object, lists and parts are used again, ids of walking are looked up once, the arc's
  marks and the balloons are kept between frames. Not all the way: see the first line above.
- A function nobody calls is not done: `animal` is now heard at a tap, the elephant gets her sounds.
- Drawings and memory are counted by GL's and AR's tests; frames per second were not measured anywhere.

## Not checked

- No real phone or iPad, no iOS 15, no WebKit. The build machine has no graphics chip.
- Sounds were not heard. Grey screenshots of the live carousel only, not of every ride.
- Every ride in the list but the coaster had a live show when this was written.

## Changes needed in files of others

- **D1:** give `createGame` an `onParkLeft(island, picture)` and keep the picture for the start screen (H1.md part 5,
  point 3), call `home.live(true)`, and take away `src/app/look.js` with `#look`.
- **V1 and V2:** the sit and straddle pictures are still drawn for the visitor who is followed, who stays a picture.
- **GL, WE, MU, LA, T1, EL, DY, U1, the ride packages:** the garbage and the time named in the first line above are
  theirs for the larger part.
- **CR:** a track is not drawn yet.
- **U1:** `src/ui/play/balloons.js` changed here: at an edge the hand keeps clear of the side buttons too. `StripItem.picture`
  from a baked model is not built.
- **A2 and ON:** `app/help.js` plays `balloon` at a tap on a balloon; `balloonTap` has no caller.
- **LA or PK later:** flags and pinwheels do not play their rounds, and a fence does not yet pick its corner pieces.
- **MU:** `around` still gets no speed of a ride; `RideShow.loud` could give it.

## For the other Pip games

A test that draws with a painter which only writes down what it was asked finds most drawing faults without a screen.
In a browser test, `waitForFunction` does not wait for a predicate that returns a promise.
