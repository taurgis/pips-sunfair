# VW Four sides, and turning the view

Status: done, with the lines under "Not met" and "Not checked" open. Every ride and stall that can turn looks four
ways, and two fingers, a button with a small island, `E` and `Q` turn the park a quarter at a time.

The sides seen from another way are made on the device from the shapes that were already downloaded: nothing more is
baked and nothing is mirrored. How it behaves and how it is built: [view.md](../view.md).

## The "Done when" lines

1. **From the front, the same picture as before.** Compared with the version before the painter turned, clock held, by
   day, at dusk and in the evening, all areas open. The two differ in no more pixels than two runs of the same code do
   (sway and bob). Not shown pixel for pixel. Since then the clouds moved on purpose, also from the front (below).
2. **Every side, by day, evening, snow and themes.** The twelve kinds in four faces were looked at (TU did it again
   with the three themes). The park was looked at in all four views; the three themes on two sides each. Not all
   sixteen sums of face and view beside each other.
3. **Fingers, button, keys:** `tests/input/twist.test.js` and `tests/app/look-round.test.js` for the thresholds, and
   real touches in the built game at 1024x768 and 375x667. In calm motion a fade and no turning.
4. **What was lit is what comes:** one function answers both, and it asks the painter where a thing is seen.
5. **Memory:** the painter counts 47 MB for the fullest park from the front and 66 to 69 MB on the other sides (a short
   run of the measuring page, no graphics chip). The pictures of other sides are held to 8 MB. A lost graphics context
   comes back in the view that it had.
6. **The day, the save and the tiles know nothing of the view:** the park is painted turned and nothing else turns. A
   photo does keep its side, as view.md asks. `e2e` and `clip`: see the checks of the last push.
7. **Measuring page:** `?only=game` turns the full park a quarter at a time and writes pictures a second, work and
   memory for each side.
8. **Films:** a park by day, in the evening and on a phone, shown in the thread of this package.
9. **Clouds:** none covers any open land from any side. `tests/render/land/land.test.js` checks each cloud of each side
   against each open tile. Where a cloud would, it hangs lower, is smaller, gives way into the closed land or is left out.

## Not met

- A friend at the counter of a turned view only stands: the pictures of serving face one way.
- A sleeping giant's head has free room from the front only.
- What drips off a shelter is left out in a turned view.
- 2,000 taps in each view were not run as a test.

## docs/lessons.md

- A finger never has to aim: two fingers that move a little zoom, only a clear twist turns, and a small rest glides back.
- No park is ever lost: the park and its save are the same in every view; a photo only adds its side.

## Not checked

- No real phone or iPad, no child. Frames a second while turning, and no step over 50 ms at twelve times slower.
- That no frame of a turn in the fullest park is blank: looked at in films, not measured.

## Changes in files of others

Made here, for their owners to know:

- `src/shared/first-days.js`, `src/app/coach.js`: the button comes with the camera on the first day, or once turned.
- `src/platform/save-shape.js`, `src/app/{album,moment,past}.js`: a photo keeps its side (`Snapshot.side`).
- `tools/bake/shapes.mjs`, `art/kit/markers.js`, `art/models/rides/station.js`: a run of fence knows its height.
- `src/render/land/`: how the clouds hang (from the front too).
- `measure/game.js`, `measure/game-view.js` (M0): the page turns the view.
- `tests/e2e/first-day.e2e.mjs`: the child that uses the keys lets go of a ride that it took up by chance.

Wished for:

- D2, child test: turn the park twice, then "where is your ice cream stall?" and "how do you get back?"

## For the other Pip games

A view that turns in quarters with two fingers, a button that is also the compass, and a test that nothing of the
scenery covers what the child built.
