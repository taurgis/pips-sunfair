# Park train: the whistling kettle

The child draws the rails, a small train takes visitors round the park, and the child can ride along. The owner chose it for version 1. Packages TN1 (rails and the day), TN2 (on the screen) and RS (riding along); sketch in [`reference/train/`](../reference/train/README.md).

## Which real type
A **park railway**: a miniature train with open coaches that goes round a whole park and stops at a few places. Not a ride on a lot of its own, like the caterpillar train.

## Real examples
- [C.P. Huntington, electric](https://www.chancerides.com/wp-content/uploads/2025/08/eCPH-Spec-Sheet-2025.pdf), the park train seen most: rails 61 cm apart, engine 4.8 m, coach 5.4 m with seven benches, bends of at least 23 m, 11 km an hour, slopes of at most 3 in 100. **Closest to ours.**
- [Steam train of a Dutch theme park](https://en.wikipedia.org/wiki/Efteling_Steam_Train_Company): 3 km of 60 cm track in a loop round the park, with several stations.
- [Photo of a miniature railway](https://flic.kr/p/ftZgEG): gravel under the sleepers, a low fence with a gate, a flat platform.
- How a park game does it: [a miniature railway with crossings](https://outof.games/realms/rollercoastertycoon/guides/484-guide-to-building-a-miniature-railway-in-rollercoaster-tycoon-1-2/). There guests bunch up at a crossing. Ours is known before the day begins, so everybody times it.

## How a real one is built
- Open coaches with a roof and no doors. The driver sits behind the engine, in the open.
- Wide bends and hardly any slope, because a steel wheel on a steel rail slips.
- A platform as high as the step. People get off first, then others get on.
- At a path the space between the rails is filled with planks. The train whistles before it gets there.
- A loop so that the train never has to turn, or a line on which it goes to and fro.

## Size
| | Real | Ours |
|---|---|---|
| Rails apart | 0.61 m | 0.5 tile (0.6 m) |
| Engine | 4.8 m | 1.5 tiles (1.8 m), 1.5 high with its bow |
| Coach | 5.4 m, seven benches | 1.2 tiles, two benches of two |
| Train | 14 adults and more | 5.1 tiles, three baskets, twelve seats |
| Bend | 23 m | 45 degrees a tile at most, so about 1.2 tiles. Tighter than a real one: the park is small |
| Speed | 3.1 m a second | 1.4 tiles a tick: 2.8 m a second |
| Stop | | 6 straight tiles of rail, a platform of 4 by 1 beside it |

## Our drawing
![The train from the side and from ahead, a stop and a crossing from above, in tiles](drawings/park-train.svg)

## Laying the track
- **One stroke of the finger.** The rails lie along it on the tiles, with bends of half a corner. They already lie there while the finger moves; letting go gives exactly that.
- Ends near each other: a loop. If not, or if one side has no room: a line, and the train goes to and fro.
- Two to five stops come by themselves, about one in 24 tiles, where the line passes a ride. A path grows to each.
- Straight over a path: a crossing. Along the beach over at most 3 tiles of sea: a low wooden bridge. Under the coaster where its rail is 1.95 tiles high or more. Round rides, stalls and stations.
- No rails into the clouds. When an area opens, the child draws a piece into it from rail to rail.
- **Changing:** a new stroke from rail to rail replaces that piece. Tap the train: every stop has a bell to pull along the rails, and there are buttons to take it all away and to ride along. Undo works for all.
- The planner that follows a drawn line and the ghost are the same gesture as for the coaster and the path. A child learns it once.

## In the game
- **On day 8,** a day without anything else that is new; on the free island from the start. It stands with the coaster among the rails, takes no place on the cart and brings no friends. **At most three trains** on an island. A park saved before there were trains opens as it was.
- **A train takes nothing from a child that has none:** no visitor wishes for it, misses it or hangs a balloon for it. Riding on it counts as a ride.
- **What was, stays.** A new train is there at once and waits at its first stop, bell ringing, until nobody who was already on the way comes over its crossings. A train that is taken away takes nobody new, drives on until everybody has got off, and then its rails go. So does the old one when a piece is changed, unless nobody has ridden on it yet: then it is changed at once. What is in the way of the new rails waits, as it does for rides.
- **What comes later fits round the rails.** A path may cross straight rails and makes a crossing by itself. A path that is taken away takes its crossing along. Rides, stalls and trees do not come on rails or platforms, and the way that grows to a new ride crosses them straight or goes round. A coaster passes 1.95 tiles or more above them, and its posts stand beside them.
- A stop whose path is taken away stays, and nobody gets on or off there until a path leads to it again.

## Nobody walks through the train
- The timetable is known before the first visitor walks. The tiles of a crossing are taken from 5 ticks before the train to 1.6 ticks after it, as if somebody stood there. So nobody plans a step on them, and nobody stands on the rails when the arms come down.
- Four posts with striped arms and a blinking lamp. They close 3.6 ticks before the train, when the crossing is empty.
- On the platform there are three lanes: getting off at 0.2 tile from the edge, waiting at 0.52, coming in at 0.8. First everybody off, then on.
- A gate of a ride, a stall or a stop is never on a crossing.

## What it does for a visitor
- **A calm ride with a view,** for the shy ones above all: on at one stop, almost a whole round, off at the stop before it.
- Transport when it is faster than walking. That is rare in a park of 64 by 64 tiles: see the numbers.
- A sight. The bench at a crossing is a good place.

## Movement
- Pulls away and brakes at 0.15 tile a tick each tick. Stands 11 ticks at a stop.
- Wheels turn as far as the train goes, the rods go round with them. Each basket turns on its own two pairs of wheels.
- The lid dances a little, as on a kettle that boils. Before a crossing it hops and the kettle whistles: a big puff.
- Steam stays where it came out and rises.
- Calm version: the lid lies still, half the puffs, lamps do not blink, and riding along starts without a dive.
- Train, barriers and steam are live shapes. The rails lie still and are given to the painter once: at most 64 triangles a tile, and 2 MB for all rails of an island.

## Seats
Two side by side on two benches in each basket, facing forward, sunk to the waist. On and off with a hop at the side of the platform.

## Riding along
In the front basket on the back bench, with Pip on the bench ahead, who points at what comes by. The view looks half sideways to the inside of the park, as you do in a real park train; a finger turns it. Straight ahead only shows the back of the kettle.

## Recognisable from far
1. A red kettle with a spout ahead and a high brass bow.
2. Three striped roofs in a row.
3. Rails with sleepers through the whole park, and puffs of steam above the trees.

**Not like the caterpillar train:** that one is one long animal on an oval, low and green. This one is a pot with a face on tall wheels, with roofs, and it goes everywhere.

## Only from close by
1. Woven baskets with a rim. 2. The mouse who drives. 3. Dots and cream band of the enamel. 4. The kettle on the sign of a stop.

## Evening and sound
Lamps as eyes that light the rails, one lamp under each roof, two on each platform. The whistle of a kettle that boils (soft, one note that rises), a rattle over the planks, a bell at a stop. Not made yet.

## Left out
Tunnels, slopes, switches, a second train on one line, choosing a colour, luggage. A shed for the night may be a nice small thing later.

## Measured in the sketch
Three faults of the sketch are still being mended there: the gate, the time of the rails, the triangles.
| What | Outcome |
|---|---|
| Visitors or train through each other on paths and crossings | 0 times in 25 parks, looked at four times a tick. Smallest gap 0.03 tile |
| The train against who stands or walks on a platform | 0 times in 9 parks. Smallest gap 0.19 tile |
| Visitors against each other at the gate of a platform | **Still wrong:** the step from the gate lane to the path is not reserved, so two may stand in one place for a moment |
| A stroke gives a railway | 214 of 240 in random parks. Best in a quiet park (all 80), worst in a full one (29 of 40) |
| Working out the rails | 65 to 145 ms on average, 490 at worst, on a fast machine. **Too slow for an old iPad while the finger moves** |
| Working out the day | 8 to 26 ms more; 171 in all in the full park |
| Rides on the train | 0.4 to 0.7 for each visitor in a small park, 0.1 in the full one |
| Used to get somewhere | 0.02 to 0.06 times for each visitor. Steps walked: the same within 2 in 100 |
| Pictures in memory | none (allowed: 1 MB) |
| Triangles | engine 3,000, basket 780, so 5,350 for the train without riders. The limit is 4,500 with riders |

## Done when
1. `npm run clip` holds with a train in every park: crossings, platforms **and the gate of a platform**, which takes its place on the path before the visitor gets off.
2. `npm run days`: a train never makes a day worse for anybody, and nothing before the tick of laying it changes.
3. The preview comes within 100 ms on the measuring iPad, in slices that never hold a picture up.
4. A train that is laid, changed or taken away at any tick moves nobody at or before that tick, and leaves its first stop at most 60 ticks later.
5. Nine of ten strokes of a program child give a railway in a park of up to 16 rides. When it does not fit, the words say where.
6. The train with twelve riders is at most 4,500 triangles at normal zoom, 9,000 close by, 600 from far, and at most 1 MB of pictures.
7. A row of pictures of one bend: every basket on the rails. One of a stop: off first, then on.
8. Without colour: crossing open or closed, stop, train, and where the rails will come.
