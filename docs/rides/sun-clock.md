# The Sun Clock
Meadow, calm. One of a kind. Modelled as a sketch, see [`reference/shows/`](../reference/shows/README.md).

## The story
In the oldest tree of the meadow lives a clock that does not count hours but animals. Every hour the one that is awake just then comes out and greets the park. Two pine cones on ropes are the weights: sit in one, and you go up to the window to meet it.

## Real examples
- [Walk-in cuckoo clocks](https://en.wikipedia.org/wiki/List_of_largest_cuckoo_clocks) in the Black Forest. The [bird of the largest](https://www.smithsonianmag.com/smart-news/the-bird-in-the-worlds-largest-cuckoo-clock-weighs-330-pounds-180947699/) is more than 4 m long, the pendulum 8 m. **The size, and weights shaped like pine cones.**
- [Glockenspiel in Munich](https://en.wikipedia.org/wiki/Rathaus-Glockenspiel): 32 life-size figures, 43 bells, and at the end a golden rooster that chirps three times. A crowd waits for it every day. **The show on the hour.**
- [Flower clock of Linnaeus](https://en.wikipedia.org/wiki/Linnaeus%27s_flower_clock) (1751): reading the time from which flower is open. **The idea**, but with animals.
- A small tower ride for families, such as [this one with six pairs of seats](https://api.zamperla.com/resource/33328). **The machine**, here with two cabins that balance each other.

## How a real one is built
- Two cabins, each on a cable of its own from a wheel under the eaves, so it cannot swing: one motor in the house moves both, as two weights of one clock. Those who get on take the two in turn, so that it hangs in balance with half its riders too.
- Pendulum and hands are for show, each with its own motor. The animals stand on a turntable behind the door with thirteen places.

## Size
| | Real | Ours |
|---|---|---|
| Height | 14.5 m (the tower) | 7.4 tiles (8.9 m) |
| House | | 2.4 wide, 2.25 high, on a trunk of 3.75; the roof is 4.5 wide |
| Cabin | | 1.3 across, 2.1 high as a whole pine cone, seats four |
| Seats | 12 | 8 |
| Lot | | 5 x 6 with the line |

## Our drawing
![Front, cabin and hours with measurements in tiles](drawings/sun-clock.svg)

## Movement in one round (30 s: exactly half an hour of the day)
| Seconds | What |
|---|---|
| 0 to 1.5 | Doors fold up |
| 1.5 to 9.5 | Both cabins up, softly. Gears purr |
| 9.5 to 18.5 | At the window. One goes half a tile down, the other up, twice |
| 18.5 to 25 | Down again |
| 25 to 30 | Off and on |

- **On the hour**, between rounds and during them, the animal comes out: 17 seconds before the hour the door opens, it walks, flies or hops along the balcony, bows in the middle, and goes in at the other side.
- Who comes: 8 rooster, 9 bee, 10 butterfly, 11 squirrel, 12 lizard, 13 tortoise, 14 dragonfly, 15 duck, 16 swallow, 17 rabbit, 18 hedgehog, 19 bat, 20 owl. Those are animals that are really busy around that time: the lizard at noon, the bat at dusk. Each moves in its own way.
- **Turn the sun and they run back in.** That makes this the ride that belongs to this game: with one finger along the sky you see all thirteen.
- **It runs for the park as well as for its riders:** hand, pendulum and animals follow the tick of the day and never stop.
- **Calm version** (not in the sketch): cabins straight up and down, the pendulum half as wide.
- **Way out:** the round cross stays on the screen all the time, at least 52 px. One tap, or Escape, and within a second the child is back above the park, at the same moment of the day. Nothing is lost and nothing is asked.

## Seats
Four in a cone, two by two facing each other, look out over a low rim.

## Recognisable from far
1. A house on a tree trunk with a large red roof.
2. A sun as the dial, readable from everywhere: it shows the park's hour.
3. A yellow pendulum that swings.

## Only from close by
1. The animal of the hour.
2. A very small bird above the dial that calls on the half hour too.
3. The rooster comes only in the first minute, before anybody is in the park.

## In line
People look up. At the hour everybody near it stops for a moment: the behaviour study's "stop to look" fits exactly.

## Riding along
Up through the leaves, and then, over the rim and round the corner of the house, the animal of the hour on its balcony.

As built: the child always has the outer seat of the left cabin, the only one from which the balcony shows, and whoever sits there in the park is not seen meanwhile. While the animal shows itself it turns its head to you, as far as its neck goes, and at night the clock lights it warm. A round in which an animal comes by is waited for, up to 300 ticks.

## Sound
Tick and tock in the beat of the meadow tune, gears while the cabins move, six notes of the tune as chime, then the little bird.

## How it plays
One on an island. A gift: it lies beside the cart on the morning of day 3, and costs no place on it ([onboarding.md](../onboarding.md)). It teaches the turning of the sun without a word. An idea for a guest of version 2 is the wish "see the owl": the child knows the hour, not from a number but from the evening.

## What it costs
What moves is drawn live from its shape (`Painter.live`), what stands still is a picture. Triangles by the rules of `tools/bake/shapes.mjs`, counted on the models of the sketch, seated visitors as the finished rabbit (472 and 168).

| | |
|---|---|
| Pictures | **0.79 MB** on the chip: tree and house with their shadows |
| Live | two cabins, their cables and gates, pendulum, hand, bird, doors, the animal of the hour and 8 visitors: at most 4,500 triangles at the middle size (measured) |
| Ropes | a few dozen triangles |
| Risk | Smallest of the six. The animals are small on a phone: from far you see that something comes, from close by what |

## Left out
Numbers, a clock to learn to read, the traditional cuckoo and carved leaves of the Black Forest, folk costumes.

## Done when
All thirteen in one picture, each known without its name, in grey too. Each moves like the real animal, with its own legs or wings. Going back over an hour looks as good as going forward. Roof and cabins stay inside the lot at every height, because a coaster may pass right beside it.
