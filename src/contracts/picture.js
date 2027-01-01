/**
 * @file Types of the pictures: what the bake makes, and what draws it (docs/architecture.md sections 4 and 5).
 */

/** @typedef {import('../contracts.js').Tick} Tick */
/** @typedef {import('../contracts.js').DayPlan} DayPlan */

/* ---------------------------------------------------------------- baked models */

/**
 * One picture of a model, at one of three sizes: 64, 32 or 16 pixels for a tile. `x`, `y`, `w`, `h` in the strip
 * of its model; `ax`, `ay`: the pixel that stands on the ground in the middle. `page`: only in a sheet (`SetSheet`).
 * @typedef {{ x: number, y: number, w: number, h: number, ax: number, ay: number, page?: number }} Cut
 */
/**
 * art/baked/<set>/<name>.json, beside `<name>.png` and, when it is seen from a ride, `<name>.shape.bin`.
 * The picture has three channels and no alpha. Red: the number of a colour in the palette, 0 is nothing. Green: how
 * it takes light (0 a lamp and nothing else, 1 an ink line, others a direction it faces). Blue: how far to the front, 128 is the middle.
 *   `frames`: the names of its pictures, each with its three cuts. `e` stands still. `e1`, `e2` are other versions of the same
 *   thing: the picture takes one by its tile, so that neighbours differ. `0` to n-1 are a round that plays while it stands
 *   (calm: `e`). A fence or hedge: `e` runs along x, `n` along y, `ne`, `se`, `sw`, `nw` turn a corner between
 *   those two sides (north is -y, east +x), and `x` is where three or four meet.
 *   `floor`: a flat part that others walk or stand on, drawn before everybody.
 *   `casts`: the shadow of a large thing, for 13 places of the sun.
 *   `seats`: for each frame and each seat, where somebody sits: x, y (tiles from the middle), height, turn 0 to 1, and the
 *   way they sit. `outline`: points at the height of a visitor, for the test that nobody walks into it.
 *   `hang`: where a theme can hang or put something, on the part that stands still. See `Hang`.
 *   `head`: for a body, for each frame, where a hat goes: x, y, height, turn.
 *   `live`: it moves on a ride, so it has shapes and no pictures (`frames` is empty, no png). See `Painter.live`.
 *   `lantern`: its lamps are lit from inside, a little warmer in the middle.
 *   `turned`: the frames that have a shape of their name, so that another side of them can be made on the device.
 *   `source`: a number made from the shapes and colours, so that a test finds a picture that is out of date.
 * @typedef {{
 *   name: string, set: string, source: string, frames: Record<string, [Cut, Cut, Cut]>, floor?: [Cut, Cut, Cut], casts?: Cut[],
 *   seats?: Record<string, [number, number, number, number, SitName][]>, lamps?: [number, number, number, number][],
 *   outline: [number, number][], tall: number, triangles?: number, hang?: Hang, head?: Record<string, [number, number, number, number]>,
 *   lantern?: true, live?: true, turned?: string[],
 * }} BakedModel
 */
