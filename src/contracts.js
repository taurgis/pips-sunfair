/**
 * @file Shared types and conventions (docs/architecture.md section 2).
 * One package at a time owns this file (docs/plan.md, "Shared files"). A change is a small commit of its
 * own, pushed before any code depends on it. Everybody may add an optional field.
 *
 * The types are JSDoc only. Use them in a comment:
 * `@param {import("./contracts.js").DayPlan} plan`
 *
 * Here: places, the park, the day. Pictures and drawing: contracts/picture.js. Screens, sound and the
 * save: contracts/screens.js. Both are named again at the end.
 */

/* ------------------------------------------------------------------- places */

/**
 * The island is 64 by 64 tiles. x runs down to the right on the screen, y down to the left; [0, 0] is the
 * corner at the top. A tile is about 1.2 m, a visitor about three quarters of a tile high.
 */
/** @typedef {number} Tile  y * 64 + x */
/**
 * A quarter of a tile: `tile << 2 | q`, with 0 south-west, 1 south-east, 2 north-east, 3 north-west. A path
 * tile is a small roundabout (0 to 1 to 2 to 3 to 0) with one way out at each quarter, so nobody ever meets
 * head-on. One quarter holds one body during one tick.
 */
/** @typedef {number} Cell */
/** 0 to 1200: 8:00 to 20:00. 100 ticks an hour, about 1.7 ticks a second when the sun runs by itself. */
/** @typedef {number} Tick */

/** The six areas, in the order in which they open. */
/** @typedef {'meadow'|'garden'|'beach'|'forest'|'rocks'|'snow'} AreaName */
/** `home`: the island of the game. `free`: everything allowed, no cart, bench or clouds. */
/** @typedef {'home'|'free'} IslandName */
/** What the ground looks like. */
/** @typedef {'sea'|'meadow'|'garden'|'sand'|'forest'|'rock'|'snow'} Ground */

/**
 * The fixed land of an island (core/world/). It never changes, so it is never saved. All six areas are in
 * it from version 1: a park that was saved then still fits later.
 * `wonders` stand there from the start and stick out of the clouds; `giants` sleep until their area opens.
 * `wild` is what grows there by itself, and makes way when something is built.
 * @typedef {{
 *   name: IslandName, ground: Uint8Array, area: Uint8Array, road: Uint8Array, gates: Tile[],
 *   areas: { name: AreaName, middle: [number, number], hearts: number }[],
 *   wonders: Standing[], giants: { kind: RideKind, area: AreaName, x: number, y: number }[], wild: Map<Tile, Standing>,
 * }} World
 */
/** @typedef {{ kind: string, x: number, y: number }} Standing  x and y of its middle, in tiles */

/* --------------------------------------------------------------- what there is */

/** @typedef {string} RideKind   A file in shared/catalog/rides/ */
/** @typedef {string} ThingKind  A file in shared/catalog/things/ */
/** @typedef {'rabbit'|'hedgehog'|'penguin'|'mouse'|'mole'|'duck'} Animal  More come with later areas */
/** What somebody can miss. Each has one small picture and one posture. */
/** @typedef {'hungry'|'thirsty'|'toilet'|'paper'|'hot'|'wet'|'waiting'|'afraid'} Need */

/**
 * The facts of a ride that both the rules and the picture need. `w`, `h`: its lot in tiles, with a yard in
 * front where everybody waits, so nobody ever stands inside it. `cx`, `cy`: the middle of the ride in that
 * lot. `front`: how far it comes forward, which is where the yard starts. `seats` get on in one round;
 * `round`: ticks from getting on to getting off. `wild` 0 calm to 2 wild. `line`: the places in the yard in the
 * order in which they move up, from the lot's corner. `door` and `exit`: where somebody steps on and off.
 * Its shape at the height of a visitor (`outline`) is made by the bake and is in its `BakedModel`.
 * `once`: only one of these on an island, and a gift: it is in `known` from its own morning on, takes no place on the cart, and is
 * ready as long as it does not stand there (docs/onboarding.md section 3). A lot is at most 8 by 9 tiles.
 * `boats`: a quay, which stands with its back to water that the child drew; its boats find their own way (docs/water.md).
 * `sides`: 4 when there are pictures of it from all four sides; without it, it is put down looking south (shared/catalog/facing.js). `track`: drawn as a line.
 * @typedef {{
 *   kind: RideKind, area: AreaName, w: number, h: number, cx: number, cy: number, front: number,
 *   seats: number, round: Tick, wild: 0|1|2, line: [number, number][], door: [number, number], exit: [number, number],
 *   giant?: true, once?: true, tall?: number, sides?: 4, tales?: number,
 *   boats?: true, track?: true,
 * }} RideSpec
 */
