# DY: the day

Status: built and in the game. Two lines of "Done when" are not fully met: too few are happy in the parks that
`npm run days` builds (section 2), and the same bytes are not checked in WebKit.

A park goes in (`planDay` in `core/day/`), a whole day comes out. It runs in a worker (`src/worker/`), and on the
page in small steps where there is none.

## 1. For BH: what is where

- **Choosing** is in `choose.js`, rules in a fixed order: toilet, food, drink (the two nearest within 40 steps), then
  something new in sight, a ride of the little book, any ride with room, once more, a bench, home.
- **The wait that a visitor sees** is one whole cycle for each full round before them, plus half of the one under way
  (never more than 110 ticks, so that a long coaster is still joined). Over 110 a ride is not joined.
- **Needs** are `needs.js` (who, and from when) and `checks.js` (when it counts as missed), not one file each.
- **A ride with a track** lasts `track.round + 11` ticks. Its riders get off near seat first: the far one waits
  for the near one (seats go far, near, car by car).
- **Day one has rules of its own** (`needs.js`, `checks.js`, `choose.js`): 3 in 10 get hungry; the rabbit at the
  gate comes in hungry, has missed its food at about tick 41, starts no ride before tick 110 and walks to a stall
  however far. `tests/core/day/day.test.js` and `tests/app/first-days.test.js` hold this; ON's story depends on it.
- **Balloons:** same need within 6.5 tiles, from 3 visitors (from 1 in a park of at most 40). behaviour.md says from
  4, or 1 in 60 above 240: not done.
- **Lines** are shorter than before, since a standing animal takes 0.39: carousel 12 places (was 14),
  caterpillar train 22 (26), coaster 18 (20), elephant 33 (52), giraffe slide 12 (14), sunflower wheel 18 (30),
  swan pond 22 (26), teacups 14.
- **Not built:** families (`party` is there, always one), friends who walk about, wishes of regular guests
  (`score.wishes` is empty), onlookers at what a giant does, puddles.

## 2. "Done when"

| Line | How it was checked |
| --- | --- |
| Every zero of architecture.md section 3 | `npm run clip`: 815 days, 141,676 visitors, all five counts 0, closest two bodies 0.301 tile |
| Same bytes in Node, Chromium, WebKit, twelve parks | Node and Chromium: the same for 12 parks. **WebKit: not checked** (not on the build machine) |
| A full park under 0.5 s | About 380 visitors: 0.12 s warm, 0.2 s the first time |
| Without a worker no step over 4 ms middle, 8 ms most | Middle under 1 ms, most 7.6 ms (first day after loading) |
| `npm test` checks a small part under 10 s | `tests/core/day/`: 6 s |
| 90 of 100 happy (85 warm, rainy), or why not | **Not met**, below |

`npm run days` (four sizes, a program that puts the right thing by the biggest group of trouble):

| Rides | Visitors | Ordinary | Warm | Rain |
| --- | --- | --- | --- | --- |
| 4 | 76 | 72 | 41 | 55 |
| 9 | 161 | 67 | 60 | 65 |
| 17 | 297 | 76 | 59 | 60 |
| 25 | 420 | 66 | 46 | 50 |

Each visitor rides 3.7 to 4.6 times, the middle wait in a line is 49 to 68 ticks, hearts are 138 to 974.
The reference reaches 88 to 96 (warm 75 to 82, rain 79 to 91) with 5.7 to 6 rides and waits of 37 to 42 ticks.

What explains the difference, measured on ordinary days with 9 and 17 rides (67 and 76 happy):

- **How soon a need counts as missed** (40 ticks after thinking of it): with 100 ticks, 81 and 83.
- **How far somebody walks for a stall** (40 steps): with 80 steps, 84 and 79. The parks of `npm run days` are laid
  out by the park's own path rule, which makes longer ways than the reference's strips.
- **Not the time at a stall:** half as long changes little (72 and 74).
- **Longer lines** than in the reference give fewer rides. The rounds of our rides are longer than in the sketch.
- The gift rides are left out; with them (`npm run days -- --gifts`) more visitors gave up waiting and the shares
  were 35 to 66.

The numbers of behaviour.md section 2 are kept. Changing them is BH's: the first two are the ones to try.

## 3. Lessons

- **Animals that move like real ones and never clip:** DY moves bodies, not legs. Nobody through anybody is measured;
  in a line each animal has room for its own depth (`DEEP` in `shared/animals.js`, held to the models by a test).
- **Movement as numbers, measured in Node:** yes. **The outlines of the bake:** only in that depth; `npm run clip`
  takes rides, stalls and trees by their footprint.
- **No garbage for 420 a frame:** `where` writes into the object it is given (GL trims its speed now).
- **What was stays:** everything is decided in order of time; `clip` changes days at random ticks.
- **A yard and a line with places; first in line first on:** yes; no passing is one of the counts.
- **One reason above a head:** each walk has one `why`. **A way ends in a safe place:** yes.
- **One change may not upset everything:** the little book of rides is kept.
- **No function that differs between devices:** `core/day/` uses whole numbers, `+ - * /`, `floor`, `sqrt`.

## 4. Not checked

No iPad and no phone. WebKit. Ride lines were looked at in one picture only. With `npm run days` a program plays, not
a child. A coaster with a track is not in `clip`: 24 parks with one were measured once with the same counts, all 0.

## 5. Changes in files of others

Made while building, each small, for the reason named:

- A0: `tests/app/game.test.js` (the number of visitors). `src/contracts.js`: leg kinds `bin` and `wave`, `DayPlan.pip`.
- BD: nothing grows over benches and bins (`core/park/wild.js`); a paved tile for Pip's morning place
  (`PIP_HOME` in `core/world/`, `core/park/grid.js`, one sunflower gone, world fingerprint); places in a yard 0.39
  apart (`shared/catalog/yard.js`, teacups baked again, catalog test).
- LA: `render/land/ground.js` paves that tile.
- `docs/behaviour.md` section 5: the distance between places.

Needed from others:

- D1 or PC: a browser test that plans twelve parks in WebKit and compares them with Node (`tests/e2e/`).
- BH: section 1.
- GL: on GitHub, "no visitor flickers in webkit" (`tests/e2e/shade.e2e.mjs`) ran out of time while loading in the
  last two finished runs, so nothing was published from them.

## 6. For the other Pip games

Reserving a small square for each tick keeps any number of walking figures apart, and a measure over hundreds of
made-up levels finds what a look never does.
