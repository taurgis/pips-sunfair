# Pip in the front car

How Pip rides along on the coaster. Tried in the sketch: [`friend.js`](../reference/park/site/ride/friend.js). Everything follows from the track and from what stands near, so it is the same each time. There is no chance in it. Packages PP (his shape) and RA (his movement).

| Movement | When | How |
| --- | --- | --- |
| Getting on | At the station, after the visitors | A hop of 0.8 s, bowing under the roof |
| Looking aside | Always, except in a drop | To the loveliest thing within 15 tiles: giants first, asleep or awake, then large rides. He holds it for 2.6 s. The body turns 38% along, the head the rest |
| Leaning forward | Uphill | He comes up a little and looks over the front |
| Up into the wind | At the biggest drop of the ride only, from 0.7 s before it to its end (slopes over about 14 degrees) | He comes up on his front legs, nose in the wind and ears back, like a dog at a car window. After a second he looks round at the child and laughs |
| Front paws | Always | They stay on the bar, whatever his body does: each leg turns about its shoulder to where its paw is, and grows at most 16% longer |
| The other drops | Each gets one of three, in turn | Eyes squeezed shut and shouting with his nose up; or down behind the nose of the car, ears flat, peeping over it; or holding on and looking round, to see whether the child laughs too |
| Ears back | In a drop, more with speed | Fluttering; a little on the level |
| Calm stretches | Between the drops, with at least 1.5 s between two things, none twice in a ride. Another track starts elsewhere in the list | He greets once, first, as a fox does: ears to the sides, mouth open, his head low and his body wriggling, and the paw on the child's side pats the bar twice. Then he shakes the wind out of his fur, sniffs it with his eyes closed, puts his head on one side to look at the child, or hops twice on the seat |
| Leaning along | In bends | Soft, at most 13 degrees |
| Blinking | Every 1.6 to 4.2 s | 0.14 s |

A fox does not wave with a paw beside its head: that stood here first, and the stiff arm looked torn out of his shoulder. The list is in `src/render/along/acts.js`; other seats can use it too.

**Calm motion:** none of these, no leaning, no blinking. He only looks, and slower.

## For who builds it
1. **For a moment his face is half a tile from the eyes of the child.** Eyes, lashes, muzzle, nose, open mouth and the inside of the ears have to be finely finished there. In the sketch all of him is 2,600 triangles and his cheek and ears show corners. Give the head more, and take it from the lower body and feet, which are hardly ever seen.
2. The mouth opens from its hinge. Moved forward it floats loose from the muzzle.
3. Pip sits on the left, the child on the right. Uphill the eyes move towards him, so that he stays in view without covering the track. The eyes sit behind the way one looks, not the way the car points (in the station the way the car points, or they would go through a post), and turn on when needed, so that his whole head is in the picture on every screen (`tests/render/along/seat.test.js`). After every change look at the pictures of `tools/pip.mjs`, at 375x667 too.
4. The nose of the car is blue. In orange it looked like a second fox.
5. What his head and the eyes come to is measured by `tools/ride-room.mjs`. In the station he looks ahead and does not greet: turned, his nose would meet a post.