/**
 * `serves`: the need that a stall takes away; a friend from the bench stands in it. `spots`: so many can
 * stand in front of it. `reach`: for a bin, tree or roof, how far it helps, in tiles. `free`: may be put down without end.
 * `sways`: it moves a little in the wind, only to look at.
 * `sides`: as for a ride; only a stall with a counter has a front.
 * @typedef {{
 *   kind: ThingKind, area?: AreaName, serves?: Need, friend?: true, spots?: number, reach?: number, helps?: Need[],
 *   free?: true, on?: 'path'|'beside'|'grass', sways?: true, sides?: 4,
 * }} ThingSpec
 */

/* --------------------------------------------------------------------- the park */

/**
 * Everything a child puts down has the ticks from and to which it is there today: `opens` (0 for what stood
 * there this morning) and `until`. Who decides something at tick t knows only what is there at t. That is
 * why nothing before a change ever moves (docs/architecture.md section 3).
 * `paint`: the row of colours that it wears (shared/palette.js). `theme`: how it is dressed up; without it as its area
 * is, or else the park, and 'plain' is never dressed up. The child's own `paint` stays saved under a theme, and comes back after it.
 * `since`: the number of the day on which it was put down. Nothing uses it yet, but it cannot be found out afterwards.
 * `was`: the number it had before it was moved, turned or changed today and went on as a new one. Until the next morning; no day knows of it.
 */
/** `kept`: fields of a saved ride or thing that this version does not know, to save again unchanged. */
/** @typedef {{ id: number, opens: Tick, until?: Tick, paint?: number, theme?: ThemeName, since?: number, was?: number, kept?: string[] }} Stay */
/**
 * The name of a theme, such as a feast. Packages TH1 and TH2 make them (docs/themes.md).
 * A theme is only something to look at: no visitor knows of it. A name that this version does not know is drawn plain and
 * saved unchanged.
 */
/** @typedef {string} ThemeName */
/**
 * `Face`: the way that a ride or thing looks (docs/turning.md), each a quarter turn on: 0 south, 1 east, 2 north, 3 west.
 * Without it, as in every park saved before: south. `x`, `y` stay the corner of the lot as it lies, which for a ride of 5 by 4
 * that looks east or west is 4 by 5. `grew`: the path tiles that grew for it by themselves; they go when it goes.
 */
/** @typedef {0|1|2|3} Face */
/** `gate`: the path tile where the way to its line begins. `out`: where somebody comes back on the path. */
/** `boats`: of a quay, the way that its boats sail now. It follows from the water, so it is not saved. */
/** `tale`: of a ride that tells stories, which one it tells (from 0, which is not saved). Only something to look at. */
/**
 * @typedef {Stay & {
 *   kind: RideKind, x: number, y: number, gate: Tile, out: Tile, face?: Face, grew?: Tile[], track?: TrackData, boats?: BoatWay, tale?: number,
 * }} Ride
 */
/** `way`: water tiles, in the order in which the boats come past them, first those beside the quay. `round`: ticks of one round. */
/** @typedef {{ way: Tile[], round: Tick }} BoatWay */
/**
 * When a tile was a path, or water, today. `until`: from when it is gone. `before`: earlier stretches of the same day.
 * @typedef {{ opens: Tick, until?: Tick, before?: [Tick, Tick][] }} Stretches
 */
/** A stall is two tiles: `tile` and, in front of it, `front`, where somebody stands. `shut`: it has no friend to serve in it. */
/** @typedef {Stay & { kind: ThingKind, tile: Tile, front?: Tile, gate?: Tile, face?: Face, grew?: Tile[], shut?: true }} Thing */

