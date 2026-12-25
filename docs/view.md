# Turning the view, and four sides

The child can walk round the park in four steps, and a ride or stall can look to all four sides. This is the design; the package is in [plan.md](plan.md). What was tried and measured: [research/turning.md](research/turning.md), "Turning the view".

**The owner asked for:** all four sides, and turning the picture by touch, as in Pip's Pocket Forts.

**The answer in one line:** two fingers turn the park, it settles on the nearest quarter, and a button does the same with one tap. Both wishes share one set of pictures, which the device makes itself.

**Is it worth it, now that things can turn themselves?** Yes, they belong together. A stall that looks away shows its back, and turning the view is how one sees the friend and the line again. It also shows what stands behind a wheel or a tree. A child that never does it misses nothing: the park opens from the side it has now.

## 1. For the child

- **Two fingers that turn round each other turn the park,** about the spot between them. That spot stays where it is. While the fingers move, the park follows at the true angle. When they let go it goes on to a quarter, in about 0.8 s: the next one from 0.28 of the way, else back.
- **Zooming never turns.** Turning begins after 0.2 rad (11 degrees) of twist, and after 0.5 rad once the fingers have clearly pinched. A trembling hand of 0.12 rad does nothing.
- **A button** at the side: a small green island with a red mark where the gate is, and an arrow over it. The island turns along, so it is also the compass. One tap is one quarter, four taps is home. A tap is enough for everything; the two fingers are the quick way. On the first morning it is not there yet: it comes with the camera, with the first stall or in the afternoon. Two fingers work from the start.
- **Keyboard:** `E` and `Q`. `R` stays for turning a thing.
- **A park always opens from the side with the gate in front.** The side is not kept in the save.
- **Calm motion:** no turning picture. The view changes side with a short fade.
- When Pip takes the view somewhere (the balloon, the first days, the evening), the side stays as the child put it.

## 2. What the picture does

- The day, the save, the tiles and the fingers know nothing of it. The turn lives inside the painter: everybody goes on giving places in the park, and `toTile` gives places in the park back.
- **A ride that looks to side f, seen in view v, shows side (f + v) mod 4.** So four faces and four views need the same pictures.
- **Side 0 is what is baked. The other three are made on the device,** from the shapes that are already downloaded for moving parts (`<set>.shapes.bin`): only what is on the screen, only in the size that is drawn, only the side that is seen. They hold the same three numbers as a baked picture (colour, light, depth), so sun, lamps, snow, ink and who stands before whom need no second version.
- **While it turns** everything built is drawn live from its shape at the true angle, the nearest first. What does not fit is shown by the picture of the nearest side. Trees, visitors, Pip and other round or small things are upright pictures that change side one after the other, each at a slightly different moment.
- **The sun stays over the island,** not over the screen: turning the view turns the shadows along. Only the clouds keep the light they were drawn with.
- **Clouds** over closed areas now can come in front of open land. There they lie lower and smaller, and the ones that would cover it go.

## 3. What has a direction, and what becomes of it

| What | In the prototype | Still to do |
| --- | --- | --- |
| Land, sea, beach, paths, floors, shadows, light | done | |
| Stalls, rides, gate, benches, lamps, coaster rails, live parts and riders | done | |
| Small frames that lie over a stall: its door while somebody is served, shut, lit, the friend's handiwork, the doors of the toilet, dripping of the shelter, fence of the Moonflower | left out in a turned view | shapes for them in the bake |
| Friends in the booth | one pose, turned | their serving poses from more sides |
| Visitors | walk right on all sides | wanting, sad and eating always look at the child. That is good: it is what the child has to read. To look at |
| Giants | turned | heads on the lawn need free room for side 0 only (`makeRoom`); the elephant asleep has no shape |
| Fireworks, rainbow, dust, glitter of the sea | screen maths of side 0 | through `painter.seen` |
| Sound to the left and right | side 0 | the same |
| What is left out because it is off the screen (`render/gl/live-cull.js`, made after the prototype; `live.prepare` is told where shadows fall) | not in it | its projection and the fall of shadows turn along, else parts and shadows go missing at the edges |
| Finger on a tall thing | works | the left edge is worked out for side 0 (`park/hit.js`) |
| Photos in the album | the picture is right | a photo leads back to its moment and should lead back to its side |
| Diving into a ride | starts from side 0 | starts from the side that is seen |
| The coach's hand and the first days | side 0 | the hand follows `toScreen`; no first day asks for turning |
| Snow and themes | not looked at in a turned view | looked at, all three |

