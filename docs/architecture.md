# Architecture

A Vite app without a backend: plain ES modules, WebGL2 without a library, installable and offline through `vite-plugin-pwa`. Hosted on GitHub Pages at `/pips-sunfair/`, built from `develop` until the game is finished. Three.js is a tool here: the models are made with it and turned into pictures, and none of it reaches a child's device.

## 1. How the parts fit

```mermaid
flowchart LR
  Finger["input/"] --> Game["app/game.js"]
  Game -- Ask --> Park["core/park"]
  Park -- DayInput --> Worker["worker/"]
  Worker --> Day["core/day"]
  Day -- DayPlan --> Game
  Game --> View["render/park (draws the plan at tick t)"]
  Art["art/ (tools only)"] -. baked pictures .-> Paint["render/gl"]
  View --> Paint
  Game --> Along["render/along (3D)"]
  Game --> Ui["ui/"]
  Game --> Audio["audio/"]
  Game --> State["app/state (the save)"]
```

- **The park** is data with rules. A finger asks; the park does it or says why not.
- **The day** is a pure function of the park. Out comes a plan: everybody's whole day. Nothing in the picture ever decides something.
- **The picture** shows the plan at tick t. It has no memory, so turning the sun back costs the same as letting it go on.
- What stands still is given to the graphics chip once. What moves is looked up in the plan.

## 2. Contracts

[`src/contracts.js`](../src/contracts.js), [`contracts/picture.js`](../src/contracts/picture.js) and [`contracts/screens.js`](../src/contracts/screens.js) hold the types and what each call means. They were there before any code. `npm run typecheck` checks them and every file that names them. Changing them is a small commit of its own ([plan.md](plan.md), "Shared files").

| Module | Interface |
| --- | --- |
| `shared/catalog/` | One file for each ride and thing: `RideSpec`, `ThingSpec`. `index.js` gathers them. Facts only |
| `shared/{iso,clock,palette,animals}.js` | Tiles to pixels and back, ticks to hours, the colours and the rows of paint, the kinds of visitors |
| `shared/{pace,play-time,settings}.js` | As in the other Pip games |
| `core/world/index.js` | `worldOf(name)` → `World`: the fixed land |
| `core/park/index.js` | `createPark(state?)` → `Park`; `packPark(state)`, `readPark(text)` |
| `core/day/index.js` | `planDay(input)` → a maker with `step()`, `end()` and `result()` → `DayPlan`; `pack`, `unpack` |
| `core/coaster/index.js` | `trackOf(line, park, high?)` → `Tracked`: the whole numbers to save, the station and the `Track`; `trackSteps(line, site, high?)`, the same in small steps; `readTrack(points)` → `Track`; `trainAt(track, k)`, `supportsOf(track, ground)` |
| `core/train/index.js` | `readTrain(train, paths)` → where the rails lie, the stops and the crossings; `timetable(rails, from, to)` → `TrainDay`; `trainAt(rails, day, t, out)`; `passes(rails, day, crossing)`; `tilesOf(train)`; three `SAMPLES`; from a line to a `Train` in small steps (`Park.trying`) |
| `core/wishes/index.js` | `GUESTS`; `wishDone(guest, wish, plan)`; `guestIn(plan, name)`; `arrive.js`: `guestsToday(state, lastPlan)` |
| `worker/index.js` | `createDayMaker()` → `DayMaker`: in a worker, or in small steps on the page |
| `render/gl/index.js` | `createPainter(canvas)` → `Painter` |
| `render/sky/index.js` | `lightAt(t, kind, weather?)` → `Light`; `createSky(painter)` → the clouds, umbrellas, splashes, fireworks and rainbow of a frame; `showerOf`, `weatherAt`, `lampPaint`, `lampGlow`, `lampStep`, `burstsBetween` |
| `render/{land,crowd,rides,track,trains,giants,pip}/` | What each puts in the picture. Rides: one `RideShow` for each kind |
| `render/park/index.js` | `createParkView(painter)` → `ParkView` |
| `render/along/index.js` | `createAlong(painter)` → `Along`, loaded when somebody is followed with something to ride about, or gets on |
| `ui/play/index.js`, `ui/{home,album,settings}/index.js` | `createPlayUi`, `createHome`, `createAlbum`, `createSettings` |
| `ui/play/coach.js` | What Pip says and where he points |
| `ui/play/free.js` | `freeOf(root)` → the boxes of the buttons and the free part of the park ([screen.md](screen.md) section 5) |
| `input/index.js` | `createFingers(canvas, callbacks, { calm })` → `Fingers` |
| `audio/index.js` | `createAudio()` → `Audio` |
| `platform/`, `app/state.js`, `i18n/index.js` | As in Pip's Burrow; what the games share of them is the engine's (section 9) |

**A ride is a set of files with its name** and one line in each index: `shared/catalog/rides/<kind>.js` (facts), `art/models/rides/<kind>.js` (shape), `art/baked/<set>/<kind>*` (pictures), `render/rides/<kind>.js` (movement), `audio/noises/<kind>.js` (its noise), `audio/voices/<kind>.js` (its voice in the tune) and `ui/names/<kind>.js` (its name in words). The same for a thing, an animal and a giant. Nothing else knows it. So two packages that add something never edit the same line but one in an index.

## 3. The day

The heart of the game, in `core/day/`. A first version that passes its check is in [`reference/day/`](reference/day/README.md); why it is built this way: [research/day.md](research/day.md).

**Time.** 1200 ticks. A body walks one quarter tile a tick. A quarter tile, a place in a line, a seat, a spot at a stall and a place on a bench hold **one body at a time, and are reserved** before somebody goes there. That is why nobody can walk through anybody: it does not depend on the picture.

**Decisions are taken in order of time.** Everything that decides (a visitor, a friend, a ride that lets the next ones on) is an event with a tick. A heap gives the earliest one, and at the same tick the lowest number. **Who decides at tick t may only read what is there at t, and what was settled by events before it.** So:
- Something put down at t with `opens: t` cannot change anything up to t. In the reference, a ride put down at 13:00 moved nobody at or before that moment in any of 12 parks. In the first sketch, that took one visitor after the other, 38 to 78 of 100 stood somewhere else at that very moment.
- No rule may look ahead: not at a stall that opens later, not at a wish, not at the end of the day.
- The number of visitors of a day is settled in the morning. A ride put down later brings more of them, who arrive after it.

**A train is an event that knows its whole day.** As soon as it is there, its timetable is fixed, and the tiles of its crossings, with the few quarters beside a bend that its cars reach, are reserved for every time it passes, as if somebody stood there. So everybody who decides later walks round those moments. A train that is new at t may not disturb who decided before t: it leaves its first stop only when none of them comes over its crossings any more ([rides/park-train.md](rides/park-train.md)).

**The line is a real line.** A visitor who chooses a ride reserves a place in its yard, not a seat. Who comes first gets on first. The ride is an event of its own: each round it takes the first ones in the line, and the others move up. A full yard means choosing something else. (Measured: booking seats ahead let visitors overtake each other up to once a day each. A real line has none of that, and waiting falls from about 59 to 40 ticks.)

