# Pixels with light, and the ride in 3D: what was tried and measured

24 December 2026. **Only what stands under "The measuring page" was measured on an iPad.** Times are from a browser without a graphics chip, with the processor slowed down six times: they say something about our own work for a frame, and nothing about drawing.

## Why this look
Five looks were drawn, and two of them became a park to play in: live 3D and pixels. The owner chose the park in pixels and riding along in live 3D.

| | Pixels | Live 3D, medium | Live 3D, frugal |
| --- | --- | --- | --- |
| Our work for a frame, middle | 0.4 to 1 ms | 6 to 9.5 | 5.6 to 9.6 |
| Drawings, middle and highest | 53, 72 | 33 to 42, 80 | 32 to 38, 40 |
| Triangles, middle | hardly any | 65,000 to 154,000 | 47,000 to 67,000 |
| Turning the view | no: four times the pictures. Later found to be possible: the device makes them itself ([turning.md](turning.md)) | yes | yes |

The frugal 3D park was clearly uglier. In pixels every device sees the same picture.

## How the light works
Each thing is drawn from its 3D model beforehand, twice: its colours, and its shape with its depth. While playing, the sun falls on that shape, and depth decides who stands before whom. A known game did the second picture for lamps only ([how](https://www.gamedeveloper.com/programming/graveyard-keeper-how-the-graphics-effects-are-made)); here it goes for everything. A coaster car in the classic way took 2832 pictures ([source](https://chrissawyergames.com/feature1.htm)). With light from the shape it takes a few dozen.

## Memory: the new format
The sketch keeps 80.8 MB of pictures and, with the pictures that are drawn into and the shadows, about 112 MB. We tried another way of storing them on the pictures of the sketch (`../reference/park/tools/index-colours.py`):

| | Sketch | One picture: colour number, light code, depth |
| --- | --- | --- |
| Memory of the pictures | 80.8 MB | **40.4 MB** |
| Everything together | 112 MB | about 71 MB |
| Files | 5.8 MB | 3.0 MB as WebP, 3.7 as PNG |

- 255 colours are enough for everything together: the mean error is 0.2 to 0.3 of 255, and 1 in 100 pixels is off by 6 to 8. Each set may have its own colours as well.
- 225 directions of light are enough by the numbers. **Not looked at yet: the same park with both, side by side.** The first package that draws does that.

**Looked at later that day,** with the bake of this game (`tools/bake/`, its own rasteriser): the park of the sketch, at the same moment, by day and in the evening, once with its own pictures and once with the new ones, both drawn by the sketch's drawing code. They look the same. Enlarged, the differences are lines of one pixel at edges and where a shade changes on a round thing; no colour moves to the eye. For this the riders were drawn into the rides again, as the sketch had them. All models of the sketch then take 41 MB of picture memory (colour pages at four bytes a pixel, shadows at one), of which the sheets of one evening in the park are far less: a set is loaded when its area is in view. The drawing of this game (`render/gl/`) does not exist yet, so its light has not been compared.

Memory of the sketch's models in the old way, in MB: living elephant 16, pond 4.7, wheel 4.2, train 3.6, carousel 2.6, teacups 1.6, giraffe slide 1.6, coaster cars 1.9, all visitors 1.8, Pip 0.4. Whole rounds as pictures are what costs, so baking moving parts apart saves more.

## The ride
Built and measured in the real pixel park, on three fixed coasters and three drawn ones ([`../reference/park/site/ride/`](../reference/park/README.md)). Pictures of 514 by 386.

| Question | Outcome |
| --- | --- |
| Does the picture jump at the change? | Hardly: 5 to 17 of 255 for each colour on average, there and back, by day, evening and rain. Visitors, train and shadows stand in the same place |
| Does anything touch the car or the eyes? | No, for the whole ride on all six. Nearest visitor 0.29 tile, other track 0.09, station roof 0.24 from the eyes |
| How calm? | About 40 seconds. The picture never tilts, turns at most 43 degrees a second (drawn tracks 50) and moves at most 3.5 tiles a second (drawn 4.5) |
| Less motion | No dive and no moving picture: seven views from the seat with a soft veil between |
| Extra download, memory | 4.4 MB, 1.9 packed, fetched when a train is followed. 17.5 MB of memory. The pixel park is not drawn meanwhile |
| First time | 0.16 to 0.36 s at six times slower, and the download. One frame of 86 ms on getting on |
| Our work for a frame, six times slower | 4 to 6 ms in the middle, 95 of 100 under 15 |
| Triangles | 19,000 to 38,000 in the middle, 82,000 at most; shadows 3,000 to 22,000 more, at most 64,000 |
| Drawings with shadows | 42 to 106 in the middle, **196 at most** |

**Later the same day.** Pip in the front car came alive (`friend.js`): he looks at giants and large rides, throws his paws up on a drop, his ears blow back, after a wild stretch he looks round and waves. In calm motion he only looks. Going uphill the eyes sit higher and further back, so he does not fill the view. Giants keep their fine shape until the seat is reached. Measured again: nothing touches the car or the eyes (station roof now 0.195), the pictures at the change differ by 6 to 13, our work 3 ms in the middle and 95 of 100 under 9. **Whether his raised paws touch something that passes was only looked at.** One frame of 160 ms on getting on.

**Drawings, on the heaviest coaster,** middle of the whole ride, picture and shadow. The last column is an estimate:

| | Now | How | Then |
| --- | --- | --- | --- |
| Plants, stalls, lamps | 37 + 11 | One shape for each 8 by 8 tiles; their shadow stays until the sun is a step further | 10 + 0 |
| Visitors | 27 + 18 | All visitors at one distance in one drawing, the kind chosen for each; one plain shape for every shadow | 3 + 1 |
| Rides, train, Pip | 8 + 21 | Shadows within 12 tiles only | 8 + 6 |
| Track; ground, sky, ink | 4; 3 | | 4; 3 |
| Middle of all pictures | **130**, at most 186 | | **about 35** |

**Memory.** Shadows are black or white, so one byte a pixel is enough: 12.3 MB less, and three compared pictures were the same. The park is then 89.1 MB in the old format of the pictures, the ride 17.7. Two more steps, not made: forgetting the copy of the shapes after loading (4.5 MB), and 512 instead of 1024 for the shadow of what moves (3.1).

**The slow frame on getting on:** prepare while the child follows the train, spread over frames: shapes, then each program with one drawing out of sight, then the shadow of what stands still. "Ride along" waits for it.

## The measuring page
<https://taurgis.github.io/pips-sunfair/measure/> runs the park, the rides drawn live in it, the ride, the new format, memory, the day and the music on a real device and gives one
text to copy. Which number asks for which step, and what the first old iPad said (24 December, iPadOS 15), is in [`../progress/M0.md`](../progress/M0.md). In short: the park of the sketch runs at 30 to 40 pictures a second, live rides with 96 riders add about 9 to 11 ms, the new format reads exactly, 200 MB of pictures stayed open, and a day of 420 visitors takes 0.8 s.

One thing it showed already, without a chip and in WebKit: a sheet of the sketch turned into the new format on the page, and drawn beside the old one by
day, differs by 2.2 of 255 on average, and 4.5 in 100 pixels by more than 16. The colours are not it (0.14): a shade changes its step on round things.

## Old tablets
- The chip of an iPad Air 2 wants: closed shapes first, little that is see-through, fixed things together in one drawing, few changes ([PowerVR](https://powervr-graphics.github.io/WebGL_SDK/WebGL_SDK/Documentation/Architecture%20Guides/PowerVR%20Performance%20Recommendations.The%20Golden%20Rules.pdf)).
- **Writing the depth for each pixel** switches off a shortcut that this chip is good at (ours, from the same document). That is the greatest risk of this way of drawing, and M0 measures it apart.
- Flat pictures are cheapest far away, real shapes best near by ([study of crowds](https://arxiv.org/abs/2510.20558)).

## Rules that came out of measuring
- Every ride has a yard. Without one a visitor stood inside something in 18 of 100 looks; with them never in the full park, and in 1 of 100,000 in twenty made-up parks.
- A stall is two tiles. Trees and tall things stay off paths. A low track never crosses a path or yard.
- In full lines two visitors stood too close in 4 of 1000 looks. A real line with places solves that.
- Hills that a child makes touch ground, shadow, walking, tapping, building and coasters. Fixed terraces give a third of the work and most of the depth.
- A tree that stands in the way of a finger or of somebody who is followed can be drawn with holes, one pixel in two. Depth stays right and nothing has to be sorted.
