/**
 * @file Plain rounds, for when steering after the line finds no way: station and lift, a bend, a straight back
 * and a bend home. Every place on the island is looked at, and the round most like the line is tried first, so
 * a coaster comes wherever one can stand at all.
 */
import { length, nearest, sin, cos, PI } from './maths.js';
import { shedBusy } from './hill.js';
import { liftAt, liftLength } from './profile.js';
import { stationStart } from './station.js';
import { BEND_HIGH, BEND_LOW, BRIDGE, DROP, HIGH, LEVEL_IN, RAIL, SIZE, STATION, STEP, TOP_MIN } from './rules.js';

const PER_STEP = 6; // rounds looked at in one step
const AWAY = 14; // a round whose middle is further than this from the middle of the line is not what was drawn

/** What is looked at: a quick look first, and every place with many more sizes only when that finds nothing. */
export const COARSE = { widths: [0, 2, 5], extras: [0, 3, 8], stride: 2, away: AWAY }; // widths beyond the two bends, extras beyond the lift
export const FINE = { widths: [0, 1, 3, 5], extras: [0, 2, 5, 9], stride: 1, away: AWAY };
/** When nothing near the line can be built: the whole island. */
export const WIDE = { ...FINE, away: SIZE };

/** A quarter of a circle round (cu, cv), from angle `a` and `turn` on, without its start. */
function quarter(out, cu, cv, r, a, turn) {
  const count = Math.ceil(r * PI / 2 / STEP);
  for (let i = 1; i <= count; i++) {
    const at = a + turn * i / count;
    out.push([cu + r * cos(at), cv + r * sin(at)]);
  }
}

/** A straight from the last place to (u, v), without its start. */
function straight(out, u, v) {
  const [u0, v0] = out[out.length - 1];
  const count = Math.ceil(length(u - u0, v - v0) / STEP);
  for (let i = 1; i <= count; i++) out.push([u0 + (u - u0) * i / count, v0 + (v - v0) * i / count]);
}

/**
 * The way from the end of the lift straight round to the start of the brakes, in places along the station (u)
 * and across it (v).
 */
function local(ahead, to, wide, r) {
  const out = [[ahead, 0]];
  straight(out, to, 0);
  quarter(out, to, r, r, -PI / 2, PI / 2);
  straight(out, to + r, wide - r);
  quarter(out, to, wide - r, r, 0, PI / 2);
  straight(out, -1, wide);
  quarter(out, -1, wide - r, r, PI / 2, PI / 2);
  straight(out, -1 - r, r);
  quarter(out, -1, r, r, PI, PI / 2);
  return out;
}

/** The same way is looked at from thousands of stations: it is laid out once for each size of round. */
const shapes = new Map();
function laidOut(top, { more, extra }, shed = 0) {
  const ahead = STATION + shed + liftLength(top) + 0.75;
  const r = radiusFor(top);
  const key = `${ahead} ${more} ${extra} ${r}`;
  let out = shapes.get(key);
  if (!out) shapes.set(key, out = local(ahead, ahead + extra, 2 * r + more, r));
  return out;
}

/** A place along and across the station as a place on the island. */
const placed = (from, dir, side) => ([u, v]) => [from.x + dir * u, from.y + side * v];

/** A quick look before the heights are worked out: low enough near the end to come down, and posts within reach. */
function mayFit(way, place, field, top) {
  let span = 0;
  for (let i = 0; i < way.length; i += 3) {
    const [x, y] = place(way[i]);
    const [u, v] = place(way[Math.min(way.length - 1, i + 3)]);
    const left = (way.length - 1 - i) * STEP + 1 - LEVEL_IN;
    const high = Math.max(RAIL, Math.min(top - 0.55, RAIL + DROP * 0.8 * Math.max(0, left)));
    if (!field.open(x, y) || field.floor(x, y) > high) return false;
    span = field.bare(x, y, (u - x) * 1.33, (v - y) * 1.33) ? span + 0.75 : 0;
    if (span > BRIDGE) return false;
  }
  return true;
}

