# Turning and placing: other games, children, and what we measured

Looked up and measured on 24 December 2026. **Ours** marks a judgement of our own. What we made of it is in [turning.md](../turning.md).

## Other games
- **The classic park game, in its open remake.** A stall that is being placed looks at the four tiles round it and turns to a footpath by itself; when it already looks at one it stays. The first press on the turn button ends that for this stall, and from then on each press is a quarter ([source code](https://github.com/OpenRCT2/OpenRCT2/blob/develop/src/openrct2-ui/windows/RideConstruction.cpp), `_autoRotatingShop`). Players had [asked for it](https://forums.openrct2.org/topic/5916-stalls-auto-orienting-themselves-to-paths-outside-my-park). That is the rule we took: **by itself, until the child says otherwise.**
- **Building games on phones** agree with each other. Hold or tap a building, it is lifted, buttons come next to it: turn, a green tick, a red cross ([one](https://playkot.helpshift.com/hc/en/14-spring-valley/faq/1061-how-to-move-and-rotate-a-building), [another](https://playrix.helpshift.com/hc/en/3-township/faq/6328-how-do-i-rearrange-the-buildings-in-my-town)). Ours has no tick and no cross: letting go puts it down, and Undo takes it back.
- **A town game with a fixed slanted view** had two ways to look, one picture flipped ([players on its odd cases](https://forums.ea.com/discussions/tsto-general-discussion-en/evil-dream-house-rotation/3026317)). They noticed it at buildings with a clear left and right. Hence the look at numbers and dials.

## Children
- Tapping something large is easy for young children, dragging precisely is hard; targets of 2 by 2 cm ([Nielsen Norman](https://www.nngroup.com/articles/children-ux-physical-development/)). So every step also works with taps alone.
- **Ours:** turning is an idea about a map seen from the side. A child that puts a stall down wants people to come. When it looks at the path by itself, most never need the button.

## Measured, with a working prototype in the game
- **Four ways to look** need a second set of pictures from behind; the other two are mirror images. Counted from the baked pictures of all stalls and of the rides that turn, in all sizes: 6.8 MB on the chip (stalls 0.3, the seven rides of version 1 1.9, those of beach and forest 4.7) and 0.8 MB of files. From behind neither counter nor friend nor line can be seen.
- **Which way the park chooses:** in 30 parks thrown together 115 stalls looked east and 157 south, 109 rides east and 202 south.
- **Nobody through anybody** (`npm run clip`, all four parts, half of the moves made turns on the spot). Three faults came out, all mended in the prototype. After that: 995 days, 171,810 visitors, all counts zero, nearest 0.300.
  1. Out at the far corner of the column: 9,556 looks with two bodies too near, the nearest 0.160. Out straight ahead of the exit, and the tile before a stall kept free: none.
  2. Something new stood there while the last one was still leaving what had stood there: 80 looks. **This is in the day as it was before, too,** only hardly ever seen, because things were seldom put down on their own old spot. The ground is now free when the last one is really out (`serve.js`, `rides.js`). Mended on `develop`, with one more cause: who finds no other way takes their place at a stall or bench back, and the ground was already marked free. In a full park with everything renewed at one moment this left up to 39 looks with two bodies too near; `tests/core/day/emptied.test.js` holds it.
  3. Path that grew by itself and went at once with its stall left people standing in the yard until the evening, in 16 of 81 cases. It now goes at once only when it is new, else in the morning.
- **Found and not mended:** who stands at a counter whose stall *and* path the child takes away in the same moment finds no way out, and stays until the evening (1 in 80). It was so before.

## Turning the view, and four sides
Tried later on the same day, after the owner asked for all four sides and for turning the picture by touch. The design is in [view.md](../view.md). The prototype works in the real game: branch `claude/project-thread-3sjud5`.

- **Earlier answers that no longer hold.** "Four times the pictures" and "6.8 MB for four ways" were true for baked pictures. Since rides move as shapes, the shapes of everything built are on the device already, so it can make the pictures of the other sides itself, one at a time. Beside each other, a baked and a made picture of the same side look the same.
- **Drawing everything live in every frame** was tried first. A full park has too many triangles in view for it, and rides fell out of the picture. Hence pictures while it stands, and live only while it turns.
- **Turning a picture instead of the park** (all things as upright cards) looks like cardboard: the ground turns and the stalls do not. That is only good enough for trees and visitors.
- **The gesture,** with real touches in a browser: 0.9 rad gives the next side; 0.12 rad of trembling gives nothing; a pinch of 1.6 times with 0.15 rad of twist only zooms; turning back leads home.
- **Memory of pictures,** full park, 1024x768, one pixel a point: from the front 37 to 41 MB. Turned: 46. While it turns: 56 to 57. The first version took 31 MB more while it turned, because its picture had four samples a pixel; nobody sees that while it moves.
- **Time:** 20 to 40 pictures made in 12 to 35 ms together, the longest frame 5 to 17 ms, with the first use of the shaders in it. Measured in a browser without a graphics chip, so only our own work counts, not that of the chip.
- **From the front nothing changed:** beside the version before, 688 to 5,121 of 526,000 pixels differ, all in moving sea and swaying green. Not proven pixel for pixel, because the clock was not held still.
- **A fault that was in the game, mended by GL on the same day:** `PER_TILE` in `src/render/gl/live.js` was 42.2 and had to be `32 * Math.SQRT2`, 45.25. The cell of a round shape in the small picture was a little too small, and its edge bled into its neighbour: a loose half disc beside a ride.
- **Not measured:** a real iPad, and whether a child of seven still finds the way in a park that is turned. The child test has to ask that: turn the park twice, then "where is your ice cream stall?"
