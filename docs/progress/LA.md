# LA Land, sea and clouds

Status: done.

`createLand(painter)` in `src/render/land/` draws the island: the ground, what grows, the wonders, the lamps beside the paths,
the sleeping giants under their clouds and the moment the clouds blow away. `render/park/` calls `setPark`, `changed`, `frame`,
`standing`, `extra`, `aside`, `blow` and `clouded`. The models are in `art/models/land/`, and the pictures in the set `land`.

## The "Done when" lines

- **A set of its own, `land`.** Gate, posts, clouds, mountain, arch, lighthouse, big tree and big flower: 4.7 of 5 MB
  (`node tools/pack/run.mjs`, held by `tests/tools/pack`). `common` went to 1.9 MB of its 4. The mountain lost its baked shadow
  for this; its foot is not cut off.
- **Beside the sketch at three zooms.** `node tests/render/land/look.mjs <folder>` draws the sketch park and a new park at
  three zooms, by day and in the evening. They were put beside the sketch and looked at. Whether it is at least as beautiful is
  a judgement, and it was shown for that.
- **In grey.** A path (small light stones), a yard (darker paving with a kerb) and grass can be told apart in the grey sheets.
- **A path that grows, no step over 8 ms.** Our own work for the frames after a path is put down, sketch park, in headless
  Chromium without a graphics chip: on the build machine median 0.5 ms and at most 4 ms. With the processor six times slower:
  median 2.4 to 3.7 ms, nine in ten within 10 ms, the slowest about 20 ms. So the line is met on the build machine and not in
  every frame at six times slower. A change is spread over three frames: read the park, draw the ground, place what stands.
- **Clouds away in calm motion too.** In calm motion they fade where they are, without wind, whirl or specks, in 6 s instead
  of 9. A film of both was made with `node tests/render/land/film.mjs <folder>` and looked at.
- **Inside the drawings of GL's budget.** 6 to 10 drawing calls for the standing park, new and sketch, at three zooms (45
  allowed).

## Also built

- Six kinds of ground with their edges, worn and trodden paths, paved yards, puddles, and a sea with shallows, foam and a slow
  rolling line. Colours come from rows of the palette.
- The gate has places to hang decoration (`hang` in its picture). Its turning bars looked like little people, so they are low
  barriers that stand open.
- What grows by itself makes way for what a child holds over it (`aside`).
- Rows 248 to 250 of the palette are the land's: two paler ones for what lies under a cloud, one for the clouds, which turn
  dusky mauve with a pink side in the evening.
- Clouds hang low before the face of the sleeping elephant, so that it shows. `render/giants/` draws her.

With GL's agreement three of its files changed: the map carries yards and wear (`src/render/gl/index.js`), and the colours and
shader of the land (`land-colours.js`, `land-shader.js`). The bytes are in `contracts.js` (`GroundByte`).

## The lines of docs/lessons.md

No line names LA. The general ones that count here:

- Too fast: the sea and the foam move slowly; a blow takes 9 s and starts with 3 s of stars before a cloud leaves.
- Memory counted in a test from the start: the share of `land`.
- Look at everything in grey: done, see above.
- A function that nobody calls is not done: `render/park/` calls `frame`, `standing`, `extra`, `aside`, `blow` and `clouded`.

## Not checked

No real iPad or phone, and no frames per second. The land was not looked at in WebKit (`tests/e2e/gl.e2e.mjs` does not load
`land`). The blow was seen on the test page only, not by opening an area with hearts in the game. No sound was heard. The free
island was not looked at.

## Changes needed in files of others

- **GL, `src/app/warm-up.js`:** load `land` beside `common` behind the start screen, so that the first park does not wait.
- **GL, `tests/render/gl/compare.mjs`:** against the sketch it now reports up to 12 near by (the limit was 4). In the picture
  looked at, trees, flowers, fences and rides differ, which are newer drawings. It needs a new way to compare, or a new limit.
- **EL:** nothing draws the pictures `s0` to `s3` of the sleeping elephant any more.
- **FR:** `design.md` says the free island has no clouds, but `newState('free')` opens only the areas of version 1, so clouds
  stay over the other four. One of the two should change.

## Other Pip games

A thing whose colour has to change at one moment (dusk, a theme, weather) gets a row of the palette of its own; no shader and
no picture has to know about it.
