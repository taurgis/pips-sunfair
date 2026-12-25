# WA4 Lily boats

Status: done. The second quay shares a water only with a round of its own (see below); visitors do not yet love the boats more.

## What is there

- **The ride** `lily-boats`: a quay of 4 x 2 with its back to the water, two leaf boats with 4 seats each, wake and rings,
  bobbing and leaning, a calm version, lantern, booth with a friend, riding along, its noise and card in the tray.
- **It comes** with water: known on day 9 and on the free island at once. The set is fetched from the day before.
- **The boats** find their round again when the water or what hangs over it changes. Who is on board finishes the old way.
  Water that boats sail on cannot be made grass while the quay stands.
- **Why not, without words:** the quay in the way wiggles and lights up; where a new quay can go, its picture blinks
  (`render/park/nod.js`, `app/boats-say.js`, `park.quayFor`).
- **A second quay** on the same water has to have a round of its own (two ponds with a stream between them, or the bank and
  an island). On the same round it is refused: sharing needs one timetable for both, also for empty boats, and the day does
  not know that. Decided with the coordinator of the build: not built.

## The "Done when" lines

1. **The sheet:** every point with a yes or a reason in `tools/ride-sheet/lily-boats.js`.
2. **200 drawn waters:** boats never leave the water and never touch each other, the quay, its posts or anything that stands
   beside the water, turned any way, measured in 3D with riders (`tests/render/rides/lily-boats.test.js`). Kinds that lean over
   the water (ice cream stall, pine, snow pine, shelter, willow) count as bank. Under an arch nothing comes to the deck.
3. **Nobody walks on water, through anybody or a post:** every walker at every quarter tick (same test).
4. **Never more than 2 pixels between two pictures** (same test).
5. **A way changed ten times with boats out: nobody jumps** (`lily-boats-change.test.js`).
6. **Quay put down, taken away, a step back and forward in every order** (`tests/core/park/water.test.js`).
7. **Riders over stall or tree:** the painter decides per pixel by depth, so what stands nearer covers them; not measured.
8. **Films:** shown in the thread.
9. **`npm run clip`** was only run after the push. One kind more gives other thrown parks, and three of them turned the
   check on GitHub red (thrown 82 and 147 at `22046d8`, thrown 82 at `d1fcf51`), none with boats in it. All three were
   ducklings and are mended since `8da87f4`: planned again from the same parks, nobody is nearer or inside.
10. **No child waits longer:** the boats' pictures were fetched before the park was shown, also with no quay: 0.13 s more
    on a slowed processor. A later set of which no ride stands now comes after the park (`render/park/index.js`); measured
    in turns with the build before the boats, the park is ready as soon as then.

## Lessons

- What is shown before letting go is what letting go does: a refused quay shows where it can go by the park's own rules.
- Nothing is drawn where it is not: the water stays visible while boats of an old way are still on it.

## Not checked

- On a real iPad or phone, by a child, in rain, snow, feasts or with ghosts.
- Sounds are not judged by ear.

## Changes made in files of others

- `core/day/rides.js` (day planner): a boat ride's round is as long as its way.
- `core/park/grid.js`, `place.js`, `time.js`, `shared/first-days.js`: boats keep off what leans; the ride comes with water.
- `render/park/`, `render/along/`, `app/along-where.js`, `app/building-ask.js`, `contracts*`: drawing, riding along and showing why not.
- `tests/core/park/turning.test.js` (TU): quays get water behind them; a quay does not turn where it stands.

## Still wanted, by others

- `core/wishes` (WE): rabbits, moles and who is tired love the boats.
- `art/models/rides/form.js` (R1): the widest visitor brushes the gate posts, at every ride.
- `core/park/place.js`: weigh a free front for a quay, as for a counter.

## What would suit the other Pip games

Showing why something is refused by letting the thing in the way wiggle.
