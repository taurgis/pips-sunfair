/** @file What a finger meant where nothing fits: the tiles of it there, and those that are in the way, to show a child. */
import { AHEAD, RIDES, THINGS, specOf, turnSize } from '../../shared/catalog/index.js';
import { inIsland, tileOf, xyOf } from '../../shared/iso.js';
import { tallOf } from '../coaster/tall.js';
import { builtOn } from './place.js';
import { rideTiles } from './stays.js';

/** @typedef {import('./grid.js').Grid} Grid */
/** @typedef {import('../../contracts.js').Lot} Lot */
/** @typedef {import('../../contracts.js').Face} Face */

/** The tile at x, y, or -1 off the island. */
const at = (x, y) => (inIsland(x, y) ? tileOf(x, y) : -1);

/** The corners of the tiles of a box. */
function tilesOfLot({ x, y, w, h }) {
  const tiles = [];
  for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) tiles.push(/** @type {[number, number]} */ ([u, v]));
  return tiles;
}

/** A ride: its whole lot has to be grass, its ride itself clear of rails, and the row in front must take a path. */
function ofRide(grid, kind, x, y, face) {
  const { w, h } = specOf({ kind, face });
  const lot = { x: Math.round(x - w / 2), y: Math.round(y - h / 2), w, h };
  const built = new Set(builtOn({ kind, x: lot.x, y: lot.y, face }));
  const blocked = tilesOfLot(lot).filter(([u, v]) => {
    const tile = at(u, v);
    return tile < 0 || !grid.free(tile) || (built.has(tile) && !grid.clears(tile, tallOf(kind)));
  });
  for (const tile of rideTiles({ kind, x: lot.x, y: lot.y, face }).row) {
    if (tile >= 0 && (!grid.walk(tile) || grid.rail[tile] || grid.water[tile])) blocked.push(xyOf(tile));
  }
  return { lot, blocked };
}

/** A stall is its counter and the place before it, and nothing stands close behind who waits there. */
function ofStall(grid, kind, x, y, face) {
  const [ax, ay] = AHEAD[face];
  const [u, v] = [Math.floor(x - ax / 2), Math.floor(y - ay / 2)];
  const [fu, fv] = [u + ax, v + ay];
  const [w, h] = turnSize(1, 2, face);
  const blocked = [[u, v], [fu, fv]].filter(([i, j]) => at(i, j) < 0 || !grid.free(at(i, j)));
  if (at(u, v) >= 0 && grid.free(at(u, v)) && !grid.clears(at(u, v), tallOf(kind))) blocked.push([u, v]);
  const [bu, bv] = [fu + ax, fv + ay];
  if (at(bu, bv) >= 0 && !grid.empty(at(bu, bv))) blocked.push([bu, bv]);
  return { lot: { x: Math.min(u, fu), y: Math.min(v, fv), w, h }, blocked: /** @type {[number, number][]} */ (blocked) };
}

/** Anything else is one tile. */
function ofSmall(grid, kind, x, y) {
  const [u, v] = [Math.floor(x), Math.floor(y)];
  const tile = at(u, v);
  const bad = tile < 0 || !grid.free(tile) || !grid.clears(tile, tallOf(kind));
  return { lot: { x: u, y: v, w: 1, h: 1 }, blocked: /** @type {[number, number][]} */ (bad ? [[u, v]] : []) };
}

/**
 * Of a coaster that is moved, the grass or water under its low rails where they would come.
 * @param {Grid} grid @param {any} ride @param {Lot} lot where its station would come
 */
function underRails(grid, ride, lot) {
  const inside = ([u, v]) => u >= lot.x && u < lot.x + lot.w && v >= lot.y && v < lot.y + lot.h;
  return ride.track.low.map((tile) => {
    const [u, v] = xyOf(tile);
    return /** @type {[number, number]} */ ([u + lot.x - ride.x, v + lot.y - ride.y]);
  }).filter((spot) => !inside(spot) && (at(...spot) < 0 || !(grid.free(at(...spot)) || grid.openWater(at(...spot)))));
}

/**
 * Where an `exact` ask did not fit.
 * @param {Grid} grid @param {string} kind @param {number} x @param {number} y the point that the finger means
 * @param {number} face the way it would look
 * @param {any} [moved] the coaster that is moved, with its track
 * @returns {{ spot: Lot, blocked: [number, number][] }}
 */
export function inTheWay(grid, kind, x, y, face, moved) {
  const way = /** @type {Face} */ (face);
  const { lot, blocked } = RIDES[kind] ? ofRide(grid, kind, x, y, way)
    : THINGS[kind].friend ? ofStall(grid, kind, x, y, way) : ofSmall(grid, kind, x, y);
  const rails = moved?.track ? underRails(grid, moved, lot) : [];
  const all = new Map([...blocked, ...rails].map((spot) => [String(spot), spot]));
  return { spot: { ...lot, ...(way ? { face: way } : {}) }, blocked: [...all.values()] };
}
