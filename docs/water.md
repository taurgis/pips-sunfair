# Water that a child draws

How water is laid, what crosses it, and which rides use it. The rides have sheets of their own in `rides/`, the packages stand in `plan.md` (WA). Where it came from and what was measured: `research/water.md`. A trial of sections 1 to 4 works in the real park; what it leaves open is in section 9.

## 1. Drawing it

**Water is ground, like a path.** It lies on whole tiles, comes and goes at a tick of the day, and Undo and the sun take it back like a path.

| The finger | What comes |
| --- | --- |
| A line | A stream, one tile wide. A second line beside it makes it two wide |
| A line that comes round | A lake: the inside fills too, up to 150 tiles. Larger stays a ring |
| A line over water, with Grass | Land again. In the middle of a lake: an island |
| A path over water | A bridge, by itself |
| Water over a path | The path stays and becomes a bridge |

- **No new button.** The Path tab opens a row of three cards: Path, Water, Grass. That row works as the row for rails with coaster and train.
- **It closes kindly.** What counts is the line that the finger drew, also over a tile that cannot take water (a cloud, a road). So a lake at the edge of the clouds still closes. A round that misses its beginning by up to 1.5 tiles, short of it or past it, closes too; a line shorter than 8 tiles never does.
- **Trees and flowers.** What grew by itself makes way. **What the child put down stays,** each on a small piece of land of its own: a lake drawn round five tulips and a tree has six little islands. Nothing a child placed ever drowns or goes back to the cart by itself. Who wants water there takes the tree away first, or moves it.
- **Undo brings everything back,** also all that grew by itself, tile for tile. Grass over the water does too. Both looked at in the trial, for a lake of 36 tiles with a tree and a tulip in it.
- **What else stays dry:** the main road, rides, stalls, the little train's rails that lie there already, the feet of supports, the hill of a tunnel, the tiles before a counter or gate, the clouds and the beach. A stream of one wide stops at such a thing and goes on behind it; the line shows that gap before the finger lets go.
- **Under a coaster** water may be drawn, under low rails and high ones; only the feet stay dry.
- **Grass in a round** makes the inside dry too, up to 150 tiles, but only when the whole line lay on water. A line round the shore takes only what lies under it. Where boats need what would go dry, nothing changes.
- **While drawing** the line is white, as for a path. On letting go the water runs in from the start of the line to its end, a tile every 40 ms, at most a second. Calm: all at once with a soft fade.
- Water costs nothing from the cart, as a path does.
- **It is heard.** A rush with bubbles when it runs in, longer for a lake; by drawn water a soft lapping, far softer than the sea.
- **By keys and a screen reader** arrows and Enter lay tiles as for a path, and "water" and "bridge" are said.
- **It is never deep.** Nobody can fall in, and Pip says so by wading at the bank once.

**The coach** shows it once, on the free island from the first minute, on the own park on a day of its own after the train: the hand draws a round, then waits. Nothing on that day is lost by not doing it.

## 2. What it looks like

