# SC The Sun Clock, and gifts

Status: done. Gifts and the clock are on `develop`.

A house on a tree trunk with a red roof and a sun for a dial. Two cabins shaped as pine cones hang from the eaves, four
riders in each, who take them in turn, so that a half full round is half full on both sides. They go up, look in at the balcony, rock one up and one down, and come down. A yellow pendulum swings,
a small bird calls on every hour and half hour, and on every hour from 8 to 20 one of thirteen animals comes out of the
left door, walks, hops or flies along the balcony, shows itself in the middle and goes in at the right. Everything but
the cabins follows the tick of the day alone, so it runs back when the sun is turned back.

Tree and house are a picture; cabins, cables, gates, pendulum, hand, bird, doors and animals are drawn live from their
shapes. The numbers are in `render/rides/sun-clock-shape.js`; the models read the same ones.

A gift is a ride with `once`: it comes into `known` on its own morning, costs no place on the cart, stands in front of
the strip with a bow and is gone while it stands in the park. The rules are in `core/park/gifts.js`; the Moonflower
uses them too.

## The "Done when" lines

- **A page with a yes or a reason at every point of the sheet, faults mended.** `node tools/ride-sheet.mjs sun-clock`
  (the answers are below). The sheet lists no "Faults now".
- **Eight seats; riders measured on shapes.** With the six visitors of the game: nobody touches another, the cap or a
  post, ears too, and nobody walks into anybody or anything while getting on or off (`tests/render/rides/sun-clock.test.js`).
- **Movement in park and ride along from the same numbers.** `parts()` and `rider()` of the `RideShow`.
- **It moves smoothly.** A test takes `parts()` 60 times a second through the whole day, normal and calm: no point moves
  2 pixels of normal zoom between two pictures, and while the cabins go no two pictures are the same. Films by the
  painter of the game: five at 30 pictures a second, one ride at 60.
- **At most 0.8 MB of pictures.** 0.79 MB on the chip, measured by packing `meadow` with and without the clock.
- **At most 4,500 triangles at normal zoom with all riders.** 4,432 at most. That leaves little: whatever much is added to the
  clock has to take something away.
- **Roof and cabins inside the lot at every height.** Measured, also for the tree and the pendulum.
- **A film of the thirteen hours, forward and back.** Made: the sun runs through all thirteen and back again.
- **The thirteen beside each other in grey, each known without its name.** Made and judged by eye. No child has seen it.
- **Gifts: 1,000 random days; never two of a kind, the cart never wrong.** 50 parks of 20 days with asks, undos, moving,
  removing and saving (`tests/core/park/gifts.test.js`).

## The lessons

- **Animals move like real ones, never clip.** Each animal has its own movement, looked up first (below). Measured
  against the doors, the walls, the floor and the rail, over the whole way. The first round of this found wings in the
  doorway, feet in the floor and a tail through the rail; all are mended.
- **Show the shape before the movements.** The clock beside its drawing went to the coordinator first. After that look the
  cabins became pine cones, the hand thick and dark, and the tree got boughs, leaves and roots.
- **Outlines with ears and tails.** Gaps are measured on the surfaces of the shapes.
- **Too fast.** The cabins take 8 s to go up and 6.5 s to come down. An animal is out for 13 s. Calm: no rocking at the
  window, the pendulum half as wide, the animals move less.
