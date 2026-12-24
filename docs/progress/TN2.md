# TN2 The train on the screen

Status: done, but for two lines that are not wholly met: the longest step on a slowed processor, and everything that
needs a real iPad.

A red kettle with a face, a mouse who drives and three baskets with striped roofs, on rails that lie where the finger
went. Everything that moves is drawn live from its shape (`render/trains/`); the rails, platforms and crossings are one
list of triangles for all trains of a park. The finger, the bells and the offer are in `app/rails*.js`.

## The "Done when" lines

- **Sheet, 3: the preview within 100 ms on the measuring iPad.** Not measured on an iPad. The work goes in slices of
  4 ms a picture, and the rails without their stops lie there as soon as the planner gives them.
- **Sheet, 6: at most 4,500 triangles at normal zoom, 9,000 close by, 600 from far, 1 MB of pictures.** With twelve
  riders 4,494 and 8,310, and from far 576, counted in the blocks of 32 that are drawn (tested). Pictures: under
  0.5 MB. Far out is the smallest drawn size: one plain shape for the kettle and for each basket, two blocks for a
  rider, no wheels, rods, lid, driver or faces (`art/models/train/far.js`, `RidePart.far`). The same shapes cast the
  shadow at every size. Looked at beside the near shapes, at the same moment: far out the train is the same spot of
  colours, and the shadow at the usual zoom is a little squarer. No riders showed in those pictures.
- **Sheet, 7: a row of pictures of one bend and of one stop.** A bend: every basket on the rails. A stop: looked at in
  the game, on a film with a visitor who gets on, rides and gets off; who goes first is the day's (TN1).
- **Sheet, 8: without colour.** Looked at in grey: the arms of a crossing up and down, the stop sign, the platform, the
  train and the rails under the finger, which have a light edge and the finger's line.
- **Every wheel on the rail in every bend.** Tested at every piece of a loop.
- **The movement test.** In a sixtieth of a second no part goes further than the train does, at every place of a loop;
  the units never touch in the tightest bend. The lap of honour is tested the same way.
- **Against the plan at 1,000 moments.** 1,200 moments in six parks with a train: every rider is in the basket of their
  seat, and nobody who walks or waits is in a unit of the drawn train or under a lowered arm (`day.test.js`).
- **Three trains cost at most 6 drawings:** 8 without a train, 14 with one and with three.
- **No step over 8 ms at six times slower.** Met for 95 of 100 pictures (6.3 ms with three trains). **The longest was
  18 ms,** once; without any train the longest of the same run was 9 ms. Measured without a graphics chip.
- **`clip` with the real outlines.** `npm run clip` measures the day with its own sizes (TN1). The seats are now the
  same numbers for the day and the picture (`BENCH`), and the drawn sizes are measured by the test above.
- **A film, and pictures at phone and tablet size and in grey.** Shown to the coordinator: the park, drawing and
  laying, getting on and off, the Christmas train by evening.

## Beyond the plan, asked for on the way

- While a finger draws, its line is white with a dark edge, and the rails under it are solid with a light edge.
- A line that does not fit shows the one that does, the view steps back until all of it is in sight, and a button
  says "like this it fits"; Pip then says "that doesn't fit, but this does" instead of naming what is in the way. The
  button stands by the offered line, near where the child drew, and never on a giant. Both texts are in all sixteen
  languages. Looked at in the browser at tablet and phone size.
- A train that was just laid is shown off: the strip closes, the view steps back until the whole railway is in it, the
  kettle whistles and the train does a lap of honour, also while the sun stands still (`render/trains/lap.js`,
  `app/rails-honour.js`). The day knows nothing of the lap. It stops short of a crossing where somebody stands.
- Lights of a feast along the roofs and a star on the bow.
- The whistle, the rattle over planks and the bell. Of several trains one whistles at a time, and a train far off the
  screen is hardly heard.

## The lessons

- **Animals move like real ones, never clip.** Looked up in the sheet of the park train. Riders sit to the waist, every
  face above the rim; distances are measured on the outlines.
- **Show the shape before the movements.** The kettle and one basket from four sides came first.
- **Movement as numbers.** Where the train is comes from the timetable of TN1; wheels, rods, lid, steam and arms
  follow from the tick, so the sun can be dragged either way.
- **Ears and tails too.** Seats are staggered for the ears.
- **Too fast.** The timetable's 2.4 m a second; the lap of honour takes at most 16 s.
- **Drawn live.** Yes. **Judged as a film** at 60 pictures a second.
- **One package makes a thing completely.** Facts, shape, movement, noise and name. Its sounds take no voice of the
  tune (`audio/voices/train.js`).
- **A ride from the slanted side.** Kettle and basket looked at from four sides. Riding along is RS.
- **Grey.** See above.

## Not checked

- The sounds were measured for loudness, not judged by ear.
- No real iPad and no real phone, no child.
- In calm motion the lap of honour is driven too, without the hopping lid.
- The riders on a dressed train wear no hats.

## Changes in files of others

- `render/park/index.js`, `render/park/hit.js`, `render/crowd/index.js`: a few lines each, so that trains are drawn,
  found by a finger and have their riders (PK).
- `render/park/dust.js`: the finger's line is a line (PK). It serves coaster and path too.
- `app/building.js`, `app/building-find.js`: the train in the gesture, and the strip that closes (FI).
- `ui/names/index.js`, `app/around.js`, `audio/noises/index.js`, `audio/voices/index.js`: a line or three each (MU
  agreed to `around.js` through the coordinator).
- `contracts/picture.js`: a live part may carry points for a theme and name what stands in for it far out, and
  `ParkView.lap`.
- `render/gl/live.js`, `live-list.js`: a part that names a stand-in is drawn and casts its shadow with that one (GL).
- `ui/play/coach-words.js`, `coach.js`: the sentence for an offered line (ON). TR adds the other sentences.
- `docs/architecture.md`: the line about shadows.
- `render/themes/worn.js`: it hangs lights on those points (TH1).
- `tests/app/fake-game.js`: the screen of the fake game takes a child, so that Pip's sign can come when the view steps far
  back (A0).

## Wishes

- **RS:** the button to ride along beside the bells. Riding along draws the parts as they are and leaves `far` alone.
- **U1:** the tab says "Coaster" and holds the train too.

## For the other Pip games

A finger's line with a dark edge is far easier to follow than dots. And what a child has just made should move at
once, whether or not the game's own clock runs.
