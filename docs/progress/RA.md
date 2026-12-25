# RA Riding along

Status: built and in the game, but **four lines of "Done when" are not met**: on the fullest island the ride takes too many triangles, the two pictures at the change differ by up to 18 of 255, and by up to 25 when the park is seen turned (limit 12; about 14 by day in a small park, 18 on the fullest island; RS has since let the one picture flow into the other over 0.4 s, so it is no jump), getting on still has steps far over 50 ms on a slowed processor, and on 5 of 100 tracks something touches the car or Pip. Not built: Pip's hop when getting on, and preparing while the train is followed. Nothing was run on a real iPad.

A tap on the button and the picture sinks from above, from the side that is being looked from, into the front car of the coaster, beside Pip, in the child's own park with everything that moves there. Dragging looks round, the cross gets off at any moment, calm motion shows seven still views with a veil.

## Done when

All numbers are from the build machine, which draws with its processor. They say nothing about pictures a second.

| Line | How it was checked | Met |
|---|---|---|
| Nothing touches the car or the eyes, on 100 tracks | `node tools/ride-room.mjs 100`: full parks, the whole ride, Pip's raised paw included | **no, on 5:** on four a bent first curve takes the car against the booth or another edge of the station in the first 0.1 s (on one of them Pip's raised arm later meets the rails above), on one a placed stone pine reaches the car. Nothing touches the eyes. The full parks are those of today: since rides look four ways, the tracks are not all the same as before |
| No step over 50 ms at six times slower on getting on | Chromium, processor six times slower, 1024x768, from the tap to the seat | **no:** about 8 s until the flight starts, the longest step while preparing about 0.57 s, during the flight about 0.33 s. On the measuring page, fullest island, WebKit (M0): 0.97 s while preparing, one step of 1.5 s in the flight |
| At most 60 drawings and 45,000 triangles in the middle | counted in the real game, over a whole ride | yes in a full park of 10 rides: 8 drawings by day, 12 in the evening, 9 in rain; 38,400 to 38,700 triangles in the middle, at most 51,500. **No on the fullest island** (30 rides, 254 things): 10 drawings, but 63,000 triangles in the middle and 113,000 at most, because big things close by are drawn at their finest |
| Pip covers at most a quarter | the same 100 tracks, phone upright and lying, tablet | yes: at most 20.4% |
| The giants at the change, beside the pixel park | the sleeping giraffe from close by, both pictures side by side | yes for her shape. The clouds around her differ most: ours are round where the park's are ragged |
| The change differs by at most 12 of 255, there and back | the game's own canvas just before and after, 1024x768 | **no:** day 14.3 there and 14.5 back, evening 12.8 and 17.4, rain 12.6 and 10.4; on the fullest island by day 18.1 and 18.2. **Turned views** (small park by day, sides 1 to 3): about 20 to 25, there and back. RS (`app/along-flow.js`): the picture from before fades off the new one over 0.4 s; from one frame to the next at 15 a second at most 2.7 by day, 2.1 in the evening, 5.3 turned |
| Never tilts, turns at most 45 degrees a second | `tests/render/along/seat.test.js` | yes: the eyes at most 40 on the ride, at most 44 on the way to the seat and back, from all four sides |
| 20 MB at most, all given back | graphics memory counted during the ride; textures, buffers and programs counted before and after | yes: 11.5 to 12.5 MB, the same counts after |
| A film for the owner | day, evening, rain and an upright phone | made and shown to the coordinator. The owner has not judged them |
| The numbers of M0 for the ride again | the measuring page has the real ride (M0) | **not run** on a device |

What is left of the difference at the change: live shapes (about a tenth of the triangles of a baked picture) against baked pictures, soft against stepped edges of shadows, the clouds, flower variants that have no shape of their own, and Pip who goes from the path into the car. In the evening, on the way back, also the park's sparks and Pip who reappears. Seen turned, the park's pictures are made on the device and differ more from the live shapes.

## The sheet: Pip in the front car