- **Real movement looked up.** By web search, read as summaries and not paper by paper:
  [lizard](https://cob.silverchair.com/jeb/article/200/4/753/7444/Sprawling-locomotion-in-the-lizard-Sceloporus) (diagonal
  trot with a bending back, push-ups), [birds that walk](https://people.ohio.edu/stevensn/documents/Hancock%20et%20al%202014.pdf)
  (the head holds and darts), [dragonfly](https://physicstoday.aip.org/quick-study/dragonfly-flight) (fore and hind wings out
  of step), [swallow](https://biewenerlab.oeb.harvard.edu/publications/foraging-edge-world-low-altitude-high-speed-maneuvering-barn-swallows)
  (beats and glides). For squirrel and rabbit (bounds), tortoise (one foot at a time), hedgehog, butterfly, bee (waggle
  dance), bat (wings folding on the way up), duck (waddle) and owl (the head turns far round) the searches gave general
  pages only.
- **A yard and a line.** Lot 5 x 6, riders walk in by their own gates.
- **A ride seen from the slanted side hides its faults.** Looked at from four sides and from a seat.
- **Drawn live, not baked rounds.** Yes.
- **Grey.** The thirteen and the park looked at in grey.
- **Seats as they are.** The park draws the visitors who really ride.

## Every point of the sheet

**Size**

- Height 7.4 tiles: **yes**. The ridge of the roof; nothing reaches higher.
- House 2.7 wide, 2.4 high, on a trunk of 3.7: **yes**. House 2.4 wide with a balcony of 2.5, 2.25 high, floor at 3.75.
- Cabin 1.0 across, 1.25 high: **partly**. 1.3 across and 2.1 high, so that it reads as a pine cone and ears stay under
  the cap. The sheet now says so.
- 8 seats, lot 5 x 6: **yes**.

**Movement**

- Doors fold up, both cabins up softly, one half a tile down and the other up twice, down again, off and on: **yes**.
- On the hour the animal comes out, bows and goes in: **yes**. Out 17 s before the hour and in 4 s before it, then the
  chime. All thirteen, each on its hour.
- Turn the sun and they run back in; it runs for the park as well as for its riders: **yes**.
- Calm: **yes**.
- Way out, the round cross: **no**. It belongs to the ride along (RS).

**Seats, recognisable, close by**

- Four in a cone, two by two facing each other, over a low rim: **yes**.
- A house on a trunk with a large red roof; a sun as the dial; a yellow pendulum: **yes**.
- The animal of the hour; the bird that calls on the half hour too; the rooster only in the first minute: **yes**.

**In line, riding along, sound, how it plays**

- At the hour everybody near stops to look: **no**. How visitors behave is the day's (DY, BH).
- Up through the leaves, the animal at arm's length: **partly**. The ride along itself is RS's and was not looked at.
- Tick and tock, gears, six notes as chime, then the little bird: **yes**. Silent while the sun is dragged; on a half hour
  only the bird. Not judged by ear.
- One on an island, a gift on the morning of day 3: **yes**.

**What it costs, left out, done when:** as above. No numbers and no carved leaves of the traditional clock.

## Dressed for Christmas

Looked at by day and in the evening: green roof with a string of lights along it and along the balcony, a wreath with a
star before the pendulum, snow in the crowns, hats on the riders; the animals keep their own colours. One thing was
wrong: the star for the top sat in the middle of the ridge, behind the roof. Its point is now on the front end.

## What I did not check

- No real iPad or phone, no frames per second. The films come from a machine without a graphics chip.
- No ear has heard the chime or the noise; only length, peak and loudness are measured.
- The ride along in the clock.
- Whether a child knows the thirteen animals. The small ones (bee, butterfly, swallow) are a few pixels on a phone.
- About 400 triangles for the largest animal, more than the 250 the plan names; the whole stays within 4,500.

## Changes in files of others

- **Made by me, for the chime the plan asks of SC** (A2's and A0's files): a sound `chime` in `audio/sounds/ride.js`, its
  name in `tests/audio/effects.test.js`, and eight lines in `app/noises.js`: a ride whose noise says `strikes` strikes on the
  hour and calls on the half hour, when it stands near and the sun runs.
- **ON:** Pip's line "Kijk eens, een cadeau!" when a gift lies ready.
- **DY or BH:** at the hour those near the clock stop and look up.
- **RS:** the ride along in the Sun Clock, and its way out.
- **R1:** the film of `tools/ride-sheet.mjs` has 30 pictures a second; "Done when" asks 60.
- **A0:** one entry in `LONG` of `tools/quick.mjs`, made by me: the clock's tests take over ten seconds.

## For the other Pip games

A chime that a ride's own noise file names (`strikes`) needs no line elsewhere for the next clock. Small animals are told
apart best when each turns to the side where its outline says the most.
