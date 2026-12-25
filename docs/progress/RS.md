# RS Riding along from a seat

Status: built and in the game, but **two lines of "Done when" are not met**: the two pictures at the change differ by 13 to 19 of 255 (limit 12; since the change now flows over 0.4 s, it is no longer a jump), and on a processor slowed six times getting on still has frames of up to 0.6 s (limit 50 ms). What it takes is under "Still to do". Nothing was run on a real iPad.

A child can sit in three places: on a leaf of the Moonflower while she opens, in a pine cone of the Sun Clock when the animal of the hour comes out, and on the back bench of the train with Pip ahead. The eyes follow where the ride carries the seat (`along/carried.js`), so any ride with `carry` can be sat in.

## Done when

All numbers are from the build machine, which draws with its processor. They say nothing about pictures a second.

| Line | How it was checked | Met |
|---|---|---|
| RA's budgets: no step over 50 ms at six times slower on getting on | Chromium, processor six times slower, 1024x768, from the tap; our own steps timed one by one | **no.** See "Getting on, later": our own steps are short now, but a frame of the park alone takes 100 to 150 ms there, and the first drawing with a program still costs more |
| At most 60 drawings and 45,000 triangles in the middle | counted in the real game at moments of each ride, in a small park | yes: 7 to 14 drawings, up to 42,000 triangles; one calm view of the Moonflower has 49,500. The fullest island: "The finishing" below |
| Pip covers at most a quarter | `tests/render/along/seats.test.js`, train, two rides, phone upright, tablet, wide screen | yes: at most 22%. On an upright phone the eyes are a little higher for this |
| The change differs by at most 12 of 255 | the game's canvas just before and after getting on, 1024x768 | **no:** by day 13.3 (train), 17.9 (Sun Clock), 12.6 (Moonflower), in the evening 12.9, 18.8, 12.9. At the Sun Clock the near clouds differ and the wish bubbles go. Rain and the way back were not measured. Since then one picture flows into the other (`app/along-flow.js`): on a coaster, from one frame to the next at 15 a second, at most 2.7 by day, 2.1 in the evening and 5.3 with the view turned, there and back |
| Never tilts, at most 45 degrees a second | the eyes have no roll; `seats.test.js`, all three rides and calm, 30 samples a second | yes |
| 20 MB at most, all given back | graphics memory counted during the rides | 10 to 12.6 MB. That all is given back was read in the code, not counted |
| Nothing touches the basket or the eyes on 100 railways | a script of this package (not in the repository, `ride-room` rides coasters only): 100 railways with other rides and stalls, and 100 with a coaster too, 62 of them across the rails. Crowns: `tests/render/along/crowns.test.js`, trees planted all along a track | yes: nothing within 0.12 tiles of the eyes and no rail, post or platform in the basket, only the visitors who get on. A tree whose crown would come into the basket is left out of the ride, as are lamps on the rails. Trunks and stop signs were left out of the count, as they thin away near the eyes |
| The picture turns at most 45 degrees a second, disc and leaf together | the test measures where the eyes look, which is both | yes |
| The eyes never in or behind a petal, a rope or a neighbour | `seats.test.js`: nothing within 0.14 tiles, Moonflower by day and evening, Sun Clock, train | yes for "in". "Behind" was judged from the films only |
| The moth passes over the head, never through the picture | `seats.test.js` | yes |
| The round cross is there all the time and brings the child back within a second to the same moment | in the game | yes: a veil comes and goes, and the sun stands at the moment the ride had reached |
| Calm: views with a veil, the train starts without a dive | stills in the game | yes |
| A film of each | Moonflower and Sun Clock in the evening, the train by day | made and shown to the coordinator |

## What was chosen

- **Sun Clock:** the child always has the outer seat of the left cabin, the only one from which the balcony shows. Whoever sits there in the park is not seen meanwhile. A round with an animal is waited for, up to 300 ticks.
- **The animal of the hour** turns its head to the child while it shows itself, and at night the clock lights it warm. Only in the ride: the park's day is as before. When it walks away, one sees its back.
- **Moonflower by day:** the ride goes as it goes by day, with open petals. Only an evening round has the closing bud; nobody is made to wait for the evening.
- **Train:** the child leans in to the middle of the basket, so that Pip's whole head is in the picture: 89% of the time on a tablet, 95% on a wide screen, 77% on an upright phone (before: 15, 56 and 9%). The look is allowed 44 degrees a second and still lags in the sharpest S bend.
- Lamps of paths that stand on the rails, and trees whose crown would come into the basket, are left out of the ride. The park is as it was, so such a tree is gone at the moment of getting on.
- **The one beside the child** is seen from a little further aside, and in the Sun Clock not at all: half a face hung at the edge.
- **Moonflower petals:** where two stiff pieces meet, the ride closes cracks of a few pixels that the ink drew as dots (`shaders.js`).
- Visitors beside the child have finer shapes (`art/baked/near/`, loaded when a child gets on). Downloaded shape files: about 9.9 MB before, 10.8 MB now; the limit went from 10 to 11.5 MB, the limit of what is sent (8.5 MB) stayed.

## Getting on, later

The same for all four rides.

