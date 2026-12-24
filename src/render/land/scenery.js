/**
 * @file What stands on the island by itself: what grows wild, the wonders, the sleeping giants and the lamps beside the
 * paths. Each comes as the seven numbers of `painter.put`, sorted into blocks of 16 by 16 tiles.
 */
import { GIANTS, RIDES, THINGS, WILD } from '../../shared/catalog/index.js';
import { rideTiles, thingTiles } from '../../core/park/stays.js';
import { N, TILES, tileOf } from '../../shared/iso.js';
import { createRows, ITEM } from '../gl/instances.js';
import { MIST } from './mist.js';

const BLOCK = 16;
const ACROSS = N / BLOCK;
export const BLOCKS = ACROSS * ACROSS;
/** The block of a place, also for one just off the island. */
export const blockOf = (x, y) => Math.max(0, Math.min(ACROSS - 1, Math.floor(y / BLOCK))) * ACROSS
  + Math.max(0, Math.min(ACROSS - 1, Math.floor(x / BLOCK)));

/** Items of seven numbers, one list for each block. The lists keep their room, to be filled again. */
export function createBlocks() {
  const lists = Array.from({ length: BLOCKS }, () => createRows(8));
  return {
    add(id, x, height, y, front = 0, how = 0, paint = 0) {
      if (id) lists[blockOf(x, y)].add(id, x, height, y, front, how, paint);
    },
    /** @returns {Float32Array} a copy */
    take: (block) => lists[block].data.slice(0, lists[block].count * ITEM),
    clear() {
      for (const list of lists) list.clear();
    },
  };
}

/** Where a giant lies: the middle of the ride that she will be. */
export function giantPlace(giant) {
  const spec = RIDES[giant.kind];
  const size = GIANTS.find((other) => other.kind === giant.kind);
  return [giant.x + (spec?.cx ?? size.w / 2), giant.y + (spec?.cy ?? size.h / 2)];
}

/** Lamps stand on the grass beside a path, one here and one there. */
const lampTile = (x, y) => (x * 3 + y * 5) % 13 === 0;

/**
 * @param {any} world @param {Uint8Array} paths @param {Uint8Array} yards
 * @param {{ tile: number }[]} wild what grows @param {any} state @param {(tile: number) => boolean} open
 * @returns {[number, number][]} where the lamps beside the paths stand
 */
export function lampsAlong(world, paths, yards, wild, state, open) {
  const used = new Uint8Array(TILES);
  for (const grows of wild) used[grows.tile] = 1;
  for (const ride of state.rides) {
    if (RIDES[ride.kind]) for (const tile of rideTiles(ride.kind, ride.x, ride.y).lot) if (tile >= 0) used[tile] = 1;
  }
  for (const thing of state.things) {
    if (THINGS[thing.kind]) for (const tile of thingTiles(thing.kind, thing.tile)) used[tile] = 1;
  }
  const lamps = /** @type {[number, number][]} */ ([]);
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const i = tileOf(x, y);
      if (!lampTile(x, y) || paths[i] || yards[i] || used[i] || !world.ground[i] || !open(i)) continue;
      if (!(paths[i + 1] || paths[i - 1] || paths[i + N] || paths[i - N])) continue;
      lamps.push([x + (paths[i - 1] ? 0.12 : paths[i + 1] ? 0.8 : 0.5), y + (paths[i - N] ? 0.12 : paths[i + N] ? 0.8 : 0.5)]);
    }
  }
  return lamps;
}

/** What grows by itself and stands at tick t. Under a cloud only the large things show. */
export const growsAt = (grows, t, open) => (grows.until === undefined || t < grows.until) && (open(grows.tile) || !WILD[grows.kind].small);

/** Is (x, y) inside a lot? @param {{ x: number, y: number, w: number, h: number } | null} lot */
export const inLot = (lot, x, y) => !!lot && x >= lot.x && y >= lot.y && x < lot.x + lot.w && y < lot.y + lot.h;

/** The blocks that a lot lies in, one bit each. @param {{ x: number, y: number, w: number, h: number } | null} lot */
export function blocksOf(lot) {
  if (!lot) return 0;
  let mask = 0;
  for (let y = 0; y < lot.h; y++) for (let x = 0; x < lot.w; x++) mask |= 1 << blockOf(lot.x + x, lot.y + y);
  return mask;
}

/** The picture of what grows: where there is more than one version, neighbours differ. */
export const pictureOf = (painter, grows) => (grows.tile % 3 && painter.id(grows.kind, `e${grows.tile % 3}`)) || painter.id(grows.kind);

/** What moves a little in the wind does so here too. */
export const howOf = (grows, calm) => (!calm && THINGS[grows.kind]?.sways ? 128 : 0);

/** The row of colours of what grows on a tile. */
export const paintOf = (tile, open) => (open(tile) ? 0 : MIST);