| Point | |
|---|---|
| Getting on with a hop | **no:** he sits there when the eyes arrive |
| Looking aside, to the loveliest within 15 tiles | yes |
| Leaning forward uphill | yes |
| Paws up in a drop | no: a raised arm looked torn out of his shoulder. At the biggest drop he comes up into the wind, paws on the bar; the other drops and the calm stretches have things of their own (`acts.js`) |
| Ears back | yes |
| Looking round and waving | he greets once as a fox does (ears to the sides, wriggling, patting the bar), not in the station |
| Leaning along in bends | yes |
| Blinking | yes |
| Calm | none of his little things, no leaning or blinking; the views are still |
| 1. A face finely finished | yes: finer shapes of Pip for the ride |
| 2. The mouth opens from its hinge | yes |
| 3. Pip left, in the picture on every screen | yes, tested; looked at at 375x667 |
| 4. A blue nose on the car | yes (CR's car) |
| 5. Measured by `ride-room` | yes |

## The Build lines

Built: the ride in small files from the shapes of AR; the eyes as one function of the time along the track (`seat.js`); plants and stalls joined for each block, visitors in one drawing, shadows near by only; giants, evening, lamps and rain; turned rides and stalls stand turned; the car leans, the horizon stays level; sound with the speed; calm views.

Not built:

- **Coarser shapes close by when the island is full.** Asking the smaller sizes sooner was tried and takes 63,000 only to 57,000: what is over the budget stands within a few tiles of the eyes (the giraffe slide, stalls, toilets). It needs smaller near shapes for big models, or their size by distance from the eyes and not by depth.
- **Preparing while the train is followed.** Everything is made after the tap: code, park, shapes, programs. Meanwhile the park comes closer to the station. What could be done earlier, if the real iPad asks for it: bring the code and the sheets as soon as a coaster stands; build the ride's park and its programs while the child follows the train. At twelve times slower, of about 10.7 s the programs took 3.1, the park 2.4, the shapes 1.7 and the code 0.5.

## Lessons

- Movement as numbers, measured in Node: Pip, the eyes and the camera are plain numbers; a test and `ride-room` ride them.
- Too fast: the eyes turn at most 40 degrees a second on the ride. Getting on takes 3.4 s and getting off 2.4, up to 4.1 s where the picture has far to turn: a fixed time turned it by up to 114 degrees a second.
- No graphics chip here: drawings, triangles, memory and long steps are counted, no pictures a second are claimed.
- Six times slower is not slow enough: the steps on getting on are over the limit already, a real old iPad will be slower.
- Long steps from loading: programs are built one a frame before the ride, still not enough.
- A new value in a shader of the park breaks what borrows the shader: `tests/render/along/uniforms.test.js` checks that the ride gives every one.
- A ride seen from the slanted side hides faults: from the seat showed a station that looked wrong one way and crowns in the cars.
- Small things near by: joined for each block of land.
- What the park lays flat for the eye of the child (ribbons for rods, ink behind them) is wrong from a seat: there the ride makes its own (`along/rods.js`). Look at every thin thing from close by, by day and in the evening.
- A thing of pieces is judged as one: each piece alone is small, and the tight triangle budget left the elephant without her trunk (`along/gather.js`, `whole`).

## Not checked

- No iPad or phone. The sound of the ride was not heard by ear.
- The four sides were checked by turning the painter by hand, not with the turning button, which came later.
- WebKit: there is none where this was built, and no browser test rides along.
- Fireworks from a seat were looked at in single frames of an evening ride, not as a whole show, and not heard.

## Changes in files of others

Made, with the coordinator's leave: finer Pip for the ride (`art/models/pip.js`, `pip/smooth.js`, PP); two side beams for the walk beside the lift (`render/track/geometry.js`, CR); the wiring in `app/game.js`; `Along` in `contracts/picture.js` (RS builds on it); one raised arm in `docs/rides/pip-in-the-car.md`; a tree's crown makes way for the cars (`core/coaster/crowns.js`, `core/park/wild.js`); the station's end railings, its front roof post at the leaving end (out at the corner of the platform), and its shape when it faces west (`art/models/rides/station.js`, CR); the note in `CO.md`; the pieces of the walk and its rail meet (`render/track/geometry.js`); the sky skips its fireworks for a view without
a screen, which is the ride's recorder (`render/sky/sky.js`, one line; the ride lays out its own in `along/fireworks.js`); the giant
giant giraffe has a shape of its own for the ride (flat spots, an eye, one slide down to the ground; `art/models/giants/giraffe-body.js`,
`giant.js`); the other far giants keep their eyes, horns, arms and pole (`keep` in `goat.js`, `octopus.js`, `turtle.js`), and the
mountain's water lies on the rock in the ride (`art/models/land/mountain.js`); Pip in the car has his tail against his flank and no
crack at his neck, and no white of his chest coming through his flank (`art/models/pip.js`, PP).

Still needed:

- **GL:** shapes for the pictures that have none of their own (tulips, roses), so that they do not change at the change.
- **CO:** a first bend that starts inside the station costs shapes to prevent, so it was left.
- **CR:** the booth at the front end of the back platform is in the way of those bends.

## For the other Pip games

Where a flat picture turns into 3D, compare the two by number: it found missing shadows and a jump that films did not show.