- **Ahead of the tap.** While somebody is followed and there is something to ride, or the card of a ride with a seat is open, the code, the park of the ride and the programs are made ready (`app/along-ahead.js`), and kept for 20 s after.
- **Side by side.** The programs are built while the park is made, the common shapes are fetched meanwhile, and the rails are made round while the other programs draw their first picture.
- **In shares.** The rods of the rails, the way of the eyes on a seat, the room that a feast has to leave free and the shapes are done a little each frame. The bit patterns of the live shapes were the longest single step (0.38 s); they are worked out once now.
- **Pip.** At a coaster he walks along the back platform, where nobody else walks, hops into the front car, and blinks and lifts a paw while he waits. The station is drawn half there, or the roof hid the whole walk from two sides. While the train is out he waits on the platform.
- **Times** from the tap until the flight starts, on a coaster, at six times slower: 4.8 s when the card was open for 2 s first, 6.1 s when nothing was made ready (before: 10 to 13 s). Not slowed down: 3.3 s after the card. Of this, 1.6 s are Pip's walk and hop. All of it with the graphics in software.
- **Frames** that are still long, at six times slower: up to 0.45 s while preparing and 0.3 s for the first frame of the flight (before: 0.5 and 0.6 s; the park's picture stands over that frame). What is left is the first compiling of a program, which the graphics driver does. How long that is on a real iPad is not known.

## After the day's end

A round that the child rides in the evening may end after tick 1200, the end of the day. From tick 1201 on, what "stays to the end of the day" counted as gone: the coaster, its rails and station, the stalls, the lamps and awnings. The car vanished from under Pip. What stays now never goes (`shared/clock.js`, `lasting`), measured in `tests/render/along/after-day.test.js`.

## The finishing

For the whole ride on a coaster.

- **Fullest island** (30 rides). Counted over one ride: 41,000 triangles in the middle and at most 54,000. What is large is drawn a size less fine there; before that the peak was 73,000. RA's earlier 63,000 in the middle was counted in another way.
- **Nothing in the car.** At the station the booth stands 0.05 tiles further back, the front corner post where trains come in stands out at the corner too, and the railing turns in less far: some tracks already bend inside the station. A planted tree whose crown would come into the car is left out of the ride, as in the train (`along/coaster-trees.js`); in the park it stays. `node tools/ride-room.mjs 100` finds nothing, and nothing on 48 tracks with loopings, curls, drops and a helix (a one-off script).
- **Trees** that are large on the screen keep their limbs: at the coarsest size a bare pointed stake stood under a floating crown.

## Still to do

The sizes are estimates for one Claude thread. Both touch files that the coaster ride shares (`along/index.js`, `scene.js`, `world.js`, `app/along.js`), so they would mend RA's two lines as well.

| What | Needed | Size |
|---|---|---|
| The two pictures at the change | Getting on and off now flows (0.4 s, `app/along-flow.js`), so a child sees no jump. The pictures themselves still differ: to bring them within 12 the near clouds need the park's ragged edges, the wish bubbles have to stay during the flight, and the shadows need stepped edges | about half a day, with no certainty |
| Long frames while loading | A measurement on a real iPad first: what is left is the first drawing with each program, which the graphics driver does | not known before the measurement |

## Lessons

- Movement as numbers, measured in Node: the eyes, Pip and the looks are plain numbers, and `seats.test.js` rides them.
- Too fast: every look is smoothed and limited once for the whole ride (`sampled.js`).
- Seats drawn as they are: the riders are the real ones, but for the one seat of the Sun Clock that the child takes.
- A ride seen from a seat shows faults: platform lamps were drawn as a second stop sign, Pip's neck showed a ragged edge when turned too far, and a mate beside the child was too large. All three were seen in stills and mended.
- No graphics chip here: drawings, triangles, memory and long steps are counted.
- Grey: the veins, the owl's face and Pip read without colour.

## Not checked

- No iPad or phone, and no WebKit. The sound of these rides was not heard by ear.
- The films are at 15 pictures a second, not 60.
- The finer near figures were not looked at from four sides.
- Pip's walk was looked at on a coaster from two moments of its round, not from all four sides.

## Changes in files of others

Made, with the coordinator's leave where asked: finer shapes of the visitors (`art/models/animals/`, `near.js` new; V1, V2), of the train's riders and a shape for the lamp of a train stop (`art/models/train/`, TN2); `Along` in `contracts/picture.js` (affects TH3); `tools/ride-room.mjs` gives out `shareOf` (RA); the limit in `tests/tools/pack/pack.test.js` and the line in `docs/architecture.md`.

Made for getting on, small changes each: `render/park/index.js` and `rides.js` draw one station half there, `render/pip/` walks him into a car, `render/gl/device.js` builds a program in two steps and `live-poses.js` keeps its codes, `app/game.js` one line, `contracts/picture.js` (in a commit of its own).

Made for the wait: `app/building-pick.js` and `app/game.js` make the ride ready when a card opens, `along/feast.js` works out the ridden room only when a string hangs.

Made for the day's end, one line each: `shared/clock.js`, `render/sky/sky.js` and `awnings.js`, `render/crowd/index.js`.

Still needed:

- **TN1:** tree crowns beside the rails could make way for the train in the park too, as they do for coaster cars (`core/coaster/crowns.js`). Then the ride would not have to leave a tree out.
- **LA:** lamps along a path (`render/land/scenery.js`, `lampsAlong`) stand on the rails where a path meets the track.

## For the other Pip games

Nothing to carry over: this is about riding in 3D, which only this game has.
