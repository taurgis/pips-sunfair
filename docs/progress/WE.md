# WE Weather and evening

Status: done.

## What is there

- **The shower** (`src/render/sky/weather.js`): the hours are `rainOf` of the day itself. The sky greys 55 ticks before, the ground stays wet after. On the sun's arc the dark stretch and a small cloud show it from the morning on (`src/ui/play/shower.js`), with words for a screen reader in Dutch and English. Dark clouds come in over the western sea.
- **Umbrellas** (`art/models/things/umbrella.js`, `src/render/sky/walkers.js`): about as wide as a head with the ears folded, in several colours from paint. Ducks and penguins take none. An umbrella goes high, goes half in or folds when somebody comes within reach (`brollies.js`, `awnings.js` for stalls, parasols and lamp posts).
- **Puddles:** ducks stamp in them, penguins hop with both feet. Their colour is in `src/render/gl/land-shader.js`, changed with the leave of GL.
- **Warm air and glints**, **hearts** that drift to the next closed area, a **rainbow** for a short while after the shower.
- **Evening:** the lamps of the land come on one after the other, then the fireworks, about 80 seconds after the sun has set the lamps going: one glowing trail, single rockets, pairs, and a bouquet of seven. Balls and gold willows, with a heart and a star in between, each with a white heart, a tail and a soft light in its colour on the park below. They burst above what the child looks at, clear of the arc and the buttons. Shapes, colours and order are lists in `fireworks-look.js`; a feast passes other colours and a shape for the special rockets to `fireworks()` (TH1 wires it). The light under a burst is a soft spark, a spark with a negative size, drawn by a few lines in `src/render/gl/effect-shaders.js`, changed with the leave of TH1. While the fireworks go, the balloons over the park fade out and the building buttons turn faint; a tap brings them back at once (`app/day-air.js` sets `play--fireworks`, `ui/play/shower.css` does the rest; `tests/app/day-air.test.js`).

## Done when

1. **Rain, shade and puddles are where the plan has it.** `tests/render/sky/weather.test.js`: the rain falls only in the hours of the day, on every rainy day; the puddles that walkers like are the ones that are drawn; the shade falls left in the morning and right in the evening.
2. **Budgets on a rainy evening.** In the park of `#look`, with rain: 15 to 16 drawings of the 80 (20 at the start of a dry evening), about 41 MB of picture memory on a tablet. The work of the sky for 399 visitors in the rain: 0.3 to 0.4 ms a frame against 0.1 ms without it, in Node on a fast machine. The fireworks at their fullest are 4,000 squares in one drawing, 0.2 ms a frame to work out. The umbrella keeps `common` within its share (the pack test).
3. **Calm motion.** Fireworks come as soft shapes that do not fly, umbrellas open without easing, the duck's stamp is a quiet ring. Looked at with reduced motion.
4. **No flash.** Measured on the films: at most 10% of the picture gets more than 20% brighter within a third of a second, in the fireworks (limit 25%). `evening.test.js` holds the size of the sparks and the strength of the light under them.
5. **A film from morning to night:** two films, the whole shower and the evening, shown in the conversation. They run about twice as fast as the game; the film of the fireworks runs at its speed.

## Lessons

- **What was, stays.** Shower, lamps, fireworks and rainbow follow from the tick (and the day) alone, so the sun can go back through them. Nothing of WE is read by the day.
- **A solved park stays solved:** WE gives other days a face, and asks nothing of the child.
- **Nobody passes through anybody:** the umbrellas are new in what people carry, so `tests/render/sky/umbrellas.test.js` checks them against the model at every tick of a shower: shade, shade, handle, head and lamp post. Without the rule the test finds thousands of crossings. With it, 99 of 100 umbrellas are open in the park of `#look`; 3 of 7,303 times one is folded.

## Not checked

- No real iPad and no real phone: frames a second are not known.
- The sound of rain and rockets by ear.
- Rainbow: the sea is not in view from where one looks, so it spans the top of the screen instead of the sea.
- Wet ground is darker; it is not shinier. Only the puddles shine.

## Changes needed in files of others

- **GL:** shine on wet paving, if wanted. `tests/render/gl/park-page.js` still names `brolr` and `brolb`.
- **AR:** `tools/gallery/old.js` still names them too.
- **LA or D1:** lamps that a child puts down do not come on one after the other; only those of the land do.

## For the other Pip games

- The fireworks follow from the tick and need only the painter's sparks: a game with an end of the day could take them.
