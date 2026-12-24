# How to make a model

A model is a file under `art/models/` whose default export has a `name`, a `set` and `frames`. The bake finds it by itself: there is no list to add it to. Before you build, look up the real thing: a ride has its sheet in [`rides/`](rides/README.md), an animal is made as it really moves.

```js
/** @file A small fountain with a lamp. */
import { cyl, floor, group, lamp, mesh, ringRim, role, turns } from '../../kit/index.js';

const basin = () => [
  floor(mesh([cyl(0.6, 0.6, 0.08, '#e9d3a4', [0, 0.04, 0])])),
  mesh([cyl(0.4, 0.45, 0.25, role('base'), [0, 0.2, 0]), cyl(0.07, 0.09, 0.6, role('post'), [0, 0.6, 0])]),
];
const water = (p) => mesh([cyl(0.3 + 0.05 * Math.sin(p * Math.PI * 2), 0.3, 0.06, '#8fd8f8', [0, 0.34, 0])]);

export default {
  name: 'spout', set: 'common', casts: true,
  frames: {
    e: () => group(...basin(), water(0), ringRim(0.42, 0.32, 12), lamp(0, 0.95, 0)),
    ...turns(8, (p) => group(...basin(), water(p))),
  },
};
```

## Measures
One unit is one tile, about 1.2 m. `y` is up and the model stands on 0. It looks at `+z`, towards the child; on the screen `x` runs right and down, `z` left and down. A visitor is about 0.6 high. **Finish it from all sides, below and inside too:** the ride sees what the park does not.

## The model
| Field | What |
| --- | --- |
| `name` | One name for one model. It is the name of its files, and of its kind in `shared/catalog/` |
| `set` | What it is loaded with, and in whose share of the memory it counts ([architecture.md](architecture.md) section 8): `common`, `land`, `pip`, `visitors`, `meadow`, `garden`, `coaster`, `<giant>-asleep`, `<giant>-awake`, an area, `theme-<name>` for what a theme hangs up (at most 1 MB) |
| `frames` | Name to a function that gives a Three.js object. `e` stands still, `e1` and `e2` are other versions of it (one for each tile); a round is `turns(n, make)`, names `0` to `n-1`; a fence or hedge also has `n`, `ne`, `se`, `sw`, `nw` and `x` |
| `live: true` | A part that moves on a ride: it has `shapes` and no `frames`. See below |
| `casts` | A large thing: 13 baked shadows. Small things do without |
| `outline: false` | A body: nobody has to walk round it |
| `shapes` | Name to a function, as `frames`: what is drawn live and what the ride along sees. Without it, one shape of what stands still. See below |
| `ride: { big, keep }` | How fine a shape is: `big` times the triangles of a small thing (rides 6, giants 9), and `keep` at least |

A part that moves on a ride (a car, a boat, a gondola, a roof that turns) is **a model of its own** with `live: true`: it has a shape and no pictures, and the still picture is made without it ([architecture.md](architecture.md) section 4, "What moves on a ride").

## Shapes and colours
Everything comes from `art/kit/index.js`: `box`, `cyl`, `cone`, `ball`, `nub`, `donut`, `striped`, `tube`, `rod`, joined by `mesh`, placed with `group` and `at`. The ink lines come by themselves. `floor(object)` marks a flat part that others stand on; it is drawn before everybody.

- A `'#rrggbb'` becomes the nearest colour of `src/shared/palette.js`. `INK` is for eyes and mouths.
- **`role('roof1')`** is for what paint and themes change: `roof1 roof2 trim post base car1 car2 cloth leaf bloom`, each also `'light'` and `'dark'`. Use them for every roof, pole, base, car, cloth and leaf. A role has the same colour in every model.
- **Only what you name a lamp glows:** give a bulb, a lantern or a lit window the colour `glowing('#ffe08a')`, and it shines in the evening with a halo. No colour does that by itself. `lamp(x, height, z, radius)` adds its light on the ground.

## Places on a model
| Call | What it is for |
| --- | --- |
| `seat(x, height, z, turn, way)` | Where a visitor sits: `sit`, `straddle`, `stand`, `slide`, `none`. A turn of 0 looks to `+z`, a quarter to `+x`. Rides are baked empty |
| `head(x, height, z, turn)` | Where a hat goes on a body, in every frame |
| `rim(points)`, `ringRim(radius, height, n)` | An edge to hang a string from |
| `topPoint`, `postPoint`, `frontPoint` | On top, on a pole, on something seen from the front |
| `footPoint(x, z)` | On the ground, inside the model's own outline; the bake refuses one outside |

The points for a theme are read from the frame `e` and belong on what stands still: every ride, stall, lamp, tree, gate and station has some. A marker moves with the part that it is put into.

## Shapes
The bake also writes `<name>.shape.bin`: the same model with fewer triangles in three sizes, with the same numbers of colours (`ShapeHead` in the contract). The park draws live parts and riders from it, in its own pixels (near 64, middle 32, far 16 to a tile), and the ride along shows everything with it. `tools/pack` puts the shapes of a set together in `<set>.shapes.bin` (`SetSheet.shapes`).

- A model that needs more than one shape lists them in `shapes`: a part that moves by itself, a body that sits and stands.
- A visitor has a shape to stand, `<look>.stand`, and for the ways of sitting `<look>.sit`, `<look>.straddle` and `<look>.slide`.
- A mesh with `userData.part = n` is a part that the ride can move alone, such as a foot.
- A small live part keeps at least 400, 200 and 60 triangles, so that legs and poles stay; a body 600, 300 and 90. Eyes and mouths (`INK`) stay at every size.
- A body with `head()` has that point in its shapes too, for a hat. Colours that have a role keep their number, so paint reaches them.

