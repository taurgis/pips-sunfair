# The park in pixels

The sketch of 24 December 2026. The owner played it and chose this look. It has six areas, 420 visitors, 40 rides, coasters from one stroke, evening, rain, following, an album, and riding along on a coaster in 3D. The owner has not judged the ride yet.

**Not in it:** the building cart, friends on a bench, regular guests, tricks of giants, the free island.

Try it with any small server in `site/`, such as `npx vite docs/reference/park/site`. `#eigen` at the end of the address starts an empty island. `node tools/look.mjs` in this folder makes a picture of the park and one of the start of a ride.

| Folder | What |
| --- | --- |
| `site/js/` | The game: `world.js` (the land), `park.js` (building), `big-rules.js` and `crowd.js` (the day), `coaster.js`, `scene.js` (what goes into the picture), `draw.js` (WebGL2), `light.js`, `play.js` (the loop and the finger), `follow.js`, `album.js`, `giants.js` |
| `site/js/sheet.js`, `site/img/` | Where each picture lies in the sheets, and the sheets |
| `site/js/rail-room.js`, `ride-time.js` | A track goes round what stands there, on real shapes; the train leaves and stops softly |
| `site/ride/` | Riding along. `view.js`: one camera that goes from the slanted picture to the seat without a cut. `path.js`: the way of the car and the eyes, smoothed; it never tilts. `draw3d.js`, `glsl.js`: drawing. `friend.js`: Pip in the front car, alive. `around.js`: who and what stands where. `clear.js`: distance to every triangle. `ride.js`: getting on, riding, getting off, the calm version. `shapes.bin`: the models |
| `bake/` | The models in Three.js and the page that turns them into pictures: `kit.js` (shapes and colours), `models1.js`, `models2.js`, `elephant.js`, `shadows.js`, `bake.js` |
| `tools/` | Baking, looking, measuring. `clip.mjs` and `clipown.mjs`: does anybody stand in anything. `free.mjs` and `ownfree.mjs`: does anything touch the car or the eyes. `seam.mjs`: how alike the two pictures are at the change. `pip.mjs`: what Pip does. `calls.mjs`: what the drawings are. `calm.mjs`, `cost.mjs`: how fast it turns, what it costs. `index-colours.py`: the trial with colour numbers |
| `sums/` | Playing days by program: how fast hearts come, what helps, which kinds of days. `*.txt` is what came out |
| `out/masks.json` | The outlines of everything at the height of a visitor, for `clip.mjs` |

**Known faults,** that the build does not take over:
- The models have the faults listed in [`docs/rides/`](../../rides/README.md).
- The day is worked out one visitor after the other, so putting something down moves everybody, before that moment too ([`docs/research/day.md`](../../research/day.md)).
- Seats are booked when deciding, so visitors overtake each other.
- Picture memory was 112 MB. With one byte a pixel for shadows it is 89, and 107 with the ride: still over the limit of 100.
- Riding along makes 71 to 130 drawings a picture with its shadows in the middle, 186 at most. The limit is 60. How to get there: [`docs/research/pictures.md`](../../research/pictures.md).
- In the ride the giants stand still, and there is no sound.
- Slopes of the coaster do not keep to [`docs/rides/coaster.md`](../../rides/coaster.md) yet: lifts go to 49 degrees, drops to 52.
- The bake pages fetch Three.js from a server; the game never does.