**Nobody ever holds a way that ends on a path.** It ends in a yard, at a stall, on a bench or at the gate; who only strolls holds the way on to the gate too. Before this rule up to 34 visitors in six parks stood where somebody else came by; with it none in 144 days ([behaviour.md](behaviour.md) section 6).

**Choosing goes by short rules in a fixed order,** not by a sum of points. Each walk carries its one reason (`why`), and that is the picture above the head. Later kinds of days, wishes and families add rules, not weights.

**Paths open and close during a day** (`opens`, `until`). A way is searched over the tiles that are there at the moment of deciding. When a tile goes, whoever still had to cross it decides again from where it stands; everybody else keeps their way. What goes is still there until its yard or tile is empty: a ride at most about 60 ticks, a path 4, a train until everybody has got off. `stands` and `lies` of the plan say so, and the picture follows those.

**No function that differs between devices.** Only `+ - * /`, comparisons, `Math.floor`, `Math.sqrt`, `Math.abs`, `Math.min` and `Math.max`, and whole numbers. `Math.sin`, `Math.cos`, `Math.pow`, `Math.exp`, `Math.hypot` and `**` may give another last digit in another browser, and then a photo leads to another day. A lint rule refuses them in `core/`. What a coaster means for the day is worked out once and saved as whole numbers.

**`Math.random()` does not exist** in `core/`: `rnd(a, b, c)` of the reference gives a fixed number for a visitor, a question and a day.

**Working it out.** In a worker, in about 0.1 s for 420 visitors on the build machine. The result is packed in typed arrays and handed over without a copy. Where a worker is not possible it runs in steps of at most 4 ms a frame. The old plan stays on the screen until the new one is there; up to the present tick they are the same, so nobody sees the change. A newer question makes an older one void.

**Order of the parts,** each a file under 400 lines: `plan.js` (the heap), `lanes.js` (what is reserved), `fields.js` (how far to every goal), `walk.js`, `line.js`, `choose.js` (the rules), `needs/<need>.js`, `weather.js`, `friends.js`, `where.js` (where somebody is between two ticks), `balloons.js`, `answer.js` (what helps against a balloon), `score.js`, `pack.js`.

**What is checked, for every park the tests know,** and never loosened:

| | Limit |
| --- | --- |
| Two bodies in one place at one tick | 0 |
| Two visitors closer than their bodies, 4 times a tick, everywhere, lines and yards too | 0 |
| A visitor inside a ride, giant, stall, tree, support or low track, with the real outlines | 0 |
| Anybody moved at or before a change: something put down, moved or taken away, at any tick | 0 |
| Somebody further than one step from where they were a tick before | 0 |
| Overtaking in a line | 0 |
| The same input twice, and in Node, Chromium and WebKit | the same, byte for byte |

`npm run clip` measures the first five on full parks, on hundreds of parks thrown together, and on parks with changes during the day. `npm test` does a small part of it.

## 4. From a model to a picture

One source for the park and for the ride: `art/models/<...>.js`, made with Three.js shapes ([how](how-to.md)). `npm run bake` turns it into files in `art/baked/`, which are in the repository. A build only packs them. **Models are finished from all sides, below and inside too.**

1. **The view.** Straight lines, no vanishing point, 30 degrees from above, from the south. A tile is 64 pixels wide and 32 high. Three sizes: 64, 32 and 16 pixels a tile. 4 by 4 samples a pixel, then one flat colour and an ink line of one pixel.
2. **One picture, three channels, no alpha** (`BakedModel` in the contract). Red is the number of a colour, green how it takes light, blue how far to the front it is; the green codes are a lamp, an ink line and 254 directions (`shared/palette.js`). The sketch had two pictures with four channels. This holds the same in half the memory and half the download, and paint is only another row of the palette. Measured on the pictures of the sketch: 80.8 to 40.4 MB, and 5.8 to 3.7 MB of files ([research/pictures.md](research/pictures.md)).
3. **What stands still is a picture; what moves on a ride is drawn live** from its shape, in the same pixels. See "What moves on a ride" below. The models taken over from the sketch still have whole rounds; the package of each ride replaces them.
4. **Rides are empty,** with a point and a direction for every seat. The real visitors from the line are drawn there. So the animal that a child follows really sits in the swan.
5. **Shadows** of small things are made by leaning the picture over; large things have 13 baked ones, one for each place of the sun.
6. **Shapes:** the same models, simplified, with the same numbers of colours, in `<name>.shape.bin`, packed into `<set>.shapes2.bin` (the same numbers in another order, section 8). Three sizes each, for the live parts of the park and for the ride along; what they may take is in section 8.
7. **`source`** in the JSON is a number made from the shapes. `npm run bake -- --check` finds a picture that is out of date, and CI runs it.
8. **Its own files for each model.** Sheets are packed when building (`tools/pack/`, `SetSheet` in the contract), one for each set, so two packages never touch the same picture. The sets, with what each may take, are in section 8: `common` (stalls, green, small things), `land` (gate, clouds, what stands there from the start), `pip`, `pip-low`, `visitors`, `meadow`, `garden`, `coaster`, one for each giant asleep and one awake, later one for each area.

The bake has a small rasteriser of its own in Node (`tools/bake/`): flat colours, straight view, triangles only, the same pixels on every machine. All models of the sketch take 41 MB of picture memory, where the sketch took 80.8, and look the same side by side ([research/pictures.md](research/pictures.md)).

### What moves on a ride

The owner played the sketch and found that rides jump. Pictures can never be smooth for something that turns in one place, so everything on a ride that turns, swings or travels is **drawn live from its shape** (`.shape.bin`), riders too ([research/smooth.md](research/smooth.md); working shaders in [`reference/live/`](reference/live/README.md)).