/**
 * art/baked/<set>/<name>.shape.bin: the model for riding along. 'PSH1', four bytes with the length of the head (little
 * endian), the head as JSON (`ShapeHead`), then the bytes to which its offsets count. A point is 12 bytes: x, height, y
 * (int16, 2000 for a tile), part (uint8), number of a colour (uint8, as in the pictures), the normal (3 int8, 127 is 1),
 * lamp (uint8, 0 or 1). Indices are uint16. `lods` are three sizes, the finest first: where the points begin, how many,
 * where the indices begin, how many. A shape stands as its model does, and looks at +z.
 *   Which shapes there are: a thing, ride or giant has one, called `e` or as its first frame. Visitors: `<hat>.stand`
 *   (parts 1 and 2 are the feet), `<hat>.sit`, `<hat>.straddle`, `<hat>.slide`, `<hat>.hold` and `<hat>.up`. car: `open` (the child's
 *   own) and `0` to `2`. pip: `idle` and `friend` (parts 1 head, 2 and 3 ears, 4 and 5 arms, 6 mouth, 7 lids). carried:
 *   as its frames. Flat drawings have none.
 *   `head` of a body's shape: where a hat goes, as in `BakedModel`.
 *
 * As it is sent (`SetSheet.packed`) it begins with 'PSH2' and holds the same numbers in another order, which packs far
 * shorter; two sizes with the same points, or the same indices, share them. For `n` points: x of all, each as what it
 * differs from the one before, zigzag, first the low bytes of all and then the high ones; the same for height and y;
 * then the six other bytes of a point, each for all points. For `u` indices: how far each lies under one more than the
 * highest before it, low bytes, then high ones. src/shared/shapes-packed.js puts such a file back into 'PSH1' where it lies.
 * @typedef {{
 *   name: string,
 *   shapes: Record<string, {
 *     centre: [number, number, number], radius: number, lods: [number, number, number, number][], head?: [number, number, number, number],
 *   }>,
 * }} ShapeHead
 */
/**
 * Named points for decoration, baked like the seats: x, y (tiles from the middle), height, and last the turn, 0 to 1, of the
 * side that it faces. `rim`: rows of points along an edge (roof, awning, fence); a string hangs from each to the next.
 * The ring of a wheel is a rim too when it looks the same after any turn: a ring of lights then stands still while it turns.
 * `top`: the highest points; here the last number is the width that is free there. `post`: on poles. `front`: on something
 * upright that is seen from the front, such as the hub of a wheel or the middle of a gate. `foot`: on the ground, inside
 * the closed outline or fence of the thing itself, never in the yard, on the way to the door or on a path.
 * @typedef {{ rim?: Point[][], top?: Point[], post?: Point[], front?: Point[], foot?: Point[] }} Hang
 */
/** @typedef {[number, number, number, number]} Point */
/**
 * What tools/pack makes of a set, public/sheets/<set>.json: every cut says where it lies now, and on which page. `casts` lie
 * on the pages of `shades`, all other cuts on those of `pages` (three channels). A shadow is one bit a pixel, 1 is shadow:
 * pixel x of a row is bit `x & 7` of byte `x >> 3` (red, green and blue are the same), so the file of a page of
 * `shades` is `w / 8` wide while `w` and the cuts count pixels. Pictures touch each other, so read them pixel by pixel
 * (`texelFetch`). public/sheets/index.json lists the sets, their models and their bytes.
 *   `packed`: every shape of the set, as it is sent, in one file, one after the other; `at` says for each model where its
 * own begins and how long it is, both whole fours of bytes. A `live` model is in `models` and the shapes only.
 *   `shapes`: the same as the painter reads it: `webSource` puts `packed` there. The server also sends it, with the files
 * in 'PSH1', for the sets that a version from before 'PSH2' may still ask for (`OLD_FORM` in tools/pack/later.mjs).
 * @typedef {{
 *   set: string, pages: SheetPage[], shades: SheetPage[], models: Record<string, BakedModel>,
 *   shapes?: ShapeFiles, packed?: ShapeFiles,
 * }} SetSheet
 */
/** @typedef {{ file: string, at: Record<string, [number, number]> }} ShapeFiles */
/** @typedef {{ file: string, w: number, h: number }} SheetPage */
/**
 * What may change colour uses a number of the palette with a role, the same in every model (shared/palette.js). Another row
 * of the palette then gives other colours: paint, or a theme. A role is a short run of numbers: the colour, lighter, darker, and
 * its ink line. `leaf`: crowns, bushes, stems. `bloom`: blossom and petals, those of the sunflower wheel too. Skin, wood,
 * metal and food keep numbers of their own.
 * @typedef {'roof1'|'roof2'|'trim'|'post'|'base'|'car1'|'car2'|'cloth'|'leaf'|'bloom'} ColourRole
 */
