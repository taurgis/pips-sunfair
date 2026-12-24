# GL Drawing

Status: done, with three lines not met as written: our own work for a standing park, one outline of baked against live,
and the comparison with the sketch once others had redrawn the models. Of step 5 (what the iPad asks for) one of the
two first things is done.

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

## A speed round over the whole drawing

PK's way of measuring (420 visitors, 1024x768, six times slower, software graphics); others added to the game in between.

| | computing a frame | thrown away a frame |
| --- | --- | --- |
| the day runs, before and after | 19.8 and 11.5 ms | 400 and 169 KB |
| the sun dragged, before and after | 22.6 and 11.9 ms | 617 and 215 KB |

- What is far outside the view is not worked out (`render/park/view.js`), walks on rides are kept, and lists, colours
  and shapes are no longer made anew in every frame. 194 pictures of two parks, before and after: the same pixel for pixel.
- **Still over PK's 4 ms.** What is left is spread: where everybody is (`core/day/where.js`, about 2 ms), the sleeping
  elephant's rig (about 1 ms and a quarter of what is thrown away), the sun's arc, and many small parts.
- **The rides' small picture** was at most 1024 high, so a park of some twenty rides and more lost the moving parts of
  the last ones. It is now as large as the rides in view need (`gl/live-cells.js`). The fullest free island (40 rides,
  three trains, a coaster, a feast) up to 2560x1440 loses none, also with the limit of an old iPad. It takes more
  picture memory then: up to 1024 x 1350 for the small picture at 1024x768, and four times that for its samples.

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
- **Step 5,** what the iPad asks for: only the used part of the small picture is brought down to one pixel. Not done: the
  live shadows ten times a second. They are drawn into the same picture as all other shadows, so it needs a picture of
  their own, and a shadow that lags its ride would be seen.

## Changes needed in others' files

- T1: one or two `lamp()` markers in each stall and the toilet, so that they are lit in the evening.

## What would also suit the other Pip games

Bringing a picture to the graphics chip in pieces from an `ImageBitmap`: several times cheaper than from an image, and no
long step on an old iPad. It matters for a game that uploads large pictures.

## Triangles of live rides in the fullest island

FR's park (`version1` in `tests/app/full-island.js`), counted in the game at twelve places and two times of day, the worst frame.
In triangles sent for the rides, without their shadows:

| Screen and zoom | Before | After |
| --- | --- | --- |
| 1024x768, close (1.6 / 1 / 0.75) | 99,000 / 171,000 / 226,000 | 54,000 / 103,000 / 146,000 |
| 1024x768, middle (0.5) and far (0.2) | 115,000 and 64,000 | 110,000 and 57,000 |
| 375x667, close (1.6 / 1 / 0.75) | 61,000 / 119,000 / 132,000 | 29,000 / 47,000 / 76,000 |
| 375x667, middle (0.5) and far (0.2) | 86,000 and 62,000 | 72,000 and 56,000 |

- **Outside the screen** nothing is sent any more, neither a part nor its shadow (`render/gl/live-cull.js`). Not a pixel differs.
- **Riders** have 600 triangles close by instead of 1,050. The teacup, the swan boat and the giraffe's head are lighter, and the carousel's horses and pole
  only at the smallest size. Compared picture by picture: single pixels differ.
- **45,000 is not met**, and cannot be with this many rides: one size coarser everywhere gives 87,000 on the tablet and is already to be seen, the coarsest
  about 57,000 and takes feet, ears and rods away.
- Not tried: blocks of 16 instead of 32 (padding is 3 to 11 %), and drawing the live picture less often.
- Not measured on an iPad.