- The water lies 0.15 tile below the grass. Seen from the front that shows a **bank: a dark wall under a light rim**. That edge, and the flat light strokes on the water, tell it from grass in grey too.
- The strokes run along the screen in every view. (In the trial they stood upright from two of the four sides.)
- The corners are round, as those of paths are. The same rounding goes for a stream of one tile.
- Trees and bridges throw their shadow on it; whoever walks over a bridge does not stand in that shadow. No mirror image: it would cost a second drawing of everything.
- **Evening.** In the trial the water is dark and flat at dusk, next to warm paths. It has to hold light: the colour of the evening sky, pink to violet, in its strokes and strongest towards the far bank, and under a lamp that stands behind the water a warm yellow streak that starts at the bank, runs down the screen and dies out. The round glow of the lamps does not lie on the water. In snow the water is paler and cooler than in summer. Darkest blue only at night. No mirror image for it: a colour, and the lamps that the land shader knows already.
- **A tap on water** that builds and chooses nothing: three rings spread from the finger and fade in about two seconds, on the sea round the island and on drawn water alike, with the soft rush of water running in, at most twice a second. Flat on the water, a light crest with a darker hollow behind it. Calm: the rings stand still and fade. Not with something in the hand or while a line of path or rails is drawn.
- **Rain:** small rings on the water, a few on each tile, from the rain that is there already. Calm: rings that stand still. **Snow:** a white rim on the bank; the water stays open, so boats sail on.
- **Feasts:** paper lanterns that float (Chinese New Year), small pumpkins that bob (Halloween), a string of lights along the quay (Christmas). At most one for every six tiles of water, never in the way of a boat.
- **Life:** a duck with four young on water of at least 20 tiles that no ride uses, and dragonflies by day over a stream. How a duck swims, turns, dips and shakes herself is to be looked up first (rule 7 of `CLAUDE.md`). They keep out of the way of boats, and under bridges they may pass. The swans of the [swan pond](rides/swan-pond.md) are boats and stay there.

## 3. Bridges

- **Over plain water:** a low deck of planks on short posts, in any shape that a path has: bends, crossings, a jetty that ends. Visitors walk 0.05 tile higher.
- **Over the way of a boat:** an arch, 0.62 high, with a railing, and a ramp on the tile before and behind it. Under it there is 0.77 between water and deck. Two or three tiles of arch in a row share one hump.
- **So an arch needs a straight stretch:** a ramp, one to three tiles of arch, a ramp. No path joins at the side of a ramp, no gate or counter stands on it.
- **Who gives way?** What is there. A path that would cross boats without room for its ramps is not laid, and a quay whose boats would pass under a bend is not put down. The tile in the way lights up, as elsewhere.
- **The day knows nothing of it.** For visitors a bridge is a path tile. Only the picture lifts them, by `land.lift(x, y)`; so nobody's plan changes when a boat ride comes under a bridge.
- **Nobody gets stuck.** Water never takes a path away, and Grass or water never close the last way to a gate, which the rule for paths sees to.

**Rails.** A coaster runs over water as over grass: its supports stand beside it, up to 3 tiles apart, or 5.5 with the heavier spine for wide roads. On open water, where there is no land within that distance, a support may stand in the water on a stone foot, but never within 0.6 tile of the way of a boat. The little train crosses at most 3 tiles on its low wooden bridge, as at the beach, and never the way of a boat.

## 4. Boats find their own way

A boat ride is a quay with its back to the water. The child draws no way for boats.

1. Behind the quay lie as many water tiles in a row as the quay is long.
2. From there the boats follow the bank and keep it on their left, until they are back. That is the outer edge of the part of the water where one can go round. So **the way never crosses itself and boats never meet**.
3. A dead end is left out: boats do not turn there. Water that does not come round, such as one straight stream of one wide, gives no way. Then the quay is refused, and Pip shows a finger that draws a round.
4. Draw more water, and the boats go further, but not to where they would pass under a path that leaves no room for ramps. Whatever builds over or beside the water so that they cannot pass, they go round it. That holds from the next round on; who is on the water finishes the old way, and where water has gone by then, it is seen until the boats are in.
5. **Boats keep to the middle of a tile,** 0.19 free on each side. So whatever leans over the water counts as bank: the canopy and wheels of a stall, crowns, lamps, benches. In the trial a boat with riders sails right against an ice cream stall. Boats look for the row of water further out where such a thing stands, and where the water is one wide, a thing that reaches more than 0.1 over it cannot come there.
6. Water that boats sail on cannot be made grass while the quay stands. Pip says so, and the quay lights up. To make the lake smaller, take the quay away first.
   A rail is bank only where it hangs too low for a boat with riders; under a higher one they sail through, with the free height of an arch. A coaster drawn over water that boats use puts no low stretch or foot in their way, or it is refused. The other way round: a looping, a corkscrew or a helix that was there first keeps its gate or mast, and boats that come later go round its feet; where they cannot, the quay is not put there (`core/park/hung.js`). Its other posts move aside for them.
