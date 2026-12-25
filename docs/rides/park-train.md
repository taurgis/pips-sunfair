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
| Stop | | 6 straight tiles of rail, a platform of 4 by 1 beside the first four: the baskets stand along it, the kettle in front of it |

## Our drawing
![The train from the side and from ahead, a stop and a crossing from above, in tiles](drawings/park-train.svg)

## Laying the track
- **One stroke of the finger.** The rails lie along it on the tiles, with bends of half a corner. They already lie there while the finger moves, with a light edge, under the white line of the finger; letting go gives exactly that. Where the line runs over a path, the rails lie beside it: they only cross a path, never run along it.
- Ends near each other: a loop. A ring that does not fit is tried further out, round the rides and along the beach, before it becomes a line. If the ends are apart, or no loop fits: a line, and the train goes to and fro.
- **No room is never the end:** the answer says where the line is shut in (`where`) and gives a line that does fit, a ring round the island or half of one (`instead`), to show as a ghost. A bend that goes round nothing is taken out.
- **Shown off at once.** After a line is laid the strip closes, the view steps back until the whole railway is in it, and the train whistles and does a lap of honour: once round, or there and back. Also while the sun stands still, and a sun that ran waits for it. The day knows nothing of the lap; it stops short of a crossing where somebody stands.
- Two to five stops come by themselves, about one in 24 tiles, where the line passes a ride. A path grows to each.
- Straight over a path: a crossing. Along the beach over at most 3 tiles of sea: a low wooden bridge. Under the coaster where its rail is 1.95 tiles high or more. Round rides, stalls and stations.
- No rails into the clouds. When an area opens, the child draws a piece into it from rail to rail.
- **Changing:** a new stroke from rail to rail replaces that piece. Tap the train: every stop has a bell to pull along the rails, and there are buttons to take it all away and to ride along. Undo works for all.
- **Worked out in small steps** (`designing` in the sketch): each picture gives it 4 ms. A step on the way gives the rails before their stops (`rough`), so that something lies there at once. When the finger is further by then, the answer still comes, so there is always a ghost to see, and then the newest line is taken. After letting go the last line is finished in the same steps, and then just that is laid. The park as it was at the start is kept aside, so nothing that changes meanwhile gets into the answer.
- The planner that follows a drawn line and the ghost are the same gesture as for the coaster and the path. A child learns it once.

## In the game
- **On day 8,** a day without anything else that is new; on the free island from the start. It stands with the coaster among the rails, takes no place on the cart and brings no friends. **At most three trains** on an island. A park saved before there were trains opens as it was.
- **A train takes nothing from a child that has none:** no visitor wishes for it, misses it or hangs a balloon for it. Riding on it counts as a ride.
- **What was, stays.** A new train is there at once and waits at its first stop, bell ringing, until nobody who was already on the way comes over its crossings. The moment it leaves is known as soon as it is laid: one tick after the last place that somebody already has on a crossing, and the 5 ticks that its barriers close ahead. Then all its crossings are reserved for the whole day. Who would come over a crossing only after 40 ticks looks for another way from where they are, so that nobody waits long for the train; a friend does the same, and what they set off for is done later then. Who has no other way walks on, and it leaves later.
- **A train that is taken away** takes nobody new, drives on until everybody has got off, and then its rails go. Only places that belong to the train itself come free. Who already has a seat or is on the way to it still rides, and gets off; only then the train goes. A path that is laid over its rails or platforms in that time comes when it has gone. The old train does the same when a piece is changed, unless nobody has ridden on it yet: then it is changed at once. What is in the way of the new rails waits, as it does for rides.
- **What comes later fits round the rails.** A path may cross straight rails and makes a crossing by itself. A path that is taken away takes its crossing along. Rides, stalls and trees do not come on rails or platforms, and the way that grows to a new ride crosses them straight or goes round. A coaster passes 1.95 tiles or more above them, and its posts stand beside them.
- A stop whose path is taken away stays, and nobody gets on or off there until a path leads to it again.