/**
 * A coaster as it is saved: whole numbers only, so that it is the same on every device. `points`: the
 * line in sixteenths of a tile, x, y and height one after the other, station first. `pieces`: what of real coasters stands
 * in it (docs/loops.md), each `kind at size count side` in whole numbers; without them the track is as it always was. What comes out of it for the
 * rules (`round`, and `low`: tiles where the track is too low to walk under) is saved. `sort`, `shed`: core/coaster/sorts.js.
 * @typedef {{ points: number[], round: Tick, low: Tile[], pieces?: string[], sort?: 'ferry', shed?: number }} TrackData
 */

/** The corner of a coaster's lot of 4 by 3, and the way its station drives, along x. */
/** @typedef {{ x: number, y: number, dir: 1|-1 }} Station */
/**
 * A coaster with everything that follows from its saved points (core/coaster/, `readTrack`). The samples go round
 * once from the start of the station, `step` tiles apart: `x`, `y`, the height `h`, the `speed` there, and `bank`,
 * the lean as its tangent. `time`: seconds from leaving to each sample. `hills`: the top of the lift first.
 * `room`: for each tile under or beside the rails, the lowest they come there.
 * A track with pieces (docs/loops.md) has more: `pieces`, from sample `from` to `to`, highest at `peak`; `frames`, how the rails
 * are turned at each sample, since there no slope tells it; and `base`, the plain track without them.
 * @typedef {{
 *   data: TrackData, station: Station, n: number, step: number, length: number,
 *   x: Float64Array, y: Float64Array, h: Float64Array, top: number,
 *   lift: { from: number, to: number }, brakes: { from: number, to: number },
 *   speed: Float64Array, stalls: boolean, time: Float64Array, seconds: number, bank: number[] | Float64Array,
 *   hills: { s: number, x: number, y: number, height: number, piece?: number, kind?: string }[], room: Map<Tile, number>,
 *   pieces?: { kind: import('./core/coaster/pieces.js').PieceKind, at: number, size: number, count: number, side: 1|-1,
 *     index: number, from: number, to: number, peak: number }[],
 *   frames?: { turn: Float64Array, pitch: Float64Array, roll: Float64Array }, base?: Track, sort?: 'ferry', shed?: number,
 * }} Track
 */
/**
 * What an island looks like to somebody who draws a track (core/coaster/ makes it from a `Park`). `solid`:
 * boxes by their middle and half sizes, with how high they reach. `walk`: a tile where nobody can put a post and
 * the rails stay above heads. `lot`: a station may come with its corner here; `fits`: also with these low tiles. `wet`: water
 * that was drawn: no hill of a tunnel comes on it. `pond`: such water with nothing built on or over it and no boats:
 * the rails may come down to it there and splash. `wild`: what grows and makes way when the rails come through it.
 * @typedef {{
 *   solid: { x: number, y: number, w: number, h: number, top: number }[],
 *   walk(tx: number, ty: number): boolean, open(tx: number, ty: number): boolean, lot(tx: number, ty: number): boolean,
 *   fits?(tx: number, ty: number, low: Tile[]): boolean, wet?(tx: number, ty: number): boolean, pond?(tx: number, ty: number): boolean,
 *   wild?: { x: number, y: number, tile: Tile, reach: number, top: number }[],
 * }} TrackSite
 */
/**
 * A small train and the rails that a child drew for it (core/train/, docs/rides/park-train.md): whole numbers only. `way`: the tiles of
 * the rails in the order in which it drives, each `tile << 3 | direction`, the direction of the step into that tile (on a loop into
 * the first from the last): 0 to +x and then by eighths of a turn towards +y.
 * `closed`: a loop; else it goes to and fro. `stops`, in that order: `at` is the place in `way` of the first of its six straight tiles, the
 * platform lies to the right (1) or left (-1) of the first four, and `gate` is the path tile from which somebody steps onto it.
 * @typedef {Stay & { way: number[], closed?: true, stops: { at: number, side: 1|-1, gate: Tile }[] }} Train
 */
/** The answer of `trackOf`: the whole numbers to save, the station, and the track that follows from them. */
/** @typedef {(TrackData & { ok: true, station: Station, track: Track }) | { ok: false, why: 'too-short'|'no-room' }} Tracked */