/** `none`: this ride shows its visitors itself, inside. */
/** @typedef {'sit'|'straddle'|'stand'|'slide'|'none'} SitName */

/* ------------------------------------------------------------------- the painter */

/** The middle of the picture in tiles, and the zoom: CSS pixels for one pixel of the largest size. */
/** @typedef {{ x: number, y: number, zoom: number }} Camera */
/** From render/sky/, for one moment of the day. `dir`: to the sun. `night` 0 to 1: how much the lamps count. */
/** @typedef {{ sky: number[], sun: number[], dir: number[], night: number, along: number, wet: number }} Light */
/**
 * Bits of `how`: in the shade, picked out, without light, throws no shadow, half away (every other pixel), and moving a little
 * in the wind, the more the higher above the ground (for a thing with `sways`).
 */
/** @typedef {{ shaded: 1, picked: 2, plain: 4, noShadow: 8, sheer: 16, sways: 128, unlit: 256 }} How */

/**
 * A byte of `map` for one tile: bits 0 to 2 the kind of ground (its number in `GROUNDS`), 8 a path or a yard, 16 a puddle
 * grows here when it is wet, 32 with 8 a yard, which is paved unlike a path, 32 without 8 water that a child drew, 64 and 128
 * together how worn a path is, 0 to 3. `paint` of `map`: the row of colours of each tile, without it row 0.
 */
/** @typedef {number} GroundByte */