## Nobody walks through the train
- The timetable is known before the first visitor walks. The tiles of a crossing are taken from 5 ticks before the train to 1.6 ticks after it, as if somebody stood there. So nobody plans a step on them, and nobody stands on the rails when the arms come down.
- In a bend a car swings out over the tile beside the rails. The quarters of a path that it can reach are taken in the same way, one by one (`core/train/swing.js`). On the way on and off a platform only where a car really reaches: the train passes that way again just after it has stood there.
- What a train shuts stays shut when another train that shut the same moments is taken away.
- A new train waits until the yard of a ride that goes, over whose lot its rails lie, is empty: who has left the ride still walks there.
- Four posts with striped arms and a blinking lamp. They close 3.6 ticks before the train, when the crossing is empty.
- On the platform there are three lanes: getting off at 0.15 tile from the edge by the train, waiting at 0.45, coming in at 0.75. So nobody comes nearer than a quarter tile to the far edge or an end, where somebody may stand behind a stall.
- A gate of a ride, a stall or a stop is never on a crossing.

## On and off, without anybody in one place
A visitor always has a place where they may stand: on the path a quarter tile that is theirs, on the platform a place in the row, in the train a seat. They only leave it when the way to the next one is free.
1. **Two quarters at the gate.** The path tile at the end of a platform is entered from the quarter at the back and left by the quarter at the edge. Who steps between path and platform holds that quarter one tick longer: before stepping on it, and after stepping off it.
2. **Nobody walks to a stop in vain.** The way there, the seat and the moment of stepping in are found together, or not at all.
3. **Getting off goes the other way round:** first the way on over the path from the gate, then the walk along the edge that ends there at that tick, then the moment to stand up. Until then they stay seated. Somebody who has to be out before the train goes, and finds the path not yet free, waits at the end of the platform. Who cannot get out in time rides on to the next stop.
4. **One door for each basket, in its middle,** 0.24 tile clear all round. A step from the row to the door takes 1 tick, from the door to the seat 0.8. One by one, and who gets on goes as late as possible, so first most get off.
5. **A seat is never left and taken at the same stop.** So nobody trades places in a door, and who really cannot get off always keeps the seat to the next stop. That is no disaster but another piece of the ride.

The sketch works out one visitor after the other for the whole day, so it needs all these checks between two bodies. **In the game, where the day goes in order of time, it can be simpler:** at each stop all who get off are known at once, so let them go in the order of who is nearest the gate, one each tick, and let those who get on follow. The places and the five rules stay the same.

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
- Train, barriers and steam are live shapes. The rails lie still and are given to the painter once: at most 64 triangles a tile, and 2 MB for all rails of an island. Straight rails are long pieces, a bend is cut every three eighths of a tile, and sleepers show only their top. Who rides along sees the finer rails, with sides, because they are near.
- Close by and at the usual zoom the kettle and the baskets are the same; the riders are simpler at the usual zoom. Far out the kettle and each basket are one plain shape and a rider is two blocks of their colours: no wheels, rods, driver or faces, and the lid is one with the kettle. These plain shapes also cast the train's shadow at every size.

## Seats
Two side by side on two benches in each basket, facing forward, sunk to the waist: legs that nobody sees need no triangles. On and off through the door in the middle, with a small hop.

## Riding along
In the front basket on the back bench, with Pip on the bench ahead, who points at what comes by. The view looks half sideways to the inside of the park, as you do in a real park train; a finger turns it. Straight ahead only shows the back of the kettle.

As built: you get on where the train stops next and ride once round, or to the far end and back. By turns Pip looks at what comes by and back over his shoulder at you; he greets, comes up into the wind where the train is fastest, and twice points. In calm motion he only looks about, and the picture comes through a veil, without a dive. The lamps of a path that stand on the rails, and trees whose crown would come into the basket, are left out of the ride.

## Recognisable from far
1. A red kettle with a spout ahead and a high brass bow.
2. Three striped roofs in a row.
3. Rails with sleepers through the whole park, and puffs of steam above the trees.