/**
 * @typedef {{
 *   island: IslandName, day: number, open: AreaName[], rides: Ride[], things: Thing[],
 *   paths: Map<Tile, Stretches>, water?: Map<Tile, Stretches>,
 *   hearts: number, counted: number, cart: number, known: RideKind[], kind: DayKind, wishes: Record<string, number>,
 *   crowd?: Crowd, theme?: ThemeName, themes?: Partial<Record<AreaName, ThemeName>>, trains?: Train[], kept?: string[],
 * }} ParkState
 * `counted`: the hearts that this day already gave, so that helping after the evening adds only what is new.
 * `paths`: `before` holds the earlier stretches of a tile that was path, taken away and laid again on the same day.
 * `water`: the water that the child drew, kept like the paths; absent while there is none. A path over water is a bridge.
 * `cart`: how many rides it still holds; the child chooses which when putting one down. `known`: rides that may come.
 * `kind`, `crowd`: the weather of this day and who comes, chosen the evening before. They are saved with the park, so a photo of a
 * rainy day comes back in the rain. `kept`: parts of a saved park that this version does not know, to save again unchanged.
 */

/**
 * What a finger can ask for. `at` is the tick the sun shows. `x`, `y` is the point that the finger means: the park finds the
 * nearest place where it fits, with `exact`, as fingers ask, that very place only, so that nothing jumps away from a finger.
 * `from`: the stall whose friend moves over to the new one, when nobody is on the bench.
 * `theme`: for one thing (`id`), one area, or without both for the whole park; null takes it off. The largest wins last: for an
 * area or the park it also takes away every choice of a theme under it, and one undo brings all of them back.
 * `train`: rails along this line. A line that begins and ends on the rails of a train changes that piece of them, and one from an end
 * makes them longer; any other line is a new train. `stop`: this stop of a train goes to the place on its rails nearest to the point.
 * `water`: water on these tiles; a line that comes round is filled. `dry`: grass again where there is water (docs/water.md).
 * `face`: it looks this way and no other; without it the park takes the way that suits the paths there. A `move` to where it
 * stands with another `face` turns it. `move` is not for a train; `remove`, `paint` and `theme` are, with its `id`.
 * `track` with `here`, as fingers ask: the coaster comes where the line is or not at all, so that none turns up across the island.
 * A no then has `coaster`, the round of the line on empty ground, with `spot` and `blocked`: the child carries that (here.js).
 * `hill`: one of `Track.hills` of the coaster `id` (0 is the top of the lift) goes `by` tiles higher or lower, as far as the rules
 * let it. A piece grows and shrinks so, and goes when it is pulled far down. `next`: another piece comes in its place, and `by`
 * is not looked at. The line on the ground stays; the answer has `coaster`, and 'no-room' says that the hill cannot move that way.
 */
/** @typedef {(
 *   { do: 'ride', kind: RideKind, x: number, y: number, face?: Face, exact?: true } |
 *   { do: 'thing', kind: ThingKind, x: number, y: number, face?: Face, from?: number, exact?: true } |
 *   { do: 'path', tiles: Tile[] } |
 *   { do: 'track', line: [number, number][], high?: number[], sort?: 'ferry', here?: true } |
 *   { do: 'hill', id: number, hill: number, by: number, next?: true } |
 *   { do: 'train', line: [number, number][] } |
 *   { do: 'stop', id: number, stop: number, x: number, y: number } |
 *   { do: 'move', id: number, x: number, y: number, face?: Face, exact?: true } |
 *   { do: 'remove', id: number } |
 *   { do: 'unpath', tiles: Tile[] } |
 *   { do: 'water', tiles: Tile[] } | { do: 'dry', tiles: Tile[] } |
 *   { do: 'paint', id: number, paint: number } |
 *   { do: 'tale', id: number } |
 *   { do: 'theme', theme: ThemeName|null, id?: number, area?: AreaName } |
 *   { do: 'open', area: AreaName }
 * )} Ask
 */
