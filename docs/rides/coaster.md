# Coaster with its station

## Real examples
- [Vekoma Junior Coaster 207 m](https://rcdb.com/359.htm): 207 m long, 8.5 m high, 35 km/h, 8 cars with two side by side, 44 s, a lift with rubber wheels. **Closest to ours.** [The type](https://en.wikipedia.org/wiki/Vekoma_Junior_Coaster).
- [Zamperla Family Coaster](https://coasterpedia.net/wiki/Family_Coaster_(Zamperla_product)): from 80 m long and 4.4 m high on 24 by 8 m, 12 riders, about 27 km/h. **For the smallest lines.**
- [Fabbri Junior Coaster](https://www.fabbrigroup.com/roller-coasters/junior-coaster-2): 288 m, 13 m high, up to 50 km/h, on 36 by 18 m. **For the largest lines.**

## Seen on photos
- [The lift](https://flic.kr/p/8dRK1G) and [from further away](https://flic.kr/p/8dRHGj): a walkway of steps with a railing runs beside the whole lift. It tells everybody "this is the climb". Give ours one on the outside.
- [Spine and ties](https://flic.kr/p/4jTgKK): the ties come up in a V from the spine to the rails.
- [Posts with slanting rods](https://flic.kr/p/ak1bjz): single posts, held by thin slanting rods.
- [A car](https://flic.kr/p/bAcFSH) and [one with two rows](https://flic.kr/p/6ey6Bz): rounded nose, bar, headrests. The boxes with the wheels stick out beside the rail. Head and shoulders are above the side of the car.
- [A station](https://flic.kr/p/ajZkek): the track lies in a pit, so the floor of the car is level with the platform.
- Colours: the rail in **one** bright colour, supports in white or a second colour. Flags on top of the lift.

## How a real one is built
- Two steel tubes on ties, with often a third thicker tube, the spine, below. The distance between the rails is always the same. Ours: 0.3 tile, with a car 0.62 wide.
- Cars have [wheels on, beside and under the rail](https://en.wikipedia.org/wiki/Roller_coaster), so they cannot come off.
- A [chain or tyres](https://science.howstuffworks.com/engineering/structural/roller-coaster.htm/printable) pull the train up. Hooks that stop it from rolling back make the clacking sound. After that it only rolls, so **every next hill is lower**.
- Before the station the brakes: fins between the rails on a level stretch.

## Rules so that any line of a child looks right
| | Real | Now | Ours |
|---|---|---|---|
| Lift | even slope, no source for the number | S-shape, up to 49 degrees on a long line | even slope, 28 degrees, rounded over 1 tile at both ends. A higher top means a longer lift |
| Drops | family coasters are gentle | up to 52 degrees | at most 40 degrees |
| Hills | each lower than the last | yes | keep |
| Bends | the bank follows from speed and radius: [tan(bank) = v² / (r x g)](https://www.coaster101.com/?p=4020) | only from the bend, at most 29 degrees | the formula with our speed and our g, 0.8 of it, at most 40 degrees |
| Roll | slowly in and out of a bend | jumps from point to point | at most 15 degrees in a tile |
| Narrowest bend | | whatever is drawn | radius 1.5 tiles low down, 2 above 3 tiles high. Round off the line until it fits |
| Track above track | a fixed free space round the riders | 1.15 tiles | 1.4 tiles. With 1.15 only 0.04 tile is left above rabbit ears |
| Free space | riders cannot touch anything | not checked | 0.6 tile to each side of the middle, 1.2 above the rail: no post, tree, roof or other track |
| End | brakes | level | last 3 tiles level with brake fins you can see, at the height of the station |
| Over a path | nobody can touch the track | | lowest rail 1.44 tile. Ties and spine reach 0.3 below it, so 1.14 is free: a rabbit with ears is 0.75, a balloon 0.89, an umbrella 0.92 |

Measured now on four round lines of 26 to 73 tiles: lift 31 to 49 degrees, drops 37 to 52.

**Supports.** Real steel tracks stand on [single columns, and on A-frames where it is higher or heavier](https://www.lmqgrouprides.com/roller-coaster-track-structure/). No source gives the distance. Ours:
- below 0.6 tile: no posts, the ties lie on low blocks
- to 2.5 tiles: one column every 1.5 tiles
- higher, and along the whole lift: an A-frame across the track every 1.5 tiles, with a cross tie halfway and a slanting rod to the next one
- a column ends in a short arm to the spine, never in the air beside the track. In a bend it stands slightly to the outside
- the same for everything else on it: the walk beside the lift hangs on the spine by arms, a lamp stands on a post up from its planks, each flag on an arm of its own
- a small foot of stone on the ground. No post on a path, in a yard or where another part of the track passes below. Then the neighbours take over, at most 3 tiles apart
- where a low stretch crosses a path, a low A-frame stands astride it
- where that is too narrow (two paths side by side, a yard), a **portal**: two upright posts 1.3 or 1.8 tiles to each side and a beam between them under the spine
- over a path or a road that is wider than that, the posts may be up to 5.5 tiles apart, on a heavier spine, as a bridge: the roads of the park are 3 wide, and crossing one at a slant is 5

**Where it comes.** Where the line is: its middle at most 5 tiles from that of the line. With no room there it is not looked for further away: it stays on the line, red, and the child carries it to a free place ([screen.md](../screen.md), section 7).

## Size
Station 4 x 3 with the yard: the deck, its stairs and the line all fit inside. Train of **six short cars with two seats: 12** (as `cap` is now, but drawn with three cars and six seats). Short cars follow a bend better. Car 0.55 long, 0.62 from car to car, so the train is 3.7 tiles and fits the station.

## Our drawing
![Front and side with measurements in tiles](drawings/coaster.svg)

## Movement (about 36 s, ours)
Leaves in 2 s at walking pace. Lift 1.1 tiles a second, all at one speed. Slow over the top: the first car hangs over the edge before the rest follows. Then free, at most 5 tiles a second. Brakes in 2 s, then rolls in.
- All cars move at **one speed**, that of the middle of the train, each at its own place on the track.
- A car is a live part with its exact turn, slope and lean, in the park as in the ride, so its wheels stand on the rail everywhere.

## Seats
Two side by side, facing forward, low in the car with a bar on the lap. Arms up over the top. On from one side of the station, off at the other.

## The station
**The third picture of the drawing still shows the old station on the ground: for the station, this section leads.** Its 0.84 for the train and its two platforms stay.

Raised, as stations of real coasters often are: **the rail is 1.44 tile up** (23/16), so that the brakes and the lift may cross a path and visitors walk under them. It is also what lets a coaster keep the shape of a child's line in a busy park.

Where things are, in tiles from the back left corner of the lot (x to the right, y to the front):

| | From | To |
|---|---|---|
| Rail | y 1 | |
| Platform at the back, for looks and the booth | y 0.3 | y 0.7 |
| Platform at the front, one visitor wide | y 1.3 | y 1.6 |
| Stairs up, from the ground where the line waits to the deck | x 3.8, y 1.75 | x 2.35 |
| Stairs down, from the deck to the way out | x 1.7, y 1.75 | x 0.25 |
| The yard with the line | y 1.9 | y 3 |

- Stairs: 0.3 wide, about 10 steps, a railing on the outside. They run along the front, so nothing of the yard is lost.
- **In** at the right end (the ride's `door`), up the stairs, along the front platform to a car. **Out** onto the same platform, to the left, down the stairs (`exit`). Who gets off has gone before the next ones come up.
- The deck stands on posts, open underneath at the back and the sides.
- A gate in front of every row, open only when the train stands still. Roof over train and platforms, open at both ends, at least 1.3 tiles above the rail: 2.8 above the ground.
- Booth at the front end of the back platform, with a view along the train.

## Recognisable from far
1. The highest hill with the lift, straight and even.
2. The rail as one flowing line in a bright colour, on lighter supports.
3. A train of small cars, the first with a face.
4. The roof of the station.

## Only from close by
1. Wheels above, beside and below the rail.
2. The chain in the lift, and the brake fins.
3. Bar, seat back and headrest in front of you. The bar is what you see most when riding along.

## Evening and sound
Lamps along the lift and under the roof of the station. Clack-clack-clack on the lift, silence at the top, then wind and rumble with the speed, cheering, a hiss from the brakes.

## Left out
Several trains at once, launches. Loopings and other pieces have a design of their own: [loops.md](../loops.md).

## Faults now
1. **Slopes go to 52 degrees, but a car is only drawn level or at 31 degrees.** On steep parts it cuts through the rail.
2. **The cars are closed boxes with a white lid, and visitors stand on it.** No seat, bar, wheels or coupling.
3. Six riders drawn while the ride takes twelve.
4. The station is a flat floor: train and people stand at the same height, without deck, stairs or gates.
5. The bank does not know the speed, and jumps.
6. One thin pin under most of the track, so a hill seems to stand on needles. The lift looks no different from the rest.
7. The fox head in front is stuck on as a ball. Pip is a fox himself, and he sits in the front seat. Give the first car a nose with ears in the shape of the car.

## Done when
Twenty lines drawn by a program, long, short, crossing and wrinkled, all pass the table above. A row of pictures over the top of the lift. Wheels stay on the rail.
