# GL Drawing

Status: done, with three lines not met as written: our own work for a standing park, one outline of baked against live,
and the comparison with the sketch once others had redrawn the models. Step 5 (what the iPad asks for) waits for an
answer from a real iPad.

`src/render/gl/` is the painter of the contract, in WebGL2 without a library: still blocks, moving pictures, floors,
shadows, lamps, rows of paint, three sizes and qualities, sets brought in pieces, and what moves on a ride drawn live from
its shape (`Painter.live`). `src/render/sky/light.js` says what the light is at each moment. Measure with
`node tools/pack/run.mjs`, then `node tests/render/gl/cost.mjs` and `node tests/render/gl/compare.mjs <folder>`.

## The "Done when" lines

All numbers are from the build machine, which has no graphics chip.

- **Beside the sketch at six moments and three zooms, a mean difference of at most 4 of 255.** Met on the models of the
  sketch: all 18 views at most 3.90 of 255, and the pictures were looked at side by side. Since then two things moved it,
  both on purpose. The evening light was changed as asked (warm lamp light, fuller glow): with the first pictures of the
  game, day is at most 3.55 and the near evening views are now 6 to 10. And others redrew trees, rides, stalls, land and
  visitors, so with today's pictures the near views differ by 11 to 14: that measures the models, not the painter.
- **Everything under 75 MB with all sets.** 48 MB standing, 54 MB with twelve rides turning live.
- **At most 45 drawings for a standing park in the slowest view.** 16 (the browser test holds 45).
- **Own work under 1 ms at six times slower.** **Not met:** the middle frame is 1.0 to 1.7 ms, 95 of 100 under 3.3 ms. The
  sketch measured the same way takes 1.4 ms. What it means on the old iPad is not known.
- **No step of loading over 16 ms.** The longest of 76 steps: 12 to 16 ms between runs, so there is little room.
- **In WebKit as well as Chromium.** `tests/e2e/gl.e2e.mjs` runs in both; WebKit only on GitHub. The comparison and the
  measurements were made in Chromium only.
- **A baked and a live figure differ by at most one pixel at the outline.** Carousel, rabbit and duck: yes. The teacups
  reach 8 pixels further live than their baked picture did, because a live part takes the size of shape of its size of
  picture. Nobody sees both at once since rides moved to live.
- **Twelve rides with riders: 4 drawings and at most 1.5 ms.** 4 drawings more, and 1.0 to 1.2 ms more.
- **At most 25 pixels of a ride of 8,000 flicker.** 21 on a ride of 8,800 pixels (the carousel at zoom 0.5, 240 frames
  at 60 a second, a pixel that changes and changes back). At zoom 1: 81 of 57,000.

## The lessons

- **Memory and drawings counted from the first day:** `cost.mjs` counts them in every view; the browser test holds the
  drawings, and the shares of the sets are held by `tests/tools/pack`.
- **No graphics chip:** only our own work, drawings and long steps are reported; nothing about frames per second.
- **The first screen stuttered:** every program is made one a step before the first set is loaded.
- **Long steps from loading:** a picture comes in pieces, a few a frame.
- **What moves on a ride is drawn live**, and judged over time: the flicker count above; films are made by the ride
  packages.
- **A test with a time limit:** none of GL's tests has one; times are printed by `cost.mjs`, not asserted.

## What was added on the way

- In the evening a ride with live parts has one warm light, low over its floor, and every `lamp()` of a still model lights
  what stands near it, upright, besides its glow on the ground (architecture.md section 4).
- A point of a live shape is on the chip once: riders and elephant take 2.7 MB at every size, where their share is 4.
- What `sways` leans with the wind.

## What was not checked

- No real iPad, and so no frames per second and no heat. WebKit not on the build machine.
- The lamps of the stalls with the stalls as T1 will ship them: tried with a `lamp()` put into two of them for a picture.
- Visitors at a lit counter were not caught in a picture.

## Open

- **Far rides are not renewed less often** (step 4): every ride is drawn again each frame.
- **Holes for what stands in the way** (step 3): there is only the bit that draws a thing half away (`sheer`), which the
  caller sets.
- **Step 5,** what the iPad asks for, down the ladder: after the answer of M0's page on the oldest iPad.

## Changes needed in others' files

- T1: one or two `lamp()` markers in each stall and the toilet, so that they are lit in the evening.

## What would also suit the other Pip games

Bringing a picture to the graphics chip in pieces from an `ImageBitmap`: several times cheaper than from an image, and no
long step on an old iPad. It matters for a game that uploads large pictures.