/** Why not, in words of Pip, never a buzzer. `no-water`: no water for a quay comes round. `boats`: no way left. `bridge`: no ramps. */
/** @typedef {'clouds'|'no-room'|'not-beside-path'|'no-friend'|'cart-empty'|'too-short'|'sea'|'last-road'|'no-water'|'boats'|'bridge'} Refusal */
/**
 * `made`: ids that are new. `ways`: path tiles that grew by themselves. `wet`: the tiles that `water` fills, or `dry` empties.
 * `lot`: the tiles that a ride or thing takes, and the way it looks. `train`: the railway as it will lie, for the ghost
 * under the finger, and `coaster` the same for the track of a coaster. `where`: what is in the way, x, y and, for rails that go
 * over it, their height. `spot` and `blocked`: for an `exact` ask that does not fit, the tiles that were meant, and those that
 * are in the way (x, y), if it is tiles that are. `instead`: for a train without room, a line that does give one (asked as
 * `{ do: 'train', line: instead }`). `missed`: a tap on a coaster's hill passed the tunnel by, for lack of free grass for its
 * hill. `stands`: the stall or thing itself where it comes, as if from the first tick, for what it reaches.
 */
/** @typedef {{ x: number, y: number, w: number, h: number, face?: Face }} Lot */
/** @typedef {{ ok: true, made: number[], ways: Tile[], lot?: Lot,
 *   wet?: Tile[], train?: Train, coaster?: Track, missed?: 'tunnel', stands?: Thing } |
 *   { ok: false, why: Refusal, where?: [number, number, number?], instead?: [number, number][],
 *     spot?: Lot, blocked?: [number, number][], coaster?: Track }} Answer
 */
/** @typedef {{ rough: { way: number[], closed: boolean } }} Rough the rails of a train before its stops, for a ghost that is there at once */

/**
 * The park as an object with rules (core/park/). Only `ask` changes it, and each change can be undone and redone.
 * `turnedTo(t)`: the child let the sun go at t. What was put down later today is carried along: it is there
 * from t on. Gives true when that changed anything, so that the day has to be worked out again.
 * `trying`: the answer of `can` in small steps, for what takes long, such as rails while the finger draws: `next()` until `done`.
 * A step may give a `Rough` on the way, the rails as far as they are known.
 * @typedef {{
 *   readonly state: ParkState, readonly world: World,
 *   ask(what: Ask, at: Tick): Answer, can(what: Ask): Answer, trying?(what: Ask): Iterator<any, Answer>,
 *   undo(): boolean, readonly canUndo: boolean, redo(): boolean, readonly canRedo: boolean,
 *   turnedTo(t: Tick): boolean, friends(): { all: number, free: number },
 *   quayFor(kind: string, x: number, y: number, lifted?: number): { x: number, y: number, face?: Face }|null,
 *   evening(score: Score): { hearts: number, opens: AreaName|null }, morning(kind: DayKind, crowd?: Crowd): void,
 *   dayInput(): DayInput,
 * }} Park
 */

/* ---------------------------------------------------------------------- the day */

/** The weather of a day. */
/** @typedef {'plain'|'warm'|'rain'} DayKind */
/** Who comes, apart from the weather, so that a school trip can meet a warm day. Without it: everybody. Later areas bring these. */
/** @typedef {'trip'|'bold'|'shy'|'bears'} Crowd */

/**
 * Everything the day depends on. Plain data: it goes to a worker. The same input gives the same day, on every device.
 * `paint`, `theme` and `since` are left out, because no visitor may know of them.
 */
/**
 * @typedef {{
 *   island: IslandName, day: number, kind: DayKind, crowd?: Crowd, open: AreaName[], rides: Ride[], things: Thing[],
 *   paths: [Tile, Tick, Tick][], guests: string[], deeds: { kind: string, x: number, y: number, at: Tick }[],
 *   water?: [Tile, Tick][],
 *   trains?: Train[],
 * }} DayInput
 * `water`: from when each tile has been water today; what grows there makes way.
 * `guests`: the regular guests who come today, each with its wish of today: `rabbit-0` (core/wishes/).
 * `deeds`: when a giant does its trick. Later also something that happens at a place and a tick, such as a parade.
 */

