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
  the sun is dragged.** **Not met, but for the drawings.** With `#look` (212 visitors, not 420), in Chromium with graphics
  in software, the whole time of a frame's callback at six times slower (graphics calls included, which in software are a
  part of it that a real device does otherwise):

  | | mean | longest |
  | --- | --- | --- |
  | 1024x768, the day runs | 14.4 ms | 25 ms |
  | 1024x768, the sun dragged | 19.2 ms | 71 ms |
  | 375x667, the day runs | 12.9 ms | 27 ms |
  | 375x667, the sun dragged | 14.3 ms | 50 ms |

  At most 22 drawing calls. Drawing alone, run in Node with the sun going to and fro, makes about 48 KB of garbage a frame.
  Of our own JavaScript while dragging the largest single function is the sun on the arc (`ui/play/index.js`, 6%); then
  `core/day/where.js`, `render/gl/live.js` and the shows of the rides, 5 to 7% each.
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
- No garbage: `where` writes into one object, lists and parts are used again, ids of walking are looked up once. Not all
  the way: see the first line above.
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
- **DY, T1, U1, GL, the ride packages:** what is made anew on every frame (first line above): `core/day/where.js`
  `offPath`, `crowd/friends.js` `drawStall` and `drawFriend`, `parts` and `seatAt` of the live shows; and what costs the
  most time: the sun of the arc (U1), `where.js` (DY), `gl/live.js` (GL), `rides/form.js`.
- **CR:** a track is not drawn yet.
- **U1:** `src/ui/play/balloons.js` changed here: at an edge the hand keeps clear of the side buttons too. `StripItem.picture`
  from a baked model is not built.
- **A2 and ON:** `app/help.js` plays `balloon` at a tap on a balloon; `balloonTap` has no caller.
- **LA or PK later:** flags and pinwheels do not play their rounds, and a fence does not yet pick its corner pieces.
- **MU:** `around` still gets no speed of a ride; `RideShow.loud` could give it.

## For the other Pip games

A test that draws with a painter which only writes down what it was asked finds most drawing faults without a screen.
In a browser test, `waitForFunction` does not wait for a predicate that returns a promise.
