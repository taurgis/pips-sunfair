# Rides that move live, in the pixels of the park

A trial of one evening that settled how rides move ([`../../research/smooth.md`](../../research/smooth.md)): the carousel and the wheel of the first pixel park, taken apart, in four ways beside each other. For GL, M0 and whoever wonders why a part looks as it does.

`cd docs/reference/live; ROOT=$PWD/site node look.mjs` draws all four in `out/look.png`. `node measure.mjs` counts pictures a second and pixels that flicker, `node cost.mjs B` our own work with twelve rides at six times slower.

| File | What |
| --- | --- |
| `site/t.js` | Everything. Programs `tri` (all triangles of all rides, one drawing), `res` (four samples become one pixel), `pic` (puts pictures on the land; with `uInk` it also draws the ink line) |
| `parts.mjs` | The two rides, taken apart |
| `site/{sheet.png,data.json,shapes.bin}` | Pictures and shapes as they were that evening. `make.mjs` shows how they were made and does not run any more |

**What to take over**
1. **One drawing for all rides.** An instance is a block of 32 triangles of one part: where its corners begin and which pose. Corners and poses are read with `texelFetch`. The last block of a part is filled up with nothing.
2. **The small picture** has 2 by 2 samples for each pixel, and the same three numbers as a baked picture: colour, light code, depth. The fourth byte is the number of the part in its ride. The most frequent colour wins, the dark of eyes counts three times, empty when fewer than two samples are filled.
3. **Ink:** as in the bake where the depth jumps, and besides wherever two parts of a ride meet, on the pixel of the one behind. Without it horses melt into the floor.
4. **Whole pixels:** the place of a small part is rounded on the screen, and who sits on it moves over the same bit. That halves the flicker.
5. A ride gets its own piece of the small picture, which stays valid until it is drawn anew.

**What the game does otherwise**
- Each part has a row of paint (`RidePart.paint`), looked up by the number of the part. Here everything has row 0.
- Live parts throw their own shadow: the coarsest size, laid flat. Here a baked shadow of the whole ride.
- The small picture is 512 by 512 pixels, not 1024 by 512, and its depth needs 16 bits.
- Riders: about 300 triangles. Here 450 to 520, because 170 was too few.
- Twelve rides here take 72,000 triangles, more than the budget of 45,000 (architecture.md section 8): roof and wheel are hardly simplified.

**Not measured:** a real graphics chip. M0 does that.