- **How.** All parts of all rides in view go in one drawing into a small picture of their own, 2 by 2 samples for a pixel, with the same three numbers as a baked picture. Then to one pixel, and then into the park as one picture for each ride, with its ink line. So paint, light, night, themes and who stands before whom need nothing new. That small picture is as large as the rides in view need, up to half of what the device can draw into each way; only beyond that would the rides farthest from the middle of the screen be left without what moves, each as a whole. Side by side, still and at normal zoom, it cannot be told from a baked picture. `Painter.live` and `RidePart` in the contract.
- **The rule, for everything that moves by itself,** at normal zoom (32 pixels a tile) and full speed: **no point moves more than 2 pixels from one picture to the next, and there are at least 20 different pictures a second.** Slower than 20 pixels a second: a new picture for each pixel. Faster than 60 (the coaster): a new place in every picture. Live parts keep it by themselves, as long as `parts()` has no steps in it: no rounded turns, no `Math.floor` of the time. What stays a picture (a friend who waves, a walk, a breathing giant) keeps it with enough pictures, or moves less. A step of a walk is measured at the body, not at the feet.
- **Whole pixels.** The painter rounds the place of a small part on the screen, and `on` tells which part somebody sits on, so that both move together. What turns in place is not rounded.
- **Colours.** The paint of the ride is for its own parts. A rider always brings the row that the same visitor has on foot, and a hat for a feast is a part of its own.
- **From picture to live and back.** A visitor walks to the seat as a picture, as everywhere, and becomes a part of the ride in the frame in which they land on the seat, because the posture changes then anyway. Same place, same turn, same row, same size. The test: the same standing figure, once baked and once live, is drawn over each other; its outline differs by at most one pixel.
- **Triangles** of a running ride with all its riders: 4,500 at normal zoom, 9,000 close by, 600 far out; 45,000 in view. The Moonflower, of which there is only one, may have 6,000, 14,500 and 800 without its riders, and the sunflower wheel 5,400 at normal zoom: its twelve riders alone cost 3,768. A horse is about 200 and keeps them close by and at the middle size, or its legs go. A visitor has 600 close by instead of 1,050, 300 at the middle size and 90 far out: a seated one is so few pixels that more cannot be seen (`cap` in a model's `ride`, `tools/bake/shapes.mjs`). Parts and shadows outside the screen are not sent at all (`render/gl/live-cull.js`).
- **What bends** (a petal, a trunk) is a row of stiff pieces that lie over each other a little. `joins` makes them one: no ink line between them.
- **Shadow.** The still part has its baked ones. Live parts lie flat in the shadow step, at their coarsest size or as the model that stands in for them far out (`RidePart.far`), so a boat's shadow swings along.
- **In the evening** the painter gives every ride that has live parts one warm light: round a point low in the middle of what moves on it (just over its lowest part, so the yard and the grass in front get it), a little wider than that reaches and up to its top, full inside and falling off evenly. What is drawn there (riders, fixed parts, the ground) takes the colour that it has under a warm lamp, and light on light stops at that colour. A ride does nothing for it: `painter.live(x, y, how, paint, parts, count)` is all. Bulbs stay `lamps` and `glowing()` parts of the models, for their halo. **Every `lamp()` of a still model** (a stall, a toilet, a lamp post) gives the same light, smaller: as wide as the lamp's radius, round a point halfway between the ground and the lamp, beside its glow on the ground. So a stall with one `lamp()` in the middle of its string of bulbs is lit with the friend behind the counter and the visitor in front; `lamp(0, 1.05, 0.4, 1.6)`, a little to the front, is one that does. One or two of them for a model: the bulbs themselves are `glowing()` parts.
- **Coaster cars** are live too, with their slope and lean. The giants may be: what turns or bends apart (a head, an ear, the pieces of a trunk) as live parts over a still body, and the rule above holds for them.
- **A small moving thing that is not on a ride** (a flag, a flower in the wind, a moth) may use the same way when it needs more than 8 pictures.

### Room for themes

The owner wants single rides and the whole park dressed up for a feast: Christmas, Chinese New Year, Halloween. The design is in [themes.md](themes.md), and packages TH1 to TH3 build it in version 1. **No other package builds a theme.** But every model gets the room for them from the start, because adding it later means touching every model:

- **Points to hang something** (`Hang` in the contract) on the still part of every ride, stall, lamp, tree, gate and station: along edges, on top, on poles, on the front, on the ground. For visitors, friends and Pip a point on the head, for a hat. A point on the ground lies inside the thing's own outline, so decoration never stands in anybody's way.
- **Colours with a role** (`ColourRole`): roofs, trim, poles, base, cars, cloth, leaves and blossom use the same numbers of the palette in every model, each with a lighter and a darker one and its own ink. A theme is then a row of the palette, as paint is, and needs no new pictures. The land takes its colours from a row too, so snow or fallen leaves is a row.
- **In the park:** a theme on a thing, on an area and on the park. The smallest that has one counts, and `plain` keeps a thing as it was. Asking for an area or the park also clears the choices under it, because who taps "whole park" expects everything to change; one undo brings them all back. The child's own paint stays saved underneath.
- **The day knows nothing of it.** The same park with and without a theme gives the same day, byte for byte. There is a test for that.
- Decoration comes in a set of its own for each theme, loaded and dropped like that of an area. In the ride it stays out of the room of the car and of the seat, and the strings are one mesh.

## 5. Drawing

`render/gl/` in WebGL2. The sketch does this already ([`reference/park/site/js/draw.js`](reference/park/README.md)); its look is what the owner chose, so **a new version is compared with it, picture by picture.**

| Step | What |
| --- | --- |
| 1. Shadows | Into a picture of their own. Leaned pictures and baked ones |
| 2. Lamps | In the evening, at a quarter of the size: how strong the light of lamps and rides is in each place. After step 4 that place takes its colour under a warm lamp, and every pixel that is a lamp gets a soft halo, in three drawings however many there are |
| 3. Land | One drawing: ground, sea, paths, with shadow |
| 4. Floors, tracks, then everything that stands | Each picture knows for each of its pixels how far to the front it is, so nothing is sorted |
| 5. Enlarged | The park is drawn at the size of its pixels and then enlarged, so a sharp screen costs no more |

- Light: the sun in three steps on 256 directions, from a small table that is made new for each frame.
- The island is 16 blocks of 16 by 16 tiles. A block out of view is not drawn.
- **Water that a child drew** is in the map of the land as a yard without a path (`GroundByte`), so the land's one drawing shows it: a little under the grass, with a bank, strokes along the screen, rings of rain, the evening sky and the streaks of lamps (`render/gl/water.js`). A park without water is drawn pixel for pixel as before. A path over water is a bridge of its own triangles (`render/land/bridges.js`), and `land.lift(x, y)` raises whoever walks on it. Its shadow lies on the water only: it stays out of the layer of the shade that walkers read. The rings of a tap on the sea or on drawn water are the land's too: at most four taps as uniforms (`render/land/ripples.js`, `render/gl/ripple-shader.js`), read only by pixels of water.
- Nothing is worked out for what cannot be seen (`render/park/view.js`): far outside the screen a ride keeps only its still picture, and somebody on foot and a stall are left out. The margins are wide enough for height, shadows and evening light, so the picture is the same, pixel for pixel.
- `common`, `land`, `pip` and `visitors` are always there. Any other set is loaded the first time something of it stands in the park, and stays: all of them together fit (section 8). `pip-low` comes with the first coaster.
- When the graphics context is lost, everything is loaded again and the day goes on.
- **No screen stays empty without a word** (`render/gl/health.js`). A program that the chip refuses is linked once more with other text before it counts as failed (Safari now and then refuses a sound shader; `render/gl/device.js`). A program or set of pictures that fails is tried once more. Without a program that only adds something (shadows, lamp light, live rides) the park is drawn without that part. A second lost context within two minutes, or an error with a screen of one colour, is drawn with fewer pixels. Without the sprite, floor, land or show program, without the pictures of `common` or `land`, or when the lighter way fails too, `draw.failed` asks for a grown-up, with a small line that names the fault and the graphics chip. The park is saved as always. For a device that shows no park there is `measure/check.html` beside the measuring page: it makes every program, draws a small park and writes down what failed, to copy by hand.
- **No shader builds an array with a constructor** (`vec4[4](…)`, `vec2[9](…)`): the compiler of the Mali chips in many Android tablets and phones refuses it, and then nothing is drawn. Declare the array and set each element (`tests/render/gl/shader-rules.test.js`).

**What we do when the oldest iPad cannot follow.** M0 measures each step apart. Only `render/gl/` changes, the contract stays. In this order, and only as far as needed:

| Too slow is | Then |
| --- | --- |
| Everything, a little | A steady 30 pictures a second (built, see below); the 32-pixel size from a closer zoom on (1.4 to 0.8 million pixels) |
| The land | Drawn once for each block into a picture, and again only when the light changes a step |
| The shadows | At half size, and renewed ten times a second |
| Depth for each pixel | Depth for each picture, with things cut in two where somebody walks behind them. The last resort: it touches the models |
| Live rides | First what nobody sees: their shadow ten times a second, and only the part of the small picture that is in use brought down to one pixel. Then the small picture anew every other picture, **but only on a screen that still gets 40 or more pictures a second:** below that rides would jump, and the rule of 20 different pictures a second comes first. Then the coarser size of the shapes; then the rides nearest to the middle of the screen at full pace and all others ten times a second; then riders of far rides at their coarsest size. Never back to baked rounds: nothing is baked for that, and none is needed |
| The ride | 384 by 288 pixels, half the triangles, shadows renewed once a second |
| Memory | The largest size only for the sets that are near (section 8, "In reserve"); then fewer frames for giants |

**The first old iPad (24 December, [progress/M0.md](progress/M0.md))** asks for the first step under "Live rides": their four drawings took 11 ms with 96 riders, over 6 and under 12, of which the shadow 1.4 and bringing down 2.9. It drew 28 to 40 pictures a second, so **not** every other picture: that would leave 14 to 20 different ones. If more is needed there, the land comes first, the dearest step of all with 8.4 ms, and what that gains goes to the rides. It ran the sketch; nothing beyond the first step is built before the game itself has run on it (M0, second round).

**The steady 30 is built** (`app/loop.js`, 28 December). The loop judges two seconds of moving pictures at a time, with the engine's `look/steady.js`, as the other Pip games do. A device that cannot keep the pace of its screen gets 30 even pictures a second, for the rest of the visit; one that can keeps every frame, up to 60. The engine's other step, a softer picture, does not apply: the park is made of pixels. Not tried on a real iPad.

If all of that is not enough on an iPad Air 2, the owner decides whether that device stays the floor.

## 6. Riding along, and the save

**Riding along** (`render/along/`, from [`reference/park/site/ride/`](reference/park/README.md)). The same WebGL2, other shaders: real perspective, drawn at the pixel size of the park. The coaster's own track, the visitors where the plan puts them, the light of that moment. One camera goes from the slanted picture to the seat without a cut, and back at any moment; the park's live shapes and its pictures are not quite alike, so at both ends the picture from before fades off the new one (`app/along-flow.js`). The picture never tilts. The land lies a little under 0 (`LAND_UNDER`): a floor lies only a few thousandths over it, and the two would change places from one picture to the next. Far off the small things of the ground fade into the colour round them, else they sparkle as the view turns. The pixel park is not drawn meanwhile. Code, park and programs are made ready while somebody is followed and there is something to ride (`app/along-ahead.js`), in small shares, and dropped a while after. What is drawn only to ready a program goes into a small picture of its own, never to the screen (`render/along/targets.js`): a frame in which the park is not drawn too would show that black. What is still to do after the tap goes on while Pip walks along the platform and hops into the front car (`render/pip/boarding.js`); the station is drawn half there meanwhile, so that its roof does not hide him. Small plants and stalls are joined for each block of land, or there are far too many drawings.

**The save.** Key `pip-sunfair.v1`, with `pip-sunfair.v1.backup`. The types are in `contracts/screens.js`. Reading and writing it, the backup, export and restore are pips-engine's (`platform/store.js`); `platform/store.js` here says the key and what differs for a fair: the photos written small, the limit of its length, and that a newer save is left alone.
- **A park is a short text** (`packPark`): numbers of kinds and tiles. Forty rides and 400 things stay under 6 KB. The land is never saved. What a version does not know is kept and written back. The trains get the letter `L` there. A park with trains that an older version changed may have something on the rails: then that train is left out, never the park. Water has `W`, the rides with boats `WR` and the day of both `WD`: an older version keeps them. Where it built on the water, that stays and the water there goes; a quay that lost its place or its water waits in the text. The way of the boats is not saved: it follows from the park.
- **All Pip games share about 5 MB** on `taurgis.github.io`. The whole save of this game stays under 300 KB, with a test. Ninety photos each with their park would take 540 KB, so in the stored text the park of a photo is what it shares with another one: the one before it, or an earlier one that is far more alike (`platform/save-text.js`, which also says what the game before that reads). Only parks with nothing in common can still pass the limit; then the oldest photos go, from the album in hand too, never a park.
- **Photos** (320 by 240, or 240 by 320 on a screen held upright) lie in IndexedDB, in `platform/pictures.js`. A photo without its picture still leads to its moment. Without a database the picture is kept for the visit. Pictures that neither the save nor its backup names are thrown away at the next start, except those of the parks.
- **Where the sun stands is kept with each island** (`sun`, `freeSun`, `app/visit.js`): at every change, every ten seconds, and when the page is hidden or the park is left. Who comes back finds the park at that moment, so nothing that was put down later in the day seems gone. A day that was left in the evening shows its card again.
- **The picture of a park** for behind the start screen is taken at midday when it is left or hidden, and lies beside the photos (`app/park-picture.js`). Reset and restore throw it away. The park is not drawn live behind the start screen.
- **The last day each island was played** is kept as `played` (a date, nothing finer), to welcome a child back after a week or more (`lasting.md` section 2). A save without it goes by the day of the play time.
- `playLog` holds the days before today, the last 28 with play, as `{ [day]: [seconds, days] }`, for "How it is going" in the grown-ups corner. pips-engine files and merges them (`platform/play-log.js`); `app/progress.js` says what the page shows of the park. The privacy page, when it comes, names those 28 days.
- One writer (`app/state.js`), two tabs, only its own copy, never raise `version` on its own: as in Burrow. A save with a higher `version` is never written over, and the grown-ups corner says so.
- **A field that a version does not know is kept** and written back, at every level of the save (`platform/save-shape.js`), so a tab with an older version never throws away what a newer one added.
- **A park that this version cannot read is never written over** (`app/islands.js`). Before anything else is saved in its place it moves aside (`unread`, then `spare`; `freeUnread` and `freeSpare` for a free island), and it comes back by itself once it can be read. With no room left to move it to, that island is not saved and the text stays where it is. `tests/app/saves/` holds a save of the first version that must stay readable for good.
- **The free island keeps a park for each beginning** (`shared/beginnings.js`): `free` is the empty island; the village fair has `fair`, `fairSun`, `fairUnread` and `fairSpare`, which work as the four fields of `free` do, and the story wood (`wood`) and the western lake (`west`) have four such fields each. A beginning that nobody changed takes no room: its park comes from `app/beginnings/`, the text that `npm run beginnings` writes from a recipe in `tools/beginnings/`. Its card lies in the blur behind `ui/beginnings/`; a changed one shows its own last picture, which lies beside the photos. Begun anew, the park that stood there waits in `fairSpare` until something else is put aside there.
- A new field gets a line in `sanitize()` (`platform/save-shape.js`) and a test. `merge-saves.js` and `resetProgress()` take any field as it is; add a line there only when both tabs' values have to be put together, or when starting again has to clear it.

## 7. Folders and import rules

```text
src/contracts.js, contracts/   the types
src/main.js                    under 200 lines: makes the parts and connects them
src/app/                       game and one small file for each of its parts (sun, building, help, evening,
                               follow, along, album, guide, islands, guests, coach, around, camera), state, menus, loop
src/core/{world,park,day,coaster,wishes}/
src/worker/                    the day in a thread of its own
src/shared/                    facts that more than one part needs
src/render/{gl,sky,land,crowd,rides,track,giants,pip,park,along}/
src/input/  src/audio/  src/platform/  src/i18n/
src/ui/{base,names,play,home,album,guide,settings,prompts}/
art/models/  art/baked/        models (Three.js) and their pictures
measure/                       the page that measures a device
tools/                         bake, pack, clip, days, film, brand, licences, lint rules, meters
docs/reference/                the sketch with the ride, the time-ordered day, the tunes
```

Checked by a test from A0:
- `core/` imports only itself and `shared/`. `shared/` and `i18n/` import only themselves. `core/`, `shared/` and `worker/` use no DOM, no WebGL and no `Math.random()`; `core/` none of the functions of section 3.
- `render/`, `audio/`, `platform/` and `input/` may use those and `contracts.js`, not each other. Inside `render/`: `park/` and `along/` may use the others, and all may use `gl/` and `sky/`.
- A folder in `ui/` may use itself, `ui/base/`, `ui/names/`, `i18n/`, `shared/` and `contracts.js`.
- `audio/`, `i18n/` and `ui/` may also use their own part of pips-engine (section 9).
- Only `main.js` and `app/` import everything. Nothing in `src/` imports `art/models/` or Three.js.
- Only the save that `platform/store.js` sets up touches `localStorage` (through pips-engine's `platform/store.js`), only `platform/pictures.js` IndexedDB. Nobody clears either.
- No file in `src/`, `art/models/` or `tools/` is longer than 400 lines, and no line longer than 160 characters. The sketch has lines of a thousand; do not copy that.

**Messages.** Each feature has one `messages.js` with one block per language. **Styles.** Each feature has its own CSS file. **Browser tests** find buttons through `data-key`.

## 8. Budgets

The floor is Safari/iOS 15 on an iPad Air 2 (2 GB of memory). On Android the lowest device kept in mind is a Samsung Galaxy Tab A8 (Mali-G52, 3 or 4 GB, 1920 by 1200). Nothing is measured on it yet. "Sketch" was measured in a browser slowed down six times, with 420 visitors; its graphics chip says nothing about an iPad. **For computing, twelve times slower is that iPad, not six:** measure a new day, a planner and loading so. Where a package asks for something "at six times slower", that number stays for what is finished; what is still being made aims at half of it.

| What | Limit | Sketch | Old iPad |
| --- | --- | --- | --- |
| Pictures a second | at least 30 | not measured | 30 to 40; 28 with 96 riders live, renewed every picture |
| Work for one frame | 4 ms on average, never over 16 | 0.4 to 1 ms, slowest 15 | 3 to 6 ms; with live rides 7 to 8 |
| Drawings in the park | 80 | 53 to 72 | 54 to 72 |
| Picture memory, everything counted | **100 MB**, 70 on a phone | 112 MB, later 89, and the ride 18 | 200 MB stayed open |
| A new day | no frame over 50 ms; about 3 s in the worker, see below | 0.41 s, slowest 71 ms | 0.8 s on the page, 1.0 s in a worker, a step of 125 ms |
| Triangles of live rides in view | 45,000, and 4 drawings of the 80 | none, all pictures | 57,780 cost 9 to 11 ms a picture |
| Triangles riding along, with shadows | 45,000, at most 70,000 | 22,000 to 60,000, at most 146,000 | 36,000 to 76,000, 18 to 23 ms a picture |
| Drawings riding along, with shadows | 60 | 42 to 106, at most 196 | 82 to 137, at most 187, fast enough |
| First download, as it is sent | 7.3 MB, first screen within 1.5 MB | 5.8 MB, the ride 1.9; the game now about 6.6 | not measured |

**A new day:** 0.5 s was asked first. The game's own fullest park takes about 3 s at twelve times slower (about 0.2 s on the build machine), nearly all of it in the decisions of the visitors themselves ([progress/BH.md](progress/BH.md)). That is accepted: it is worked out in a worker, and the day that runs goes on until the new one is there. Handing the day over in pieces, in order of time, is an open choice, taken only if the measurement of the game on the old iPad asks for it.

The last column is the measuring page on an old iPad with iPadOS 15, 24 December 2026, with the park of the sketch ([progress/M0.md](progress/M0.md)).

### Who may use how much picture memory

**Nothing has to be thrown away while playing.** A child may put every ride of every area on one island, on an old iPad, so all sets together have to fit. That is possible since rides move as shapes: the pictures of an area are now only what stands still.

| Set | What | Now | At most | Whose |
| --- | --- | --- | --- | --- |
| `common` | Stalls, green, decoration, small things, what visitors carry, umbrella, the friend in a booth | 2.9 | **3.5** | T1, T2, WE |
| `land` | Gate, posts, clouds, and what stands on the island from the start: mountain, arch, lighthouse, big tree, big flower | 4.0 | **4.5** | LA |
| `pip` | Pip in his park | 1.4 | **1.45** | PP |
| `pip-low` | His walk with his head low, loaded once a coaster stands | 1.0 | **1.05** | PP |
| `visitors` | Six animals, every walk and posture | 4.1 | **5** | V1, V2 |
| `meadow` | Carousel, caterpillar train, teacups, Sun Clock | 1.6 | **2.5** | R1, R2, R3, SC |
| `garden` | Wheel, pond, slide, Moonflower | 1.3 | **2** | R4, R5, R6, MF |
| `coaster` | The station in its directions. Cars are live | 0.6 | **1** | CR |
| `swing-boat` | The frames, steps and fence. The boat is live. Fetched when its ride comes near | 0.1 | **1** | R7 |
| `chair-swing` | The sand, tower and fence. Crown and chairs are live. Fetched when its ride comes near | 0.3 | **1** | R8 |
| `lily-boats` | The quay. The boats and their foam are live. Fetched from the day before water comes | 0.2 | **1** | WA4 |
| `moon-ferry` | The station in its directions, gates, moon, mole and fireflies. The boats are live. Fetched when its ride comes near | 0.6 | **1** | WA5 |
| `story-corner` | The stage, board and fence. Players and props are live. Fetched when its ride comes near | 0.3 | **1** | SN |
| `elephant-asleep`, `-awake` | Still body as a picture, the rest live | 0.7 and 1.3 | **1 and 2** | EL |
| The other giants asleep | As they lie under their clouds | 1.8 together | **2.5** together | LA |
| `train` | The stop of the park train, and small things. The train itself is live | 0.01 | **0.25** | TN2 |
| Rails of the park train | Triangles that lie still (`lines`): 64 a tile, 144 bytes each, for about 220 tiles in all | | **2** | TN2 |
| `theme-<name>` | At most three in memory at once | 0.15 each | **0.5** each, 1.5 together | TH1, TH2 |
| `secrets` | | | **1** | SE |
| Shapes of live parts and riders, on the graphics chip | As the painter lays them there, not as files | 2.7 for riders and elephant, once every size was seen | **4** | GL |
| Pictures that are drawn into | Of which 7 for live rides: 1024 by 1024 samples with depth, 512 by 512 pixels | | **25** | GL |
| Pictures of the other sides | Made on the device, of what is on the screen and does not show its front ([view.md](view.md)) | 4 to 8 in the prototype | **8** | VW |
| **Version 1, everything on one island** | | | **72.25** | |
| While the view turns | Its own picture, for a second | 12 in the prototype | **12** more, and the 7 for live rides back | VW |
| Riding along | Its own pictures and shapes | | **10** more | RA |
| Mine train | A set of its own, out of the share of beach and rocks below (swing boat and chair swing are above) | | **1**, in those | R9 |
| Later: beach, forest, rocks, snow | Three rides of 1 and one of a kind each | 4.3 for two | **4** each | |
| Later: four giants awake | In place of asleep | | **2.5** each, so 6 more | |
| **The whole game, everything on one island** | | | **94.25** | |

- "Now" is measured on `develop` on 24 December 2026, since shadows are bits, with models of the sketch in places where a package is still at work: colours 4 bytes a pixel, shadows 1 bit, pages as full as they can be.
- **How it is counted:** `tests/tools/pack` adds up each set and refuses more than its share. A package that makes a set smaller puts the new limit there in its last push, so nobody is held to a number before the work for it is done. A new set adds a line here and there.
- **While riding along** the park is not drawn. Once the whole game is there, the picture of live rides (7) is given back for the time of the ride: 94.25 + 10 - 7 is 97.25. The same for a turn of the view: 94.25 + 12 - 7 is 99.25. The two never happen together.
- **On a phone** the limit is 70. The pictures that are drawn into follow the size of the screen, so there they should take clearly less than 25; that is an estimate, and PC measures it.
- **Shapes: the chip and the files are two things.** On the chip the painter has each point of a shape once, a texel of 16 bytes, and beside it the numbers of the corners, 6 bytes a triangle: riders and elephant take 2.7 MB at every size (8.2 when every corner was written out; the files are 2.5). A corner still takes two looks in a texture. Both pictures grow a few rows at a time, and the painter keeps no copy of its own beside the file.
- **The files of the shapes** are not picture memory. What they cost is the download, and compressed they are 44% of that. Those that are downloaded may be 10.5 MB (10.49 today, so the next shape has to make room first), and the test holds them there. Who is close to the child on a ride, sitting, standing or at work, is seen from arm's length and has finer shapes of their own (the set `near`, about 1.2 MB, loaded only when a child gets on). No smaller points and no coarser visitors to make room.
- **Shapes are sent in another order** ('PSH2', `ShapeHead` in the contract): each coordinate as what it differs from the point before, the bytes of one kind together, each corner as how far it lies under the next new point, and a size that is there twice written once. The same numbers then pack 2.2 MB shorter on the first visit. `tools/pack` makes it; the game puts each model back where it lies before it reads it (`shared/shapes-packed.js`), with a pause after each 20 ms of work (fewer pauses, since each waits for a picture of the park), so that nothing more is kept in memory and no step is long: all sets together are 0.3 s at six times slower, the slowest model 16 ms. The files have a new name, so that no version takes one form for the other. The server also sends the old files of the sets in `OLD_FORM` (`tools/pack/later.mjs`): a version from before may still be running and ask for them.
- **A set is there whole or not at all.** Its pictures and its shapes count as one: with pictures alone a ride is a bare frame, and a turned one, which is made from its shape, is nothing at all. That is what the first change of form did to a page of before that went on under the new service worker. A file that fails is asked for once more past what the browser kept (`?fresh`, `render/gl/sheets.js`), which also mends a sheet that names a file that is gone. If that fails too, the lot of the ride shows a bandstand and the set is asked for again after 3 s, 6 s and so on up to a minute, and when the internet is back (`render/park/pictures.js`, `again.js`). Pictures that went with a lost context come back the same way.
- **A page never opens a park under the service worker of another version** (`startUpdates` of pips-engine, with `makeRoom` before a park opens in `main.js`). A new worker takes over only while the game is hidden, and the page then reloads; but an old iPad can stand still in between and go on with the old page. Such a page reloads when it is seen again on the start screen, and at the latest when a park is chosen. When a park is open it stays, and reloads once it is hidden if something in it did not come. So **who changes the form of a file that is fetched later gives the file a new name, and this version recognises a sheet that it cannot read.** `tests/e2e/next-version.e2e.mjs` plays such an update.
- **The download is counted as it is sent.** GitHub Pages compresses `.bin`, `.json` and code (looked at on the live page). The pages of pictures are sent as they are, so `tools/pack` filters each with the one filter that packs it shortest: 0.26 MB less than a guess row by row, and not a pixel other. On 30 December the pictures and shapes that are downloaded are 5.7 MB as sent. **They may be 6.3 MB,** and the test counts that. **A set of which nothing can stand in the park yet is not downloaded** (`tools/pack/later.mjs`): the sets of the areas that do not open yet and their giants awake, 1.2 MB as sent. The sleeping giants are: their heads show above the clouds.
- **Sets fetched later.** A ride that few parks have yet is a set of its own that is not in the first download (`shared/later-sets.js`): the swing boat, the chair swing, the lily boats, the Moon ferry and the story corners now. A new one adds its name there and nowhere else for this. The park fetches it once the hearts come within 150 of it or the ride is known (`render/park/pictures.js`), and waits for it only when such a ride stands: else it comes after the park is shown, so that no child waits. The service worker keeps it (network first, so a new version brings new pictures) and it is there offline from then on. Until it is here its lot shows a bandstand, riders inside are not drawn, and it is asked for again until it comes: never a hole, never a stuck park. A set for water or for a ready-made park goes the same way. Two numbers are watched: what the first visit sends and what is kept once everything has come (`tests/e2e/budget.e2e.mjs`, at most 7.3 and 8 MB, today 6.6 and 7.3; pictures and shapes 6.3 and 7 MB in `tests/tools/pack`).
- **The shares were counted anew at the end of 24 December,** when the packages of these sets were done: visitors, meadow, garden, coaster, train and themes had kept 10.25 MB more than they use.
- **What is left over,** nearly 6 of the 100, is for the animals of later areas and for what nobody has thought of yet.
- **What stands still is not drawn live** to save its picture. It would cost triangles in every frame, and the picture for live rides has room for what moves only.
- If a giant's waking needs many pictures, they are a set of their own that is loaded for that moment and dropped after it.

**In reserve,** measured on the sets of that day, and not needed for anybody to go on:

| Step | Saves | Who |
| --- | --- | --- |
| **Shadows as bits.** A baked shadow is black or white and takes a byte for each pixel. Eight of them fit in one byte: `tools/pack` lays them in the bits, the shader looks at one bit | 4.4 became 0.55, over all sets | Done |
| **The mountain without its foot.** In versions 1 and 2 clouds hide it. The whole mountain then comes with its own area | Up to half of 1.8 | LA |
| **The largest size on pages of its own,** loaded only for the sets that are near. It is 24.5 of the 33.4 MB of colours | About 70% of every set that is far away | AR and GL, only when the old iPad closes the page at 100 MB (M0). It is the step "Memory" of section 5 |

**No step blocks for more than 50 ms.** Loading a set goes in pieces of at most 1024 by 512 pixels a frame. Shader programs are made behind the start screen.

**Tests with a time limit** count processor time (`process.cpuUsage`), not the clock, and only on a local machine. A busy machine once made a good test fail in an earlier game, and then threads skipped the hook.

## 9. Where code comes from

**A0 copies [Pip's Burrow](https://github.com/taurgis/pips-burrow)** at the newest commit of `develop`, or of `main` once that game is finished. Write the commit in the report. Read that repository, never push to it.

| From Burrow | Use |
| --- | --- |
| Settings of all tools, workflow, `tools/{lint-rules,license}/`, `tools/{compat-lint,check-licenses,typecheck}.mjs`, `public/`, `src/polyfills.js`, `tests/{tooling,helpers}/` | As it is, with the names changed. The hook is another one (`CLAUDE.md`) |
| `src/{i18n,platform}/`, `src/ui/{base,settings,prompts}/`, `src/shared/{pace,play-time,settings}.js` | As it is. Names, save key, manifest and colours change |
| `src/audio/` | The engine as it is; other tunes, voices and effects |
| `src/app/{state,merge-saves,preferences,play-time,menus,loop,crash,guard,recovery,startup-error}.js` | The form |
| `src/render/`, `src/core/`, `src/levels/`, `src/input/` | **Not.** Another way of drawing and another game. Its animals and the new Pip are worth looking at for shape and movement (`src/render/{figures,pip}/`, `docs/research/animals.md`) |

**Later, from [Pip's Penguins](https://github.com/taurgis/pips-penguins) (`5a82359`):** `ui/base/slid-taps.js` and `ui/base/ghost-taps.js`, so that a tap that slid on a button counts and a second quick tap presses nothing new.

| From the sketch in `docs/reference/` | Taken over or written new |
| --- | --- |
| `park/bake/` (models, elephant, kit) | **Taken over** as a start for every model, one file each. Then each ride package improves its own by its sheet |
| `draw.js`: the steps, the shaders of land, light and shadow | **Taken over,** split up, with the new picture format. This is the look that was chosen |
| `world.js`: the island | **Taken over** as data. Ids and numbers of hearts of version 1 may not change any more after D1 |
| `park.js`: finding a place, ways that grow, yards | **Rewritten** from its rules: other data, changes in time, undo |
| `big-rules.js`, `crowd.js`: the day | **Rewritten** on [`reference/day/`](reference/day/README.md) and the design of guests and staff. Its lanes of quarter tiles stay |
| `coaster.js`, `rail-room.js` | **Rewritten** by the rules of [rides/coaster.md](rides/coaster.md). Going round what stands there stays |
| `play.js`, `ui.js`, `sound.js` | **Not.** Everything in one file, texts in Dutch in the code. A picture of what it should feel like |
| `follow.js`, `album.js`, `giants.js` | The ideas; written new in small files |
| `site/ride/`: riding along | **Taken over,** split up, with fewer drawings and the giants alive |

The reference is code to read, not to import. Lint, types and dead code skip `docs/`.

**From [pips-engine](https://github.com/taurgis/pips-engine), as a package and not as a copy.** A change to these is made there.

| In `src/audio/` | From the engine | What is Sunfair's own |
| --- | --- | --- |
| `mixer`, `read-aloud`, `speech-bus`, `steps`, `music/{sequencer,theory,reverb,express,partials,composer}` | All of it: a file of one line | Nothing |
| `audio/index.js` | `createSound` (`audio/sound.js`): the context, muting and waking, how effects and Pip take turns, the timer of the music | What it hands in: the music of the place, no notes while a finger is down, its budget of voices, the park round you, `around`, `day` and `along` |
| `audio/effects.js` | Reading the book of sounds and making a plan sound (`audio/effects.js`) | The sounds themselves (`sounds/`) |
| `music/engine.js` | `MusicEngine` | The feasts, the voices of the rides, the tune that goes on from place to place, the tune of a show |
| `music/instruments.js`, `music/bank.js` | The instruments and the built notes | The five of the feasts (`music/feast-instruments.js`) |
| `music/lines.js` | The phrases and their variations | Two tunes that take turns |
| `music/bar.js`, `music/park.js` | `openBar` and the figures of a bar | How a park theme is arranged (`theme.arrange`, `theme.ranges`) |

The budget of voices, the park round you, the noises, the sounds and the tunes are Sunfair's own.

**Small parts of the screens** are the engine's too: the wait of a button that has just appeared (`ui/play/settle.js`, one for the whole page in `ui/base/settle.js`), the offer of the sound under the speaker (`ui/play/sound-offer.js`), the sign that a list goes on below (`ui/base/more-below.js`) and the words of the play screen that all games share, with Sunfair's own over them (`ui/play/texts.js`).

**The parts round the game** that no save touches are the engine's (D1): the back button, installing, the parts of the service worker's update, the crash reports, the play limit and play time, the frame loop with its pace, the lost picture, the start that fails, the sounds of the buttons, the guard for what may fail and the hook for the browser tests. Most are imported from `pips-engine/platform/` and `pips-engine/app/` where they are used. What Sunfair says of itself stands in a small file at the old path:

| File | What it hands over |
| --- | --- |
| `platform/crash-reports.js`, `platform/pwa.js` | What only the game's own build knows: the DSN, the release, the mode, the Sentry package and the worker's registration. Both go through `pips-engine/platform/shell.js`, the seam for a later app: a build with the condition `app` gets a shell that reports nothing and offers no install or update (engine `docs/how-to.md`) |
| `platform/play-limits.js`, `shared/play-time.js` | That Sunfair counts park days, not levels, its own choices for a break, and `daysSince` |
| `app/loop.js` | Its judge of a slow device (`look/steady.js`, section 5) |
| `app/{crash,recovery,startup-error}.js` | The game's crash reports, the notice with Pip, the name of the game. Only Sunfair's notice for a refused shader takes the fault with it |
| `app/button-sound.js` | The buttons that make a sound of their own |

`app/preferences.js`, `app/warm-up.js`, `platform/pictures.js` and the park's own style sheet against zooming (`ui/base/zoom.css`) stay Sunfair's own.

**What is around the save** is the engine's too (D3): the save as it is now and two tabs (`app/state.js`), how their changes are laid together (`app/merge.js`), and the cards, the settings and what lies over any screen (`app/around.js` of the engine, which `app/menus.js` lays the start screen on). Sunfair's own are the islands (`state.island()`, `mergeIsland`), the start screen and the choice of a beginning. It has no levels, so it takes neither the engine's `app/levels.js` nor its journey. Sunfair's own `app/around.js` is something else: the park's sounds round the camera.

**The languages and the screens every game shares** are the engine's: `i18n/`, `ui/base/`, `ui/prompts/` and `ui/settings/`, with a file of a few lines where the old path is used. Sunfair's own there are its words (`ui/base/own-messages.js`, `draw-messages.js`), its look (`base.css`, `brand.css`, `variables.css`), its emblem (`brand.js`), the arrow of `redo` and the balloon (`icons.js`) and the drawing over a notice (`notice.js`). Of the settings it keeps the look (`settings.css`, `corner.css`), its words (`ui/settings/own-messages.js`) and, in `ui/settings/index.js`, what only this park has: the switch for the balloons, its picture qualities and breaks counted in park days. The warning about a newer save comes through `callbacks.newerSave()`.

**The parts of the start screen** are the engine's (SF9, `ui/home/parts.js`): the language, the sound button with its question, the settings button, the name and Play, with their words. Sunfair lays them on its own screen, with the island, the three islands and the free one. Of the style sheets (`variables.css`, `base.css`, `settings.css`, `corner.css`, the top row of `home.css`) what the games share is the engine's: Sunfair's files import it and hold what differs. It takes neither the engine's canvas (`ui/home/stage.js`) nor its screens: there is one screen and no canvas of Pip to carry along.

**The checks** are the engine's (`tools/check/`, SF2): the licences (`tools/check-licenses.mjs`), the floor of Safari/iOS 15 (`tools/compat-lint.mjs`), the type check (`tools/typecheck.mjs`) and the lint rules (`tools/lint-rules/pip-rules.mjs`). Each file here hands over what the check needs. The quick check before a commit is the engine's too (`tools/check/quick.mjs`): `tools/quick.mjs` hands it the branch that work starts from and the list of long test files, and `tests/helpers/part.mjs` is a file of one line. Sunfair's own are the rule `no-device-math` and, in `.oxlintrc.json`, the file that may touch IndexedDB. The workflow is Sunfair's own. It also runs the engine's screen check (`tools/screens.mjs`, `npm run screens`): the start screen, the settings and the park, in Chromium and WebKit.

**The test kit and what the build makes** are the engine's too (SF6). The stand-ins for sound, browser and page, and the rules that the unit tests and the browser tests of every game share, come from `pips-engine/testing/`; a test of Sunfair's hands over its table, names and exceptions, and keeps what only this park has. So does the measure of a word that does not fit (`testing/browser/words.mjs`): which rows are looked at, and the room a word keeps from its button's edge, are in `tests/e2e/words.e2e.mjs`. The script for a browser that cannot run the game, the manifest and the service worker come from `pips-engine/page/` (called in `vite.config.js`), the icons, the launch images and the pictures of the game from `pips-engine/brand/` (`tools/brand/` keeps the drawings and which pictures), and the sound meter from `pips-engine/sound/levels.mjs` (`tools/sound-levels.mjs` keeps the targets and the park round you). `tools/sounds.html` stays Sunfair's own page: it plays a day and a park with sliders.

**Pip** comes from the engine too, for the bake only: `art/models/pip/figure.js` takes his skin, bones, joints and head (`fox/figure.js`, at its finest, without the engine's ink line), and `art/models/pip/poses.js` sets its sheets with `fox/sheet.js`. His postures in the park, his flag and the eight pieces for the ride are Sunfair's own (`art/models/pip.js`). Nothing of the fox is downloaded: only the baked pictures and shapes are. The engine paints his brows, blush, mouth and shut eyes in a material, and the bake reads only shapes and colours: `art/models/pip/face.js` paints them into the shape, with the engine's same sums without a shader (`fox/face-flat.js`), finely for his pictures and more coarsely for the shapes that the ride draws. Pip in the park, as a ride sees him, is the engine's lighter shape (preset `balanced`). In the car his blinking lids are shapes of Sunfair's own.

## 10. Traps already found

- **Everybody needs a yard.** Without one, visitors stood inside things in 18 of 100 looks; with one never in the full park.
- **Alpha and colour.** A browser may change colours of see-through pixels while loading a picture. The new format has no alpha. `colorSpaceConversion: 'none'` and `premultiplyAlpha: 'none'` all the same. M0 reads a picture back and compares it.
- **iOS counts memory for the whole page** and closes it without a word. Measure everything that is made, the pictures that are drawn into as well, and free it.
- **Many instances were slow** in iOS 14 and repaired in iOS 15 ([WebKit 218949](https://bugs.webkit.org/show_bug.cgi?id=218949)). `gl_VertexID` works in WebGL2.
- **`OffscreenCanvas` and `import` in a worker** are not in Safari 15 in every form. The worker is one plain file, made by the build, without modules at run time.
- **A module worker and Vite:** `worker.format: 'iife'`. The service worker has to keep it for offline use.
- **A photo with an old park** plays the day of that park. A photo also keeps a short mark of where everybody was (`app/moment.js`). When its day comes out with another mark, under other rules, the picture is shown beside it with the kind words that the day looked a little different then. While a child is there, the park of today stays as it is and nothing is saved.
- **Pan and zoom on iOS:** `touch-action: none` on the canvas, no long-press menu, and a swipe from the edge of an iPhone is the browser's "back".
- **The page never zooms under a child's fingers.** `touch-action: pan-x pan-y` on everything on the page but the grown-ups corner (`ui/base/zoom.css`), and the engine's `guardZoom` stops the pinch events of Safari: without this, two fingers on two buttons zoom everything, and no pinch on the park brings it back. A page that is zoomed all the same (in the corner, or before a reload) carries `data-zoomed`: then it may be pinched back and moved about, over the park too.
- **Shared origin.** Never `localStorage.clear()`, never delete a database that is not ours.
- **Manifest.** `id: '/pips-sunfair/'`, `start_url` and `scope` relative.
- **Updates** only while the app is hidden with no dialog open, or when someone taps Update in the bar that floats in the room for the island on the start screen (`pips-engine/ui/update`).
- **Safari storage.** A site that is not on the home screen can lose its data after seven days of Safari use without a visit. Keep the backup, and explain installing in the grown-ups corner.
- **Buttons in Safari before 26** do not stretch what is in them. **iOS 15 has no lookbehind.** Speech must start inside the tap. The audio context can hang. All of that is repaired in Burrow: take it as it is.
- **Crash reports** stay out of a build without `VITE_SENTRY_DSN`, and that address is not set before there is a privacy page.
