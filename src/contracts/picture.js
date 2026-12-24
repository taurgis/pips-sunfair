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
 *   `frames`: the names of its pictures, each with its three cuts.
 *   `floor`: a flat part that others walk or stand on, drawn before everybody.
 *   `casts`: the shadow of a large thing, for 13 places of the sun.
 *   `seats`: for each frame and each seat, where somebody sits: x, y (tiles from the middle), height, turn 0 to 1, and the
 *   way they sit. `outline`: points at the height of a visitor, for the test that nobody walks into it.
 *   `hang`: where a theme can hang or put something, on the part that stands still. See `Hang`.
 *   `head`: for a body, for each frame, where a hat goes: x, y, height, turn.
 *   `source`: a number made from the shapes and colours, so that a test finds a picture that is out of date.
 * @typedef {{
 *   name: string, set: string, source: string, frames: Record<string, [Cut, Cut, Cut]>, floor?: [Cut, Cut, Cut], casts?: Cut[],
 *   seats?: Record<string, [number, number, number, number, SitName][]>, lamps?: [number, number, number, number][],
 *   outline: [number, number][], tall: number, triangles?: number, hang?: Hang, head?: Record<string, [number, number, number, number]>,
 * }} BakedModel
 */
/**
 * art/baked/<set>/<name>.shape.bin: the model for riding along. 'PSH1', four bytes with the length of the head (little
 * endian), the head as JSON (`ShapeHead`), then the bytes to which its offsets count. A point is 12 bytes: x, height, y
 * (int16, 2000 for a tile), part (uint8), number of a colour (uint8, as in the pictures), the normal (3 int8, 127 is 1),
 * lamp (uint8, 0 or 1). Indices are uint16. `lods` are three sizes, the finest first: where the points begin, how many,
 * where the indices begin, how many. A shape stands as its model does, and looks at +z.
 *   Which shapes there are: a thing, ride or giant has one, called `e` or as its first frame. Visitors: `<hat>.stand`
 *   (parts 1 and 2 are the feet) and `<hat>.sit`. car: `open` (the child's own) and `0` to `2`. pip: `idle` and `friend`
 *   (parts 1 head, 2 and 3 ears, 4 and 5 arms, 6 mouth, 7 lids). carried: as its frames. Flat drawings have none.
 * @typedef {{
 *   name: string,
 *   shapes: Record<string, { centre: [number, number, number], radius: number, lods: [number, number, number, number][] }>,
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
 * on the pages of `shades` (one channel, 255 is shadow), all other cuts on those of `pages` (three channels). Pictures touch
 * each other, so read them pixel by pixel (`texelFetch`). public/sheets/index.json lists the sets, their models and their bytes.
 * @typedef {{ set: string, pages: SheetPage[], shades: SheetPage[], models: Record<string, BakedModel> }} SetSheet
 */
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
/** Bits of `how`: in the shade, picked out, without light, throws no shadow, half away (every other pixel). */
/** @typedef {{ shaded: 1, picked: 2, plain: 4, noShadow: 8, sheer: 16 }} How */

/**
 * WebGL2 without a library (render/gl/). It knows pictures and places, nothing of parks.
 * What stands still is given once for each block of 16 by 16 tiles, and is drawn only when that block is in view. What moves is given
 * anew each frame through `put`. An item of `still` is the same seven numbers as `put`, paint included. `paint`: a row of the
 * palette, 0 to 255. `map`: the land, and for each tile the row that its grass, ground and paths take their colours from. `load` brings the sheets of a
 * set to the graphics chip and `drop` takes them away. `turn`: turns the triangles that `lines` keeps under a name about an axis,
 * without sending them again. `sparks`: x, height, y, size, red, green, blue and how much, for a firework or what falls.
 * @typedef {{
 *   readonly gl: WebGL2RenderingContext,
 *   load(set: string): Promise<void>, drop(set: string): void, has(set: string): boolean,
 *   id(model: string, frame?: string): number,
 *   still(block: number, items: Float32Array, count: number): void,
 *   put(id: number, x: number, height: number, y: number, front: number, how: number, paint: number): void,
 *   lines(name: string, triangles: Float32Array|null): void, map(ground: Uint8Array, paint?: Uint8Array): void,
 *   frame(camera: Camera, light: Light, seconds: number, extra?: { brush?: number[], rain?: number, sparks?: Float32Array }): void,
 *   toScreen(x: number, y: number, height?: number): [number, number], toTile(sx: number, sy: number): [number, number],
 *   turn?(name: string, middle: [number, number, number], axis: [number, number, number], angle: number): void,
 *   resize(width: number, height: number, ratio: number): void, setQuality(q: Quality): void,
 *   readonly stats: { calls: number, sprites: number, blocks: number, bytes: number, pixels: number },
 *   lose(): void, dispose(): void,
 * }} Painter
 */