/**
 * WebGL2 without a library (render/gl/). It knows pictures and places, nothing of parks.
 * What stands still is given once for each block of 16 by 16 tiles, and is drawn only when that block is in view. What moves is given
 * anew each frame through `put`: after each `frame` what was put is forgotten. An item of `still` is the same seven numbers as
 * `put`, paint included; its `front` is in tiles. Floors, baked shadows and the glow of `lamps` come by themselves with a
 * picture of a model that has them. `lines`: for each corner of each triangle 12 numbers: x, height, y, an offset (3) that is
 * drawn larger far out, red, green, blue, and the direction it faces (3); a name that begins with `ghost` is drawn half away.
 * `glows`: soft light on the ground besides that of the models, 5 numbers each: x, height, y, radius in tiles, how strong (1).
 * `colours`: other colours for a row, for a theme: a whole list as `paletteRow` gives it, and colours of the land by name
 * (render/gl/land-colours.js). `snow`: snow lies on what stands in that row: 1 along the top of its outline, 2 on whatever
 * looks up, without it none. `feast`: what a park dressed as a whole changes in the fireworks (sky/fireworks.js). `facts`: what the bake knows of a
 * model in a loaded set (`hang`, `head`, `tall`), else null.
 * `id`: with `face`, the picture of a ride or stall as it looks that way (docs/view.md; 0 is south, the one that is baked),
 * or of a friend turned that many quarters with it; the painter makes it on the device. Positions are the caller's to turn
 * (shared/catalog/facing.js). `look`: turns the view, in quarters, with a part while it turns; `side` the nearest whole one.
 * `seen`: where a place of the park lies as it is seen now; `back`: the other way.
 * `headOf`: where a hat goes on a shape of a loaded set, else null. Rows 0 to 5 are the paints of shared/palette.js. `paint`: a row of the
 * palette, 0 to 255. `lose`: takes the graphics context away and gives it back, to try that. `map`: the land, and for each
 * tile the row that its grass, ground and paths take their colours from. `load` brings the sheets of a set to the graphics
 * chip and `drop` takes them away. `turn`: turns the triangles that `lines` keeps under a name about an axis, without sending
 * them again. `veil`: how much, 0 to 1, the triangles under a name that begins with `veil` colour the ground: they lie on it
 * without a shadow, under everybody, and it shines through. `live`: what moves on one ride, riders too, drawn from the shapes of its
 * parts into the same pixels as the pictures.
 * Given anew each frame, as `put`; `paint` is for the parts that do not have their own. `home`: where what runs about
 * belongs, the station of a train out on its track: a theme takes its colours from there, so that they stay as they are.
 * `sparks`: x, height, y, size, red, green, blue and how much, for a firework or what falls. `fall`: something small
 * comes down over the whole picture, such as snow: red, green, blue (0 to 1) and how much; after that, and without it
 * snow, its shape (0 flakes, 1 petals, 2 leaves), a second red, green and blue, and what rises in the evening (0 nothing,
 * 1 sky lanterns, 2 little ghosts). Not given in calm motion. `pool`: the colour that lamp light gives what it falls on.
 * `mirrors`: the lamps beside water that a child drew, x, y and how strong (1), at most 16: each shows in the water as a
 * broken warm streak. `calm`: the rings of rain on that water stand still.
 * `taps`: the rings of taps on water, for each x, y, age in seconds and how strong, 4 numbers, zeroes after the last.
 * @typedef {{
 *   readonly gl: WebGL2RenderingContext,
 *   load(set: string): Promise<void>, drop(set: string): void, has(set: string): boolean,
 *   id(model: string, frame?: string, face?: import('../contracts.js').Face): number,
 *   still(block: number, items: Float32Array, count: number): void,
 *   put(id: number, x: number, height: number, y: number, front: number, how: number, paint: number): void,
 *   lines(name: string, triangles: Float32Array|null): void, map(ground: Uint8Array, paint?: Uint8Array): void,
 *   frame(camera: Camera, light: Light, seconds: number,
 *     extra?: { brush?: number[], rain?: number, sparks?: Float32Array, glows?: Float32Array, fall?: number[], pool?: number[],
 *       mirrors?: Float32Array, taps?: Float32Array, calm?: boolean }): void,
 *   toScreen(x: number, y: number, height?: number): [number, number], toTile(sx: number, sy: number): [number, number],
 *   live?(x: number, y: number, how: number, paint: number, parts: RidePart[], count: number, home?: { x: number, y: number }): void,
 *   colours?(row: number, colours: { palette?: string[], land?: Record<string, string>, snow?: 0|1|2 }): void,
 *   facts?(model: string): BakedModel|null, headOf?(model: string, shape: string): [number, number, number, number]|null,
 *   feast?: { colours?: number[][], shape?: 'star'|'blossom'|'pumpkin', shapeColours?: number[][], middle?: number[] },
 *   turn?(name: string, middle: [number, number, number], axis: [number, number, number], angle: number): void,
 *   veil?(name: string, much: number): void,
 *   resize(width: number, height: number, ratio: number): void, setQuality(q: Quality): void,
 *   readonly stats: { calls: number, sprites: number, blocks: number, bytes: number, pixels: number },
 *   look?(quarters: number): void, readonly side?: number,
 *   seen?(x: number, y: number): [number, number], back?(x: number, y: number): [number, number],
 *   lose(): void, dispose(): void,
 * }} Painter
 */
/** @typedef {'high'|'middle'|'low'} Quality */

/* ---------------------------------------------------------------- what is in the park */

/**
 * Where a ride stands and what it is, for one picture. x, y: its middle in the park. `how` and `paint` as for `Painter.put`.
 * `round`: how many rounds it has finished before this one, today; between rounds, how many it has finished.
 * `calm`: the calm version. `id`: the painter's. `riders`: how many ride in this round, when the park can tell; a ride
 * that puts something under each of them needs it.
 * @typedef {{ x: number, y: number, how: number, paint: number, round: number, calm: boolean, id: Painter['id'], riders?: number }} RideStand
 */
