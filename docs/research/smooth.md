# How rides move smoothly

Written on 24 December 2026, after the owner had played the first pixel park and found that the animations jump. A trial with the carousel and the wheel of that park, taken apart: [`../reference/live/`](../reference/live/README.md). What was chosen is in [architecture.md](../architecture.md) section 4, "What moves on a ride".

## What was wrong
The rides of the sketch are whole rounds in 12 to 18 pictures. The carousel showed 3 to 4 new pictures a second (12 for a quarter turn, in 3.3 s) and the wheel 2.5. At normal zoom the edge of the roof then jumps 6 pixels at a time. The speed itself was right: 14 seconds for a turn, as in [the sheet](../rides/carousel.md).

The first plan, parts baked in 16 directions and moved over a still picture, mends the horses. Not the roof and the wheel: they turn in one place, so between two pictures they stand still.

![The same line of pixels across the roof, one row for each picture, three seconds from top to bottom](smooth.png)

*One line of pixels across the roof, a row for each of 180 pictures. From the left: the sketch, 16 directions with 12 pictures of the roof, 40 pictures of the roof, live. Steps are jumps; slanted lines are movement.*

## Two ways

| | A: more pictures | B: live from the shapes |
| --- | --- | --- |
| How | 32 directions, and as many pictures of a roof or wheel as it takes to move 2 pixels at a time: 40 and 24 | The triangles that the ride along already has, drawn each time into a small picture with the same three numbers as a baked one, then put in the park like any other picture |
| New pictures a second, roof | 12 | 60, or whatever the screen shows |
| Pictures of the moving parts, carousel | 3.2 MB (16 directions and 12 of the roof: 1.0) | none; 0.2 MB of shapes |
| The same, wheel | 1.7 MB (0.8) | none; 0.2 MB |
| A swinging boat, a car on a slope | about 80 leans; directions times slopes | the exact lean, for nothing |
| Look when it stands still | the baked one | not to be told apart at normal zoom, side by side |
| Riders | one direction in 8 or 16, so they tick on a smooth horse | turn with the horse |
| Drawings | none more | 4 more, however many rides |
| Our own work, twelve rides with riders, six times slower | 2.3 ms for the whole trial | 3.6 ms, written without care for garbage |

**B was chosen.** It is the only one that is smooth at every speed and zoom, and the only one that costs no room: with A the rides would not fit in the memory that is left.

## What it took to look the same

| Found | Mended by |
| --- | --- |
| Horses melted into the floor | An ink line also where two parts of one ride meet, on the pixel of the one behind |
| Small parts shimmered: 54 pixels a picture came and went at the wheel, 24 at the carousel | Their place is rounded to whole pixels on the screen, and who sits on them moves over the same bit. 26 and 18 left, on 8,000 pixels. Thicker legs made no difference, nor did 9 samples for each pixel instead of 4 |
| A horse lost its legs, a rabbit its ears and paws | The middle size of a shape needs about 200 triangles for a horse and 300 for a visitor, where the ride along was content with 76 and 170 |
| Eyes disappeared at normal zoom | When four samples become one pixel, the dark of eyes counts three times |
| A blue cap would turn red on a ride with red paint (found by V1) | Every rider brings their own row of paint |

## Not known
What it costs on the graphics chip of an old iPad: 45,000 small triangles and about a million samples. The ride along was planned with as many. The measuring page has it as a step of its own. Measured on an old iPad on 24 December: 11 ms for the four drawings with 57,780 triangles, 6 ms with 27,636.
