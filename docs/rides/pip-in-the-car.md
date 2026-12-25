# Pip in the front car

How Pip rides along on the coaster. Tried in the sketch: [`friend.js`](../reference/park/site/ride/friend.js). Everything follows from the track and from what stands near, so it is the same each time. There is no chance in it. Packages PP (his shape) and RA (his movement).

| Movement | When | How |
| --- | --- | --- |
| Getting on | At the station, after the visitors | A hop of 0.8 s, bowing under the roof |
| Looking aside | Always, except in a drop | To the loveliest thing within 15 tiles: giants first, asleep or awake, then large rides. He holds it for 2.6 s. The body turns 38% along, the head the rest |
| Leaning forward | Uphill | He comes up a little and looks over the front |
| Paws up | From 0.7 s before a drop to its end (slopes over about 14 degrees) | One arm up and out, the one away from the child, with sky round it and a small tremble; the other stays on the bar. He turns his face to the child and laughs |
| Ears back | In a drop, more with speed | Fluttering; a little on the level |
| Looking round and waving | Once at the start, and after a drop of over half a second, with 6 to 7 s between | 1.9 s, mouth open, the paw away from the child waves. Stops at once when a drop comes |
| Leaning along | In bends | Soft, at most 13 degrees |
| Blinking | Every 1.6 to 4.2 s | 0.14 s |

**Calm motion:** no paws, no waving, no leaning, no blinking. He only looks, and slower.

## For who builds it
1. **For a moment his face is half a tile from the eyes of the child.** Eyes, lashes, muzzle, nose, open mouth and the inside of the ears have to be finely finished there. In the sketch all of him is 2,600 triangles and his cheek and ears show corners. Give the head more, and take it from the lower body and feet, which are hardly ever seen.
2. The mouth opens from its hinge. Moved forward it floats loose from the muzzle.
3. Pip sits on the left, the child on the right. Uphill the eyes move towards him, so that he stays in view without covering the track. The eyes sit behind the way one looks, not the way the car points (in the station the way the car points, or they would go through a post), and turn on when needed, so that his whole head is in the picture on every screen (`tests/render/along/seat.test.js`). After every change look at the pictures of `tools/pip.mjs`, at 375x667 too.
4. The nose of the car is blue. In orange it looked like a second fox.
5. What his raised arm, his head and the eyes come to is measured by `tools/ride-room.mjs`. In the station he looks ahead and does not wave: turned, his nose would meet a post.