/**
 * One part of a ride that moves by itself, at one moment: which model and picture, where it stands from the middle of
 * the ride (tiles, height above the ground) and how far it is turned, 0 to 1 round (0 looks to +y, a quarter to +x).
 * A part with `live` is drawn from its shape, in the park through `Painter.live` and in the ride along; `frame` is then the name of
 * the shape. The others are pictures: the park draws `frame`. `pitch` and `roll` are also 0 to 1 round, and are done before `turn`,
 * about the point on which the model stands: first `roll` about the way it looks (seen from its front, against the clock: a wheel, a
 * boat that swings), then `pitch` (its nose goes down: a car on a slope). `paint`: a row of its own instead of
 * that of the ride. **A rider always brings it,** the row that the same visitor has on foot (`paintOf` in render/crowd/looks.js): who gets
 * on keeps the colours of cap and scarf. So does what a rider wears for a theme, a part of its own at the `head` of the shape. `on`: the place in
 * the list of the part that it sits on, so that both move by the same whole pixels. `joins`: the place in the list of the part that
 * it is one piece with, such as the pieces of a petal or a trunk: no ink line where the two meet. Name the first piece in all others.
 * `hang`: where a theme may hang things on this part, `[x, ahead, height]` in its own numbers: rows for strings, and tops.
 * `far`: the model that stands in for this one far out (the smallest drawn size) and for its shadow, with a shape of the
 * same name; '' for a part that is not seen there and casts no shadow of its own.
 * `away`: the part is away from its ride for much of the time, as a coaster's train: such parts are given together,
 * about the point that `RideShow.middle` says.
 * @typedef {{ model: string, frame: string, x: number, y: number, height: number, turn: number,
 *   pitch?: number, roll?: number, live?: boolean, paint?: number, on?: number, joins?: number, far?: string, away?: boolean,
 *   hang?: Readonly<{ rim?: readonly (readonly (readonly number[])[])[], top?: readonly (readonly number[])[] }> }} RidePart
 */
/**
 * How one kind of ride looks at a moment (render/rides/<kind>.js, made with render/rides/form.js). It follows from the
 * ticks alone, so the sun can go back. `k` is the time in the part of a round in which the ride moves: `time(round, t)`
 * gives it, 0 while its visitors get on and 1 while they get off; between rounds it is -1. `round` as in `RideStand`.
 * `frame`: which picture of the still model. `parts`: what moves by itself; the list and what is in it are used again,
 * so read them before the next call. `extras`: puts those parts. It is called between rounds too.
 * `carry`: where somebody in a seat is: x, y (tiles from the middle), height, turn, and 0. `rider`: the same for the
 * rider of a seat at any tick of their round, on the way from the door too and to the exit, with 1 for the last
 * number while they walk. A seat that leans adds its pitch and its roll as a sixth and seventh number. Both use the list again.
 * `on`: the place in the list of `parts` of the part that the rider of a seat sits on, for `RidePart.on` while they sit.
 * `loud`: how much it can be heard. The last argument of `frame`
 * and `parts`, `t`, is the tick of the day, for something that looks at the hour, such as a flower that opens at dusk.
 * `of`: for a kind of which every ride has its own show, as each coaster has its own track. `middle`: the point,
 * from the middle of the ride, about which the parts that are `away` are given, put into `into` and given back. A
 * rider may give an eighth number, 1 to hold their arms up. `leaves`, the last argument of `rider`: the tick at which
 * the day lets this visitor get off, for a way out that ends just then.
 * `lap`: for a ride whose train does a round of honour when it was just laid, the seconds of that round. `lapK`: where
 * in a round a lap is at its share `u`; without it the lap is one whole round.
 * `ridden`: the same ride as it goes while somebody rides along, where that is not the same.
 * `under`: how far under a bridge a place of the park is, 0 to 1, for a ride that goes under bridges.
 * `riders`, after it in `parts`: as in `RideStand`. `sits`: how its riders sit, when not upright: `slide`, lying back
 * with the legs ahead. `tune`: for a show with a tune of its own, how many seconds into it `t` is; below 0 outside it.
 * @typedef {{
 *   kind: string, frame(k: number, round: number, calm: boolean, t: Tick): string, still: string, loud?(k: number, t: Tick): number,
 *   time?(round: import('../contracts.js').Round, t: Tick): number,
 *   tune?(round: import('../contracts.js').Round, t: Tick): number,
 *   parts?(k: number, round: number, calm: boolean, t: Tick, riders?: number): RidePart[],
 *   lapK?(u: number): number, extras?(k: number, put: Painter['put'], ride: RideStand, t: Tick): void,
 *   carry?(seat: number, k: number, t: Tick, round?: number, calm?: boolean): number[],
 *   rider?(seat: number, round: import('../contracts.js').Round, t: Tick, nth?: number, calm?: boolean, leaves?: Tick): number[],
 *   of?(ride: import('../contracts.js').Ride): RideShow, middle?(k: number, into: number[]): number[],
 *   on?(seat: number): number, under?(x: number, y: number): number, lap?: number,
 *   sits?: SitName, ridden?: RideShow,
 * }} RideShow
 */

