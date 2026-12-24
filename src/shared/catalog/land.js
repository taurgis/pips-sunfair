/**
 * @file Facts of the fixed land: the areas, the kinds of ground, the wonders, the lots of the giants and what grows
 * by itself. The island itself is in core/world/. Ids and numbers of hearts may not change once children play.
 */

/** @typedef {import('../../contracts.js').AreaName} AreaName */

/**
 * In the order in which they open. `World.area` holds the number in this list.
 * @type {readonly { name: AreaName, middle: [number, number], hearts: number }[]}
 */
export const AREAS = Object.freeze([
  { name: 'meadow', middle: [33, 53], hearts: 0 },
  { name: 'garden', middle: [31, 33], hearts: 200 },
  { name: 'beach', middle: [54, 38], hearts: 900 },
  { name: 'forest', middle: [9, 41], hearts: 3000 },
  { name: 'rocks', middle: [51, 12], hearts: 7000 },
  { name: 'snow', middle: [13, 12], hearts: 13000 },
]);

/** The areas that this version opens. The clouds over the others stay closed; hearts go on counting. */
export const VERSION_AREAS = Object.freeze(/** @type {AreaName[]} */ (['meadow', 'garden']));

/** `World.ground` holds the number in this list. 0 is the sea. */
export const GROUNDS = Object.freeze(
  /** @type {import('../../contracts.js').Ground[]} */ (['sea', 'meadow', 'garden', 'sand', 'forest', 'rock', 'snow']),
);

/** What stands there from the start: its middle (x, y) and the tiles it takes, `[x0, y0, x1, y1]`, x1 and y1 not included. */
export const WONDERS = Object.freeze([
  { kind: 'gate', x: 32.5, y: 62.6, lot: [29, 60, 36, 63] },
  { kind: 'fountain', x: 32.5, y: 33.5, lot: [31, 32, 34, 35] },
  { kind: 'lighthouse', x: 58, y: 27.5, lot: [56, 26, 60, 29] },
  { kind: 'bigtree', x: 5.5, y: 38, lot: [3, 36, 7, 40] },
  { kind: 'arch', x: 49.5, y: 10.5, lot: [46, 9, 53, 12] },
  { kind: 'mountain', x: 7.5, y: 8.5, lot: [1, 3, 14, 15] },
]);

/** The gentle giant of each area after the first: the corner of her lot and its size. It is hers from the first day. */
export const GIANTS = Object.freeze([
  { kind: 'elephant', area: 'garden', x: 22, y: 26, w: 5, h: 7 },
  { kind: 'octopus', area: 'beach', x: 55, y: 30, w: 5, h: 9 },
  { kind: 'giraffe', area: 'forest', x: 8, y: 42, w: 4, h: 6 },
  { kind: 'turtle', area: 'rocks', x: 55, y: 16, w: 6, h: 7 },
  { kind: 'goat', area: 'snow', x: 14, y: 12, w: 5, h: 5 },
]);

/**
 * What grows by itself and makes way when something is built. `wide`: its radius at the height of a visitor, in
 * tiles. `shade`: how far its shade reaches. `small`: not to be seen while clouds lie over its area.
 */
export const WILD = Object.freeze({
  tree: { wide: 0.13, shade: 2 }, tree2: { wide: 0.13, shade: 2 }, pink: { wide: 0.13, shade: 2 },
  pine: { wide: 0.72, shade: 2 }, snowpine: { wide: 0.72, shade: 2 }, palm: { wide: 0.18, shade: 2 },
  parasol: { wide: 0.57, shade: 2 }, cactus: { wide: 0.57 }, rock: { wide: 0.53, small: true },
  redrock: { wide: 0.53, small: true }, snowrock: { wide: 0.53, small: true }, shroom: { wide: 0.53, small: true },
  bush: { wide: 0.53, small: true }, castle: { wide: 0.53, small: true }, snowman: { wide: 0.33 },
  tulip: { wide: 0.33, small: true }, sun: { wide: 0.22, small: true },
});

/** For each area: what grows there and how often, and which part of its tiles has something. */
export const GROWTH = Object.freeze([
  { thick: 0.13, kinds: [['tree', 5], ['tulip', 6], ['bush', 3], ['tree2', 2], ['sun', 2], ['rock', 1]] },
  { thick: 0.17, kinds: [['pink', 6], ['tulip', 8], ['sun', 5], ['bush', 4]] },
  { thick: 0.12, kinds: [['palm', 6], ['parasol', 4], ['castle', 2], ['rock', 2]] },
  { thick: 0.42, kinds: [['pine', 8], ['tree2', 4], ['shroom', 4], ['tree', 4], ['bush', 3]] },
  { thick: 0.12, kinds: [['cactus', 5], ['redrock', 6]] },
  { thick: 0.26, kinds: [['snowpine', 8], ['snowrock', 3], ['snowman', 1.2]] },
]);