/**
 * What somebody does, one after the other without a gap. `look`: stands and watches a ride. `sit`: on a bench.
 * `platform`: at a stop of a train, from the path to the seat or back. `train`: sits in it. `sweep`: a friend with the
 * broom clears up paper; it is only what `Whereabouts.doing` says in the middle of a walk. Later ideas add their own.
 */
/** `bin` is Pip's alone, and `wave` his and that of a regular guest at the gate. */
/** @typedef {'walk'|'wait'|'queue'|'ride'|'stall'|'look'|'sit'|'play'|'bin'|'wave'|'platform'|'train'|'sweep'} LegKind */
/** The one reason for a walk. It is the picture above somebody's head, so it is always true. */
/** @typedef {'food'|'drink'|'toilet'|'bin'|'shade'|'dry'|'new'|'book'|'room'|'again'|'look'|'wish'|'train'|'home'} Why */

/**
 * One leg, unpacked. `at`: the ride, thing or train. `place`: which place in the line, seat, spot at the stall or on the
 * bench. In a queue somebody moves up: `steps` says when, and to which place. `cells`: one a tick while walking.
 * In a walk somebody may stand a moment: `steps` then says from when somebody looks at a ride (its id) or sweeps (-2),
 * and when they go on (-1). `where` tells this as `doing`: `look` or `sweep`.
 * @typedef {{
 *   kind: LegKind, from: Tick, to: Tick, why?: Why, at?: number, round?: number, place?: number,
 *   cells?: Uint16Array, steps?: [Tick, number][],
 * }} Leg
 */
/** `party`: who belongs together; alone it is the number of the visitor. `guest`: the name of a regular guest. */
/** `book`: the rides it has in mind, by id; a day that does not say leaves it out. */
/**
 * @typedef {{
 *   n: number, animal: Animal, look: number, party: number, guest?: string, umbrella?: boolean, legs: Leg[], missed: Need[], book?: number[],
 * }} Visitor
 */
/** A friend who runs a stall, or somebody who works in the park: the same legs, the same places. */
/** @typedef {{ n: number, animal: Animal, at?: number, legs: Leg[] }} Friend */
/** What visitors missed, and the balloons over it: contracts/balloons.js. */
/** @typedef {import('./contracts/balloons.js').Trouble} Trouble */
/** @typedef {import('./contracts/balloons.js').Balloon} Balloon */
/** @typedef {import('./contracts/balloons.js').Answers} Answers */
/** `missed`: visitors who missed something. `happy`: who rode and missed nothing. */
/** @typedef {{ visitors: number, rode: number, happy: number, hearts: number, wishes: string[] }} Score */
/**
 * A train on this day. It is there from `from` to `to`: a new one waits at its first stop until nobody who was already on the way
 * comes over its crossings, and one that is taken away drives on until everybody has got off. `visits`: at which stop it
 * stands and when, one after the other; between two it drives. Where it is at any tick follows from these (core/train/).
 * @typedef {{ from: Tick, to: Tick, visits: { stop: number, from: Tick, to: Tick }[] }} TrainDay
 */
/** A round of a ride: from getting on to getting off, and who sits where. */
/** @typedef {{ from: Tick, to: Tick, seats: Int16Array }} Round */

/**
 * The whole day, worked out ahead. In memory and between threads it is packed in typed arrays (core/day/pack.js);
 * these are the calls to read it. `where` writes into `out`, so that 420 visitors a frame make no garbage.
 * `passers`: the ducklings that cross a path (core/day/passers.js), who have places like everybody; `at` of their legs is the pond.
 * `stands`, `lies`: from and to when a thing or a path tile is really there. What goes stays until its yard or tile is empty, and
 * what comes on that spot waits for it. The picture follows these, not `opens` and `until`.
 * @typedef {{
 *   readonly input: DayInput, readonly count: number, visitor(n: number): Visitor, readonly friends: Friend[],
 *   where(n: number, t: number, out: Whereabouts): Whereabouts|null, friendAt(n: number, t: number, out: Whereabouts): Whereabouts|null,
 *   pip?(t: number, out: Whereabouts): Whereabouts|null,
 *   answer?: Answers, passers?: number, passerAt?(n: number, t: number, out: Whereabouts): Whereabouts|null,
 *   rounds(ride: number): Round[], troubles: Trouble[], balloons(most: number): Balloon[], litter: { tick: Tick, x: number, y: number, gone?: Tick }[],
 *   score(): Score, stands?(id: number): [Tick, Tick], lies?(tile: Tile): [Tick, Tick], train?(id: number): TrainDay|null,
 * }} DayPlan
 */