## 4. What it costs

- **Download:** nothing now. The shapes of the small frames come on top; they are small, and are counted when they are baked.
- **Picture memory,** measured in a full park at 1024x768: 4 MB more in a turned view that is far out, 8 MB close by, and 15 to 20 MB more during the second that it turns. **It fits:** the finished sets had kept 10 MB more than they use ([architecture.md](architecture.md) section 8). The pictures of the other sides may take 8 MB, and a turn 12 more while the picture of live rides (7 MB) is given back: 90 of 100 MB standing, 95 in a turn. The prototype does not give that picture back yet.
- **Work:** about 1 ms or less for each picture that is made, spread out over frames; in a full park 0.8 to 1.2 ms a frame, the same as from the front. 20 drawings a frame instead of 14, 27 instead of 21 in the evening.
- **Not known:** the graphics chip of an old iPad. That decides whether the turn runs at 60 or 30 frames. If it cannot reach 25, that device gets the fade of calm motion.

## 5. What is built, and what is not yet

**Four sides seen from the front are in** (25 December). `painter.id(model, frame, face)` gives the picture of a side: `render/gl/turned.js` picks another frame for who has pictures for every way, `prints.js` makes the picture of what is built from its shape (the floor of a ride as a picture of its own), and `turned-light.js` lays its shadow and gives its lamps their soft light. While a picture is being made, the shape is drawn live. Every ride and stall that can turn has `sides: 4`, so the park turns them and there is a Turn button.

The park and the crowd pass the face on (TU): a turned ride or stall is drawn with its moving parts, riders, friend and theme on the side it looks to.

**The view turns** as section 1 says: two fingers, the button with the island, `E` and `Q` (`input/`, `app/look-round.js`). The painter does it (`look`, `side`, `seen`, `back` in `render/gl/`), and everybody goes on giving places in the park. Where an app file works with the screen, it asks the painter where a place is seen:

- the camera, framing the evening and the new rails, walking along with somebody, the arrow keys over the tiles, left and right of the sound, portraits, and what makes room in front of who is walked along with.
- A park opens from the gate side; the side is not kept. Looking back at a photo, the view can be turned as well.

In the painter:

- `view.js` and the shaders turn places, shadows, floors and the direction of the sun. What is drawn live is turned in `live.js`, so it needs no edges of its own for what is off the screen.
- `sides.js` says what stands for a picture of the front: another frame for who has pictures for every way, another side made on the device for what is built, the same for what is round.
- Between two quarters, what is large and built is drawn from its shape at the true angle, with one sample a pixel; the rest takes the picture of the nearest quarter, visitors each at a slightly different moment.

Three things a shape cannot do by itself, so that a turned side looks like the baked one. The parts it marks are in `shared/shape.js`:

- **The fence.** Thin rods fall apart when the triangles are made fewer. The bake writes where each run of fence is into the shape, and the picture draws posts and rails there from one shared piece, `fence-piece`. Who rides along still sees the fence of the shape.
- **The floor** is what the model calls floor, as in the bake, not what happens to lie low.
- **Lamps.** A lamp gives its soft light only where the shape does not hide it from that side. A stall's string of lamps is a picture of its own (`lit`), as at the front; what moves on a stall is left out.

The small frames over a stall (its gate and shutters, the toilet's doors and signs) and the Moonflower's fence have shapes of their own, of one size, and are printed like the rest. A test keeps every picture of the front there on the other three sides. Smaller parts of a ride are a little rougher than at the front: a shape has about a tenth of the triangles. The railing of the coaster's station is thinner than such a shape holds: from another side it is drawn as runs of fence at the height of the platform.

## 6. For who takes the prototype over

`src/render/gl/` went on after it was made. `live-cull.js` leaves out parts and shadows beyond the edge of the screen, and works with the straight view. In a turned view it has to be given what is seen: the poses after `seenPose`, the middle of the ride through `view.seen`, and the fall of the shadow (`fallX`, `fallY` of `live.prepare`) turned as well. Else parts at the edge go missing. Pictures for another side (`live.print`) have no edge of the screen. To look at: a full park in every view and halfway, zoomed in, with long evening shadows.