/**
 * What a finger found. The nearest that is meant: a body first, then a stall or ride, then the ground.
 * `n`: the number of a visitor or friend, or the id of a ride, thing, giant or train.
 */
/** @typedef {{ kind: 'visitor'|'friend'|'ride'|'thing'|'giant'|'train'|'pip'|'cloud'|'ground', n?: number, x: number, y: number }} Hit */

/**
 * What a kind of thing reaches, one byte a tile: 1 where animals walk, 2 where it reaches but nobody walks. `have`: by what is
 * there. `gives`: by the one in the hand or the one that is chosen, with an edge round it. `fresh`: only since the last change of
 * the park. `spots`: where somebody missed it; `held`: the one in the hand would reach that.
 * @typedef {{
 *   need: string, have: Uint8Array, gives: Uint8Array|null, fresh: Uint8Array|null, spots: { x: number, y: number, held: boolean }[],
 * }} Reach
 */

/**
 * The park on the screen (render/park/). It draws the plan at a moment; it decides nothing. `show(plan)` takes over from the
 * plan before. `changed()`: something was put down or taken away. `ghost`: what a finger holds and whether it fits; a `kind`
 * with `coaster` is one that is carried, station and rails, the rails red where it does not fit. `follow`: this visitor stays
 * in the middle, null lets go; `mark` is told after each picture where on the screen the top of the followed one's head is, or
 * null. `spotOf`: the third number is how high they are, in tiles. `picture`: what is on the screen as a PNG, while somebody is
 * followed the part around them; `midday` draws all of it in the light of noon, for a park that is left and shown again.
 * `of`: a portrait of this visitor, so large that one knows them, and with no bubble over anybody. `pose`: such a portrait as
 * it would be now, and how good it is: how much they look our way (1 to -1) and how many pixels of their head show,
 * and how many of those are dark as eyes are.
 * `busy`: the finger let go and what comes of the line is
 * being made, so the line glows and lives until it is there.
 * `lap`: this train or coaster was just laid and does a lap of honour that changes nothing in the day; the seconds it may take.
 * `pipGo`: Pip walks and hops into a car, along these pieces of a way (render/pip/boarding.js) and stays there until told null,
 * and the ride `ride` is drawn half there meanwhile, so that its roof does not hide him; `pipOnWay` while he has not sat down.
 * `pipGreet`: Pip waves to the child, without stopping, until told false.
 * `rideAlong`: somebody rides along on ride `id`, which this view then shows as `RideShow.ridden` says.
 * `reach`: what a stall, bin or bench reaches (`Reach`), as colour on the paths; null for nothing.
 * `lift`: how high a bridge lies over a place, 0 where none does.
 * `splash`: a finger tapped there; on the sea or drawn water with nothing standing there, rings spread. True when they do.
 * `missing`: pictures of the park did not come, or are of another version of the game; they are asked for again.
 * `pick`: this ride, stall or thing is chosen and is drawn lighter, null for none.
 * `nod`: these rides wiggle once. `there`: the picture of a ride blinks for a while at the lot with this corner.
 * @typedef {{
 *   setPark(park: import('../contracts.js').Park): Promise<void>, changed(ids?: number[]): void, show(plan: DayPlan): void,
 *   draw(t: number, camera: Camera, seconds: number, calm: boolean): void,
 *   ghost(what: null | { kind: string, x: number, y: number, fits: boolean, face?: 0|1|2|3, coaster?: import('../contracts.js').Track } |
 *     { line: [number, number][], busy?: boolean } |
 *     { train: import('../contracts.js').Train } |
 *     { line?: [number, number][], busy?: boolean, coaster: import('../contracts.js').Track | import('../contracts.js').Track[] }): void,
 *   hit(sx: number, sy: number): Hit, spotOf(n: number, t: number): [number, number, number?]|null, follow(n: number|null): void,
 *   missing?(): boolean, mark?(drawn: (top: [number, number]|null) => void): void,
 *   lap?(id: number): number, rideAlong?(id: number): void, lift?(x: number, y: number): number,
 *   pick?(id: number|null): void, nod?(ids: number[]): void, there?(spot: { kind: string, x: number, y: number, face?: 0|1|2|3 }|null): void,
 *   pipGo?(way: { legs: { from: number[], to: number[], secs: number, arc: number }[], ride?: number }|null): void,
 *   pipOnWay?(): boolean, pipGreet?(on: boolean): void, reach?(what: Reach|null): void,
 *   blow(area: string): void, stir(seconds: number): void, dispose(): void,
  splash?(sx: number, sy: number): boolean,
 *   picture(width: number, height: number, midday?: boolean, of?: number): Promise<Blob>,
 *   pose?(n: number, width: number, height: number): { facing: number, clear: number, eyes: number, file: () => Blob }|null,
 * }} ParkView
 */