/** @typedef {'high'|'middle'|'low'} Quality */

/* ---------------------------------------------------------------- what is in the park */

/**
 * Where a ride stands and what it is, for one picture. x, y: its middle in the park. `how` and `paint` as for `Painter.put`.
 * `round`: how many rounds it has finished before this one, today; between rounds, how many it has finished.
 * `calm`: the calm version. `id`: the painter's.
 * @typedef {{ x: number, y: number, how: number, paint: number, round: number, calm: boolean, id: Painter['id'] }} RideStand
 */
/**
 * One part of a ride that moves by itself, at one moment: which model and picture, where it stands from the middle of
 * the ride (tiles, height above the ground) and how far it is turned, 0 to 1 round (0 looks to +y, a quarter to +x).
 * The park draws `frame`; the ride along in 3D turns the shape of the model by `turn`.
 * @typedef {{ model: string, frame: string, x: number, y: number, height: number, turn: number }} RidePart
 */
/**
 * How one kind of ride looks at a moment (render/rides/<kind>.js, made with render/rides/form.js). It follows from the
 * ticks alone, so the sun can go back. `k` is the time in the part of a round in which the ride moves: `time(round, t)`
 * gives it, 0 while its visitors get on and 1 while they get off; between rounds it is -1. `round` as in `RideStand`.
 * `frame`: which picture of the still model. `parts`: what moves by itself; the list and what is in it are used again,
 * so read them before the next call. `extras`: puts those parts. It is called between rounds too.
 * `carry`: where somebody in a seat is: x, y (tiles from the middle), height, turn, and 0. `rider`: the same for the
 * rider of a seat at any tick of their round, on the way from the door too and to the exit, with 1 for the last
 * number while they walk. Both use the list again. `loud`: how much it can be heard. The last argument of `frame`
 * and `parts`, `t`, is the tick of the day, for something that looks at the hour, such as a flower that opens at dusk.
 * @typedef {{
 *   kind: string, frame(k: number, round: number, calm: boolean, t: Tick): string, still: string, loud?(k: number, t: Tick): number,
 *   time?(round: import('../contracts.js').Round, t: Tick): number,
 *   parts?(k: number, round: number, calm: boolean, t: Tick): RidePart[],
 *   extras?(k: number, put: Painter['put'], ride: RideStand, t: Tick): void,
 *   carry?(seat: number, k: number, t: Tick, round?: number, calm?: boolean): number[],
 *   rider?(seat: number, round: import('../contracts.js').Round, t: Tick, nth?: number, calm?: boolean): number[],
 * }} RideShow
 */

/**
 * What a finger found. The nearest that is meant: a body first, then a stall or ride, then the ground.
 * `n`: the number of a visitor or friend, or the id of a ride, thing or giant.
 */
/** @typedef {{ kind: 'visitor'|'friend'|'ride'|'thing'|'giant'|'pip'|'cloud'|'ground', n?: number, x: number, y: number }} Hit */

/**
 * The park on the screen (render/park/). It draws the plan at a moment; it decides nothing.
 * `show(plan)` takes over from the plan before. `changed()`: something was put down or taken away. `ghost`: what a finger
 * holds and whether it fits. `follow`: this visitor stays in the middle, null lets go.
 * @typedef {{
 *   setPark(park: import('../contracts.js').Park): Promise<void>, changed(ids?: number[]): void, show(plan: DayPlan): void,
 *   draw(t: number, camera: Camera, seconds: number, calm: boolean): void,
 *   ghost(what: null | { kind: string, x: number, y: number, fits: boolean } | { line: [number, number][] }): void,
 *   hit(sx: number, sy: number): Hit, spotOf(n: number, t: number): [number, number]|null, follow(n: number|null): void,
 *   blow(area: string): void, picture(width: number, height: number): Promise<Blob>, stir(seconds: number): void, dispose(): void,
 * }} ParkView
 */

/**
 * Riding along in 3D (render/along/): the same shapes, colours, light and pixel size as the park, seen from the first car,
 * or later from another seat, where the eyes follow `carry` of its `RideShow` instead of a track.
 * It is loaded only when somebody gets on. `enter` goes down from the park to the car; in calm motion it only fades.
 * `look`: how far the child turned their head. `leave` works at any moment.
 * @typedef {{
 *   ready(ride: number): Promise<boolean>, enter(ride: number, t: number, camera: Camera, calm: boolean): Promise<void>,
 *   draw(t: number, light: Light): void, look(across: number, up: number): void, leave(): Promise<Camera>, dispose(): void,
 *   readonly stats: { calls: number, triangles: number, bytes: number },
 * }} Along
 */

export {};