/**
 * Where a body is between two ticks. `x`, `y` in tiles, `turn` 0 to 1 round (0 looks to +x, 0.25 to +y). `far`: the ground
 * covered since the leg began, in tiles, so that feet follow the ground and never slide. `mood`: what it misses or feels.
 * `ride` and `seat` while it rides, also in a train; then x and y are those of the ride. `height`: how high the ground is there, as on a platform.
 * @typedef {{
 *   x: number, y: number, turn: number, far: number, doing: LegKind, k: number, why: Why|null, mood: Need|'glad'|null,
 *   ride: number, seat: number, round: number, height?: number,
 * }} Whereabouts
 */

/**
 * Works out days one after the other, in a worker, or in small steps where there is none. A newer question makes the
 * older one void. `later`: only what comes after this tick may be different, which the planner also checks.
 * @typedef {{ ask(input: DayInput, later?: Tick): Promise<DayPlan>, readonly busy: boolean, dispose(): void }} DayMaker
 */

/* ------------------------------------------------------------- the other files */

/** @typedef {import('./contracts/picture.js').BakedModel} BakedModel */
/** @typedef {import('./contracts/picture.js').Painter} Painter */
/** @typedef {import('./contracts/picture.js').Camera} Camera */
/** @typedef {import('./contracts/picture.js').Light} Light */
/** @typedef {import('./contracts/picture.js').RideShow} RideShow */
/** @typedef {import('./contracts/picture.js').ParkView} ParkView */
/** @typedef {import('./contracts/picture.js').Along} Along */
/** @typedef {import('./contracts/screens.js').PlayUi} PlayUi */
/** @typedef {import('./contracts/screens.js').Fingers} Fingers */
/** @typedef {import('./contracts/screens.js').Audio} Audio */
/** @typedef {import('./contracts/screens.js').Reader} Reader */
/** @typedef {import('./contracts/screens.js').Speaker} Speaker */
/** @typedef {import('./contracts/screens.js').Save} Save */
/** @typedef {import('./contracts/screens.js').Snapshot} Snapshot */
/** @typedef {import('./contracts/screens.js').InstallWay} InstallWay */
/** @typedef {import('./contracts/screens.js').SettingsCallbacks} SettingsCallbacks */
/** @typedef {import('./contracts/screens.js').Screen} Screen */
/** @typedef {import('./contracts/screens.js').PromptCallbacks} PromptCallbacks */
/** @typedef {import('./contracts/screens.js').Prompts} Prompts */
/** @typedef {import('./contracts/screens.js').HomeCallbacks} HomeCallbacks */
/** @typedef {import('./contracts/screens.js').HomeUi} HomeUi */
/** @typedef {import('./contracts/screens.js').Beginning} Beginning */
/** @typedef {import('./contracts/screens.js').BeginningCard} BeginningCard */
/** @typedef {import('./contracts/screens.js').BeginningCallbacks} BeginningCallbacks */
/** @typedef {import('./contracts/screens.js').BeginningsUi} BeginningsUi */
/** @typedef {import('./contracts/screens.js').AlbumCallbacks} AlbumCallbacks */
/** @typedef {import('./contracts/screens.js').AlbumUi} AlbumUi */
/** @typedef {import('./contracts/screens.js').PlayCallbacks} PlayCallbacks */
/** @typedef {import('./contracts/screens.js').FingerCallbacks} FingerCallbacks */
/** @typedef {import('./contracts/screens.js').EveningCard} EveningCard */
/** @typedef {import('./contracts/screens.js').StripItem} StripItem */
/** @typedef {import('./contracts/screens.js').Tab} Tab */
/** @typedef {import('./contracts/screens.js').Line} Line */
/** @typedef {import('./contracts/screens.js').IslandSave} IslandSave */
export {};
