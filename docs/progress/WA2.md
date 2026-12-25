# WA2 Water on the screen

Status: done, but for the one run on the old iPad. A child cannot draw water yet (WA3), and no boats sail (WA4).

## What is there

- `render/gl/water.js`: the water, as a part of the land's one drawing. It lies 0.15 tile under the grass, with a bank of earth on the far
  sides, a rim of flat stones (white under snow), strokes along the screen, rings of rain (calm: still), the sky of the evening in pink and
  violet strokes, and a warm streak under each lamp that has water within two tiles below it on the screen. The round glow of the lamps
  stays off the water. In snow the water is paler and cooler. No mirror image, no pictures.
- `render/land/bridges.js`: flat decks of planks with posts, and arches with ramps and a railing over the way of the boats. Which is which
  comes from `core/park/bridges.js`. `land.lift(x, y)` raises visitors, stall friends on their way, Pip and his flag, and litter.
- `render/land/`: water in the map, no stones under a ramp, water that runs in a tile every 40 ms (at most a second; calm: at once), and
  the lamps beside water (`mirrors.js`, at most 16).
- The measuring page has a lake that fills the screen, with lamps and two bridges, at noon and in the evening.

## The "Done when" lines

1. **Dusk:** measured on a screenshot: the water has 83% of the light of the paths beside it. A lamp behind the water shows as a warm
   streak that starts at the bank and dies out.
2. **Looked at:** four sides by day, dusk, evening and Christmas snow; rain; Halloween and Chinese New Year; grey; 375x667 and 1024x768.
   Not every side for every one of these.
3. **A park without water:** the same park drawn before and after, with the clock held still, at noon, dusk and evening: not one pixel
   differs.
4. **Feet:** `tests/render/land/bridges.test.js` holds every corner of every plank against `lift`: within 0.03 tile. A walk over an arch
   was looked at frame by frame.
5. **Bridges:** 150 triangles for a tile of arch or ramp (room 216), at most 56 for a tile of deck (room 60); 80 tiles of arch are
   1.7 MB (room 2).
6. **Riding along:** water and bridges seen from a coaster over a lake.
7. **The old iPad:** not measured. The page is ready.

## Lessons

- Looked at in the real game, not on a page of its own. In grey the bank and the strokes tell water from grass.
- No shader builds an array with a constructor; the lamps are a uniform array of 16.
- The shader that riding along borrows gets every new uniform (`render/along/scene.js`); both programs were compiled in Chromium.

## Not checked

- No real tablet or phone; no WebKit on this machine (GitHub runs it).
- How fast water draws on an old iPad. In the trial a lake that fills the screen cost 24% more on a machine without a graphics chip.
- Arches were looked at with boats lent to the teacups: no ride has boats before WA4.
- A thought bubble of a guest on a bridge stands about half a tile low, as `app/guests.js` asks for its height itself.

## Changes needed elsewhere

- WA4: what is seen under an arch from a boat (the deck has no underside), and posts beside a wide boat.
- GU: `app/guests.js` could take the height from `view.spotOf`, which has it now.

## What suits the other Pip games

Nothing that can be taken over as it is.