**Not like the caterpillar train:** that one is one long animal on an oval, low and green. This one is a pot with a face on tall wheels, with roofs, and it goes everywhere.

## Only from close by
1. Woven baskets with a rim. 2. The mouse who drives. 3. Dots and cream band of the enamel. 4. The kettle on the sign of a stop.

## Evening and sound
Lamps as eyes that light the rails, one lamp under each roof, two on each platform. The whistle of a kettle that boils (soft, one note that rises), a rattle over the planks, a bell at a stop (`src/audio/noises/train.js`); several trains give one whistle at a time.

## Left out
Tunnels, slopes, switches, a second train on one line, choosing a colour, luggage. A shed for the night may be a nice small thing later.

## Measured in the sketch
| What | Outcome |
|---|---|
| Visitors or train through each other on paths and crossings | 0 times in 26 parks, looked at four times a tick. Smallest gap 0.04 tile |
| The train against who stands or walks on a platform | 0 times in 10 parks. Smallest gap 0.19 tile |
| Visitors against each other on a platform, at its gate and in the doors | 0 times in 10 parks with 819 trips, looked at twice a tick. The nearest two middles come is 0.22 tile (on the path 0.25) |
| Getting off | Everybody. 44 times somebody stayed seated one stop more |
| A stroke gives a railway | 214 of 240 in random parks. Best in a quiet park (all 80), worst in a full one (29 of 40) |
| Working out the rails | 65 ms on average, half of them under 30, 370 at worst, on a fast machine; before 65 to 145 and 490. The same 240 answers as in one go. 999 of 1,000 steps take under 5 ms |
| The same at six times slower, while a finger draws | half of the pictures lose 5 ms to it, 95 of 100 at most 12. A few lose up to 46: those that show a new ghost. Putting the rails down for good, with the new day, holds one picture up for 0.1 s. After letting go the rails lie there in 2 s |
| Working out the day | 25 to 70 ms more, 60 in the full park (127 in all). Most of it is looking whether two bodies on a platform come near each other |
| Rides on the train | 0.3 to 0.8 for each visitor in a small park, 0.1 in the full one |
| Used to get somewhere | 0.003 to 0.025 times for each visitor. Steps walked: the same within 6 in 100 |
| Visitors who miss nothing | with a train within 3 in 100 of without: sometimes more, sometimes fewer |
| Pictures in memory | none (allowed: 1 MB) |
| Triangles close by | kettle 2,270, basket 606: 4,088. That leaves 409 for each of twelve riders |
| At the usual zoom | kettle 738, basket 300: 1,638. That leaves 238 for each rider, enough when what is under the rim of the basket is left out |
| Far out | kettle 92, basket 32: 188. A rider 20, which the painter draws as 32: 576 in all with twelve |
| Rails | 32 triangles a tile on average, 86 in the busiest one; before about 250. A stop has 324 of its own |

Not measured: a real iPad, a train that comes or goes in the middle of a day, sound, a child.

## Done when
1. `npm run clip` holds with a train in every park: crossings, platforms **and the gate of a platform**, which takes its place on the path before the visitor gets off. Nobody is left in the train at the end of the day.
2. `npm run days`: a train never makes a day worse for anybody, and nothing before the tick of laying it changes.
3. The preview comes within 100 ms on the measuring iPad, in slices that never hold a picture up.
4. A train that is laid, changed or taken away at any tick moves nobody at or before that tick, and leaves its first stop at most 60 ticks later, unless somebody on the way has no other road. Nobody disappears from a platform that is taken away.
5. Nine of ten strokes of a program child give a railway in a park of up to 16 rides. When it does not fit, the words say where.
6. The train with twelve riders is at most 4,500 triangles at normal zoom, 9,000 close by, 600 from far, and at most 1 MB of pictures.
7. A row of pictures of one bend: every basket on the rails. One of a stop: off first, then on.
8. Without colour: crossing open or closed, stop, train, and where the rails will come.