/**
 * How high the rail has to be along the straights of all stations, every half tile: looked up once. A station
 * starts on whole tiles, and on its own rail its lot changes nothing.
 */
function railFloor(field) {
  const known = new Float32Array(2 * SIZE * SIZE).fill(-1);
  return (x, y) => {
    if (x < 0 || x >= SIZE || y >= SIZE) return Infinity;
    const at = y * 2 * SIZE + 2 * x;
    if (known[at] < 0) known[at] = field.open(x, y) ? field.floor(x, y) : 1e9;
    return known[at];
  };
}

/** True when the level run-in, the station and the lift have room. */
function straightFits(station, floor, top, shed) {
  const from = stationStart(station);
  for (let s = -1; s <= STATION; s += 0.5) if (floor(from.x + station.dir * s, from.y) > RAIL) return false;
  const end = STATION + shed + liftLength(top) + 0.75;
  for (let s = STATION; s <= end; s += 0.5) if (floor(from.x + station.dir * s, from.y) > liftAt(s - shed, top) - 0.1) return false;
  return true;
}

/** The bend radius that suits a lift of this height. */
const radiusFor = (top) => (top > HIGH - 0.05 ? BEND_HIGH : BEND_LOW);

/**
 * One plain round as places on the island, from the end of the lift straight to the start of the brakes.
 * @param {{ x: number, y: number, dir: number }} station
 * @param {{ side: number, more: number, extra: number }} shape to which side, how much wider and how much longer
 */
export function roundFor(station, top, shape) {
  return laidOut(top, shape, station.shed).map(placed(stationStart(station), station.dir, shape.side));
}

/**
 * The rounds from one station that have room.
 *
 * @yields {void}
 */
function* around(station, field, box, out, look) {
  const { dir, top, shed = 0 } = station;
  const from = stationStart(station);
  const ahead = STATION + shed + liftLength(top) + 0.75;
  const r = radiusFor(top);
  let looked = 0;
  for (const side of [1, -1]) {
    const place = placed(from, dir, side);
    for (const more of look.widths) {
      for (const extra of look.extras) {
        const wide = 2 * r + more;
        const to = ahead + extra;
        const far = length(from.x + dir * (to - 1) / 2 - box.x, from.y + side * wide / 2 - box.y);
        if (far > look.away) continue;
        const unlike = Math.abs(to + 2 * r + 1 - box.w) + Math.abs(wide - box.h);
        const shape = { side, more, extra };
        const flat = laidOut(top, shape, shed);
        if (mayFit(flat, place, field, top)) out.push({ station, shape, way: flat.map(place), score: far + unlike * 0.35 });
        if (++looked % PER_STEP === 0) yield;
      }
    }
  }
}

/** The middle of a line and how far it reaches. */
function boxOf(line) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of line) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

/**
 * The plain rounds that have room anywhere on the island, the most like the line first. `way` goes from the end
 * of the lift straight to the start of the brakes.
 * @param {number[][]} line
 * @yields {void}
 */
export function* plainRounds(line, field, wanted, look = COARSE) {
  const box = boxOf(line);
  const shed = field.shed ?? 0;
  const found = [];
  const floor = railFloor(field);
  field.setHome(null);
  const x0 = nearest(box.x) % look.stride;
  const y0 = nearest(box.y) % look.stride;
  for (let y = y0; y < SIZE; y += look.stride) {
    yield;
    field.setHome(null);
    for (let x = x0; x < SIZE; x += look.stride) {
      for (const dir of [1, -1]) {
        const lot = { x, y, dir, shed };
        if (!field.open(x, y + 1) || !field.open(x + STATION - 1, y + 1)) continue;
        const top = straightFits(lot, floor, wanted, shed) ? wanted : TOP_MIN;
        if (top === TOP_MIN && !straightFits(lot, floor, top, shed)) continue;
        field.setHome(lot);
        if (shed && shedBusy(lot, shed, field)) {
          field.setHome(null);
          continue;
        }
        yield* around({ ...lot, top }, field, box, found, look);
        yield;
        field.setHome(null);
      }
    }
  }
  return found.sort((a, b) => a.score - b.score);
}