## Baking and looking
```bash
npm run bake spout          # writes art/baked/common/spout.png, .json and .shape.bin (live: no .png): commit them with the model
npm run bake -- --check     # is everything baked up to date? CI runs this
npm run dev                 # packs the sheets and starts the game
```
With `npm run dev` running, open **`/tools/gallery.html`** and pick the model. It shows its shape turning as the park draws it live, large from four sides, as the ride shows it (drag to turn), and all its frames, floor and shadows, with the memory and triangles that it takes. Look in grey too. Switch on the points to see where a theme hangs things and where a hat goes, and the loud colours: what does not turn loud keeps its colour under paint and themes. "Old beside new" shows the pictures of the first pixel park beside ours.

For a live part, look at the turning one at size middle: that is what the child sees most. A rod thinner than about 0.02 (its radius) can be gone there at some turns.

A change in `tools/bake/` or in the palette makes every baked file stale: then bake all of them again, after your rebase.

A picture has no colours of its own: red is the number of a colour, green how it takes light, blue how near it is (`BakedModel` in `src/contracts/picture.js`). `npm test` adds up the memory of each set ([`architecture.md`](architecture.md) section 8).

## How to make a ride
A ride is a set of files with its name ([`architecture.md`](architecture.md) section 2). Start with its sheet in [`rides/`](rides/README.md) and the drawing in it. The form that all rides share is in two files: `src/render/rides/form.js` (numbers: movement, places, walking on and off) and `art/models/rides/form.js` (what stands round a ride: `step`, `around` for the fence and its two gates, `booth`, and the friend in it).

**Still and moving.** What stands still is the model with the ride's name, a picture. Everything that turns, swings or travels is drawn live from its shape: a model of its own with `live: true`, no `frames` and its `shapes`, and `livePart()` gives it its place, its exact turn, and pitch and roll at every moment (`RidePart` in the contract). Only what keeps one look at one place is a picture among the parts (`place()`), such as the friend in the booth. A seat unit (horse, chariot, swan) knows nothing of the movement that carries it: the ride places it on a mounting point, so that a later ride can put it on another one.

**Movement** is `render/rides/<kind>.js`, made with `rideShow()`:
- `parts(k, round, calm, t)` says which model stands where, with its height and how it is turned. The park and the ride along draw the same parts.
- `seat(n, k, round, calm, t)` says where a seat is and where its rider looks. `rideShow` makes `carry` from it, and `rider`: the walk from the entrance to the seat and from the seat to the exit. That walk goes round a ring (`way: { spec, ring, floor, avoid }`); a ride where people walk otherwise gives `way.path(side, seat, n)`.
- **Smooth:** every number follows from `k` without steps: never round a turn or a place, the painter does that. At normal zoom and full speed no point moves more than 2 pixels between two pictures, and there are at least 20 different ones a second.
- **Who sits on what:** the ride says for each seat which part carries it (`on(seat)` of `rideShow`), so that rider and horse move by the same whole pixels. Riders come with their own `paint`; the ride never colours them.
- **Triangles:** the ride with all its riders at most 4,500 in the middle size, 9,000 in the finest, 600 in the coarsest. A rider is about 300 in the middle size. The sunflower wheel may have 5,400 there: twelve riders alone cost 3,768.
- `k` runs from 0 to 1 while the ride moves. `soft(k, up, down)` starts and stops it softly, `speedOf` gives the speed for sound.
- It stops where it can be boarded. Ending in the same place every round is the simplest way.
- `calm` is the calm version: slower, and without bobbing or swinging.

**Time.** `spec.round` in `shared/catalog/rides/<kind>.js` is `GET_ON` (10 ticks) + the ticks it moves + `GET_OFF` (10).

**Sitting.** `src/shared/seats.js` holds the numbers that the ride models and the animal models both keep to: astride (legs, paws, how far the pole is) and side by side. A figure's floor is where it sits.

**Room.** The door and the exit of the lot (`shared/catalog/yard.js`) are at the front right and the front left. `lotOf(spec)` gives them, with the fence and the booth, from the middle of the ride. The line waits 0.2 tile in front of the fence: nothing of the ride comes nearer than that.

**Its page.** `node tools/ride-sheet.mjs <kind>` puts the ride beside its sheet on one page (`dist/ride-sheet/<kind>/`): from four sides, a round, from a seat, level beside the drawing, and every point of the sheet with a yes or a reason, which you write in `tools/ride-sheet/<kind>.js`. How its seats sit stands in `POSTURES` of `tools/ride-sheet/scene.mjs`. `--film` films a round with the painter of the game, by day and in the evening (needs ffmpeg); it reads the postures from the `seat()` marks of the still model, which the park reads too.

**Themes.** The still model carries the points to hang things from: `ringRim` round the roof, `topPoint`, `postPoint`, `footPoint`. Colours that paint and themes change are roles.

## Running and testing the whole game
| What | How |
| --- | --- |
| Play it | `npm run dev`. The build as it goes online: `npm run build && npm run preview` |
| A full park to look at | `#look` at the end of the address, with `npm run dev` only. Nothing of it is saved |
| All checks | `npm run verify`; in the browser `npm run e2e` (WebKit runs on GitHub) |
| Drive the game from a test | Set `window.__PIP_TEST__` before the page loads; it gets `peek()`: tick, rides, `screenOf(x, y)`, what the painter counted |
| A whole day in seconds | Step `performance.now` and `requestAnimationFrame` by hand and leave out the draw calls: `tests/e2e/first-day.e2e.mjs` |
| The budget of a first day | `tests/e2e/budget.e2e.mjs` prints drawings, triangles, picture memory and what is sent |
| The child test | [playtest.md](playtest.md) |