7. Two quays on one water each need a round of their own: two ponds with a stream between them, or the outer bank and an island of a wide water. A second quay on the same round is refused. Sharing it would need one timetable for both quays, also for empty boats, and the day does not know that.
8. **Why not is shown without words.** Where boats are in the way, their quay wiggles and lights up (in calm motion it only lights up). Where a new quay could have a round of its own, its picture blinks there for a few seconds (`render/park/nod.js`, `park.quayFor`).

The round is as long as the way: 0.36 tile a tick, about half the pace of a walk, at most 150 ticks.

## 5. Which rides, and in which order

| | Ride | Real type | Water | How the child makes it | Why here |
| --- | --- | --- | --- | --- | --- |
| 1 | [Lily boats](rides/lily-boats.md) | slow tow boats past gardens | drawn | quay by the water | Shows what drawing water is for. Works in the trial |
| 2 | Splash under any coaster (LO2) | splashdown | drawn, or the sea | comes by itself | The coaster that is there already becomes a water coaster |
| 3 | [Moon ferry](rides/moon-ferry.md) | dark ride and water coaster in one | drawn, under the splash | drawn as a coaster | What children know best from a day out. Rails, signs, handles and riding along are there |
| 4 | [Nutshell run](rides/nutshell-run.md) | log flume | brings its trough; ends best over drawn water | drawn as a coaster | A new sort of rail with its own speed |
| 5 | [Sleepy caves](rides/sleepy-caves.md) | dark boat ride past scenes | on the way of the lily boats | put over the canal | Makes ride 1 richer, needs no boats of its own |
| 6 | [Tumble tubs](rides/tumble-tubs.md) | round rapids boats | drawn, two wide | quay by the water | The way of section 4 with other boats |
| 7 | [Bumble boats](rides/bumble-boats.md) | bumper boats | drawn, a small lake | quay by the water | Each boat its own way: the hardest day to work out |
| 8 | [Splash garden](rides/splash-garden.md) | water playground | brings its own | put down | Small, for hot days; asks nothing of the others |

The water slide has a [sheet](rides/water-slide.md) already and stays with the beach. Pedal boats are there as the swan pond. A boat that shoots water at others is left out for now: getting wet is fun when you choose it.

**Moon ferry and nutshell run are cards among the rails,** beside coaster and train: Coaster, Moon ferry, Nutshell run, Train. The same gesture, the same handles for higher and lower, the same take away. What differs is a **sort** of track: its width, speed, slopes, supports and which signs it knows.

| | Coaster | Moon ferry | Nutshell run |
| --- | --- | --- | --- |
| Steepest drop | 40 degrees, 60 with a point | 40 | 40 |
| Highest | 7.2, pulled 8.5 | 7.2 | 4.5 |
| Lifts | one | one | up to three, one for each hill of the line |
| Signs | all | none that turns over: a curl becomes a round, a point a steep drop | none: a curl becomes a round |
| Level stretch | loses speed | the same | the current carries it, 1.2 tiles a second |
| Splash | when it runs low over water | always looks for water, up to 6 tiles from the line | at the foot of the last drop |

## 6. Getting wet, kindly

- Water flies up beside and behind the boat, never over who stands there. Spray stays 1 tile from every path and from where boats sail; where a path lies closer, the splash is lower (`render/sky/spray.js`).
- Riders get a few drops, shut their eyes and laugh, then shake themselves dry, each as its animal does. Nobody is cross.
- On a hot day it counts as cooling down, as the elephant's spray does. In rain and snow the wet rides are loved less, but stay open.
- Calm: rings in the water, no spray.

## 7. Riding along