/**
 * Riding along in 3D (render/along/): the same shapes, colours, light and pixel size as the park, seen from the first car
 * of a coaster, from a seat where the eyes follow `carry` of its `RideShow`, or from a train (`of.train`); `spot`: where they are.
 * `prepare` makes ready what does not hang on the ride, once, while somebody is followed; `ready` the rest, and `prepare` too
 * where it was not called. `at`: where the park's view looks. `boarding`: the way of Pip into the front car of a coaster, from
 * `behind` to `beside` it on the platform and on into his `seat`, and whether the train is `home` in the station; null for
 * another ride. `enter` goes down
 * from the park to the car, after `hold` seconds at the park's own view, in which the caller lets its picture fade off the
 * first one; in calm motion there is no flight, and `view(k)` shows one of seven still views from the track,
 * giving the share of the way behind it. `course`: the ticks between which the child's train is on its way, null when it
 * goes by itself (`go` sends it off then). `seconds`: how long the way takes. `look`: how far the child turned their head.
 * `leave` works at any moment. `seconds` of `draw`: the clock of the screen, when the caller keeps one.
 * @typedef {{
 *   prepare(of: { park: import('../contracts.js').Park, plan: DayPlan, t: number, at?: Camera }): Promise<boolean>,
 *   ready(ride: number, of?: { park: import('../contracts.js').Park, plan: DayPlan, t: number, at?: Camera, train?: boolean }):
 *     Promise<boolean>,
 *   boarding(ride: number, of: { park: import('../contracts.js').Park, plan: DayPlan, t: number }):
 *     { home: boolean, seat: Place3, beside: Place3, behind: Place3 }|null,
 *   enter(ride: number, t: number, camera: Camera, calm: boolean, hold?: number): Promise<void>,
 *   draw(t: number, light: Light, seconds?: number): void, look(across: number, up: number): void, view(k: number): number,
 *   go(): void, readonly course: { from: number, to: number }|null, readonly seconds: number,
 *   leave(): Promise<Camera>, dispose(): void,
 *   readonly spot?: { x: number, y: number }|null,
 *   readonly stats: { calls: number, triangles: number, bytes: number },
 * }} Along
 */
/** @typedef {{ x: number, h: number, y: number }} Place3 a place in the park, with its height, in tiles */

export {};
