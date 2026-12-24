# BD: the land and building

Status: done.

`core/world/` holds the island with all six areas, the roads, the lots of the wonders and giants (the goat 5 by 5 at
14,12) and what grows by itself. A test holds it to a fingerprint: ids and tiles may not change after D1.
`core/park/` is the park and its rules. `shared/catalog/` holds the facts of version 1.

## 1. What the park offers beyond the contract

- `themeOf(world, state, stay)`: what a ride or thing wears. Its own theme goes first, then that of its area (for a ride,
  where the middle of its lot is), then that of the park. `plain` and nothing give null.
- `standingWild(world, stateOrDayInput)`: what grows by itself and is still there, with `until` when something covers
  it later in the day.
- `newState`, `packPark`, `readPark`, `MOST_RIDES`.

Choices that the plan and the design leave open:

- A drawn coaster costs a ride from the cart. At most 40 rides on either island; the morning fills the cart no further.
- A second ride of a kind with `once` answers `no-room`.
- The row of tiles under a ride is its path and cannot be taken up. A stall faces south. A way grows 14 tiles at most.
- The free island starts with the meadow and the garden open and the elephant there.
- A giant cannot be moved or taken away. Opening an area is not undone.
- When the bench is empty, `ask` takes `from`: the stall whose friend moves over. That stall stays, shut.
- A theme for an area or the park clears every choice under it, of parts of a later version not.
- Yesterday's park is a `packPark` text that `app/` keeps.

## 2. "Done when"

| Line | How it was checked |
| --- | --- |
| 10,000 asks and undos on 100 parks: undo exact, no overlap, gate reaches all, no low track over a path | `tests/core/park/random.test.js`, checked after every ask. Undo compares the packed park. The stand-in for CO draws no low track, so some parks start with a coaster that has low tiles added by the test |
| `can` and `ask` always agree | The same test: the same answer, but for the new numbers |
| Same `dayInput` with and without paint and themes | `park.test.js` |
| A full island under 6 KB, comes back the same, also with parts of a later version | `pack.test.js`: 40 rides and 400 things with all areas open are 3,275 characters. Unknown kinds, fields, weather and keys are written back |
| An ask under 4 ms | A script on the build machine: median 0.14 ms, 99 of 100 under 0.6 ms, the slowest 1.6 ms. The test holds the mean of `can` plus `ask` under 8 ms, and not on GitHub |

Also: `npm run verify` and `npm run e2e` are green.

## 3. Lessons

- What lights up is what happens: `can` and `ask` run the same code.
- Never "you missed": the nearest place within 5 tiles of the finger.
- A yard for every ride with a line: `shared/catalog/yard.js`, as behaviour.md section 5 asks: one and a half rounds or
  more, way in at one end, way out at the other, a free strip to walk in. Tested for every ride: all of version 1 fit
  in the lots of their sheets. A stall has four places.

## 4. What I did not check

- No iPad and no phone. The times are from a fast machine.
- The park was not looked at: the picture is still a stand-in. The browser test only puts down a ride and ends a day.
- Not with the real `trackOf` of CO.
- Whether the yards look right round the real models.

## 5. Changes needed in files of others

- **CO:** `trackOf(line, park, high)` may answer with `station: {x, y}`, the corner of the station's lot of 4 by 3.
  Without it the lot is taken round the first point. The tiles in `low` are kept free.
- **DY:** a stall with `shut: true` serves nobody. One path tile can be in `DayInput.paths` more than once, one triple
  for each stretch of the day.
- **FI, U1:** `ask` takes the point that the finger means; `lot` in the answer is what lights up. Offer a stall for
  `from` when the answer is `no-friend`.
- **GL, LA, TH1:** take the theme from `themeOf`, and what grows from `standingWild`.
- **EL, FI:** there is no ask yet for the hour of a giant's trick. `deeds` stays empty.
- **GU:** `guests` stays empty.

## 6. For the other Pip games

A check that runs thousands of random actions and undos, and compares the saved text after each undo, costs a few
seconds and covers the save at the same time.