- The land, the banks and the bridges of the park are seen from the boat. Its shader is the park's own; **a new uniform has to be set in `along/scene.js`** (lessons, RA).
- **Close to the water** the flat pattern is not enough: the nearest 6 tiles get a surface of 8 by 8 squares a tile that heaves 0.02, with a light line where it bends. About 1,500 triangles.
- A wake of two lines behind the boat, rings where a paw goes in. On the splash a sheet of drops to both sides, 120 at most, gone in 0.8 s, and six drops on the picture that run off. Calm: none of these, and the horizon stays level.
- Boats lean out of a bend by 2 degrees and bob 0.02 in 2.5 s. Flumes and ferries tip over the edge with the bow first.
- Dark halls: at most 6 seconds, always with lights to look at and the way out in sight. Never a fright, no sudden sound.

## 8. What it costs

Measured in the trial at 1024x768 on a build machine without a graphics chip; **not yet on the old iPad**.

| | Trial | Room |
| --- | --- | --- |
| Pictures for water and bridges | none | |
| Pictures of the lily boats | 15 kB file, about 0.2 MB on the chip | a ride 1 MB |
| Shapes, sent | 25 kB quay, 9 kB boat | everything in the build: 9.77 of 10 MB |
| Triangles, a boat | 3,960 at its finest | a ride 4,500 with riders seen normally |
| Triangles, a bridge | trial: 216 a tile; built: 150 a tile of arch or ramp, at most 56 a tile of low deck | 216 and 60 |
| Drawings | 2 to 6 more | 80 |
| A frame without water in view | the same, within what differs from run to run | |
| A frame with water, whole park view | 8 percent more | |
| A frame with a lake that fills the screen | 24 percent more, boats and bridge included | |
| Asking for a line of water | 1.2 ms; path 0.2 ms | `can` 4 ms |
| Finding a place for the quay | 2.5 ms; swan pond 2.6 ms | 4 ms |

- Water costs four texture reads more on a pixel of water, none on dry land.
- **A park without water costs nothing.** The land has two programs, and the one with water is taken only when the map has some. With one program for both, a dry park's land took 5 percent longer on the build machine (34.7 against 33.1 ms at 1024x768); with two it takes as long as before water.
- **Bridges are the dear part,** against 64 triangles a tile for rails. At most 60 for a tile of low deck, 216 only for an arch, and at most 2 MB for all bridges. As built (WA2) they stay under it: 80 tiles of arch are 1.7 MB, so no flat board is needed.
- The estimate of the build machine says nothing about the graphics chip of an iPad. The land is the dearest step there (8.4 ms). The measuring page has a lake that fills the screen, with lamps and two bridges; one run on the old iPad decides whether strokes and rim stay as they are.
- **The download is the narrowest.** All files of the build came to 9.77 of 10 MB on 25 December 2026, of which 1.45 MB are sets that no visitor gets yet. Water itself adds code only. The lily boats add 50 kB. The caves and every later ride go in sets that are fetched when they can stand in the park.
- Memory of all rides together: 0.2 for the lily boats, and an estimated 0.3 for each other one with a hall or a quay, 1 for the caves: about 3 MB. Of the 100 MB about 6 are not given out yet (architecture.md section 8).

## 9. What the lily boats cost as built (WA4)

- The set `lily-boats`: about 50 kB as sent, 0.2 MB of picture memory, fetched from the day before water comes. A boat is 3,372 triangles.
- Not tried: rain, snow, feasts and ghosts over water, a real iPad, a child. The heaving surface close by, the splash and drops of section 7 are for the rides that need them; the lily boats have their wake.

## 10. What the Moon ferry costs as built (WA5)

- The set `moon-ferry`: about 250 kB as sent, not the 60 that was thought, and 0.6 MB of picture memory. Fetched when its ride comes near. Most of it is the station, which is the coaster's house once more with more gates and a moon.
- The track is a line like a coaster's (core/coaster/sorts.js): a short hill after the station, under the boathouse, and level over water. The hill and the boathouse are triangles of the track, the moon, mole and fireflies pictures on them.
- Without water the boats ride all the same, and the sign of a pond shows where a lake would give a splash.
- Not tried: a real iPad, a child, ears on the sounds.
