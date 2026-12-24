/**
 * What the live rides are made of before the chip gets them, the way docs/reference/live/ does it: corners in blocks of 32 triangles, a pose for
 * each part, and a piece of the small picture for each ride. No DOM.
 */
import { PALETTE } from '../src/shared/palette.js';
import { POINT } from './shape.js';

/** Corners in a block; a block is one instance of the one drawing. */
export const BLOCK = 32 * 3;
export const RIDERS = 8;
/** One pose for the ride and one for each rider. */
export const POSES = 1 + RIDERS;
const UP = 39.1918;
/** What the reference fills into its shaders, for a small picture of 512 by 512 at normal zoom. */
export const VALUES = {
  'D.CH * 3': BLOCK, VW: 1024, LW: 512, LH: 512, SS: 2, 'SS * SS': 4, 'Math.ceil(SS * SS * (LV ? 0.38 : 0.45))': 2,
  "D.palette.indexOf('#173f45')": PALETTE.indexOf('#173f45'),
};

/**
 * The corners of several shapes one after the other, eight numbers each: x, y, z, colour; normal and whether it is a lamp. Each is filled up to
 * whole blocks with triangles of no size. Gives the numbers, and for each shape its first block, its blocks and its triangles.
 */
export function blocksOf(shapes) {
  const at = [];
  let blocks = 0;
  for (const { corners } of shapes) {
    const made = Math.ceil(corners.length / BLOCK);
    at.push({ from: blocks, blocks: made, triangles: corners.length / 3 });
    blocks += made;
  }
  const data = new Int16Array(blocks * BLOCK * 8);
  shapes.forEach(({ points, corners }, s) => {
    const view = new DataView(points.buffer, points.byteOffset, points.byteLength);
    corners.forEach((point, i) => {
      const from = point * POINT, to = (at[s].from * BLOCK + i) * 8;
      for (let k = 0; k < 3; k++) data[to + k] = view.getInt16(from + k * 2, true);
      data[to + 3] = view.getUint8(from + 7);
      for (let k = 0; k < 3; k++) data[to + 4 + k] = view.getInt8(from + 8 + k);
      data[to + 7] = view.getUint8(from + 11);
    });
  });
  return { data, at };
}

/** How far a shape reaches round its middle on the ground, and how high, in tiles. */
export function reach({ points }, centre) {
  const view = new DataView(points.buffer, points.byteOffset, points.byteLength);
  let round = 0, top = 0;
  for (let at = 0; at < points.length; at += POINT) {
    const [x, y, z] = [0, 2, 4].map((k) => view.getInt16(at + k, true) / 2000);
    round = Math.max(round, Math.hypot(x - centre[0], z - centre[2]));
    top = Math.max(top, y);
  }
  return { round, top };
}

/** A piece of the small picture for each ride, in rows, with the place of the ride's foot in it (`ax`, `ay`). */
export function cells(reaches, scale, size = 512) {
  let x = 0, y = 0, row = 0;
  return reaches.map(({ round, top }) => {
    const w = Math.ceil(round * 45.3 * scale) * 2 + 4, up = Math.ceil((top * UP + round * 22.7) * scale) + 2;
    const h = up + Math.ceil(round * 22.7 * scale) + 4;
    if (x + w > size) {
      x = 0;
      y += row;
      row = 0;
    }
    const cell = { x, y, w, h, ax: w / 2, ay: up };
    if (x + w > size || y + h > size) throw new Error(`twelve rides do not fit in the small picture at scale ${scale}`);
    x += w;
    row = Math.max(row, h);
    return cell;
  });
}

/** Turned by `turn` (radians) about the upright axis, then moved to (x, y, z): the three rows of a pose. */
function pose(out, k, turn, [x, y, z]) {
  const c = Math.cos(turn), s = Math.sin(turn);
  out.set([c, 0, s, x, 0, 1, 0, y, -s, 0, c, z], k * 16);
}

/**
 * The poses of all rides at the moment `t` (seconds): the ride turns round its middle, its eight riders go round with it on a circle inside.
 * Each pose ends with the foot of the ride in the small picture, the scale, and the number of the part in its ride.
 */
export function poses(out, rides, scale, t) {
  rides.forEach(({ centre, round, cell, speed, phase }, r) => {
    const a = phase + t * speed, c = Math.cos(a), s = Math.sin(a), first = r * POSES;
    pose(out, first, a, [-(c * centre[0] + s * centre[2]), 0, s * centre[0] - c * centre[2]]);
    for (let i = 0; i < RIDERS; i++) {
      const b = a + (i / RIDERS) * Math.PI * 2;
      pose(out, first + 1 + i, b, [Math.sin(b) * round * 0.6, 0.45 + (i % 2) * 0.1, Math.cos(b) * round * 0.6]);
    }
    for (let i = 0; i < POSES; i++) out.set([cell.x + cell.ax, cell.y + cell.ay, scale, i], (first + i) * 16 + 12);
  });
}

/** For each instance the block and the pose: every ride with its shape, and with `riders` also its eight riders. */
export function instances(rides, parts, rider, riders) {
  const out = [];
  const put = ({ from, blocks }, k) => {
    for (let i = 0; i < blocks; i++) out.push(from + i, k);
  };
  rides.forEach(({ kind }, r) => {
    put(parts[kind], r * POSES);
    if (riders) for (let i = 0; i < RIDERS; i++) put(rider, r * POSES + 1 + i);
  });
  return Float32Array.from(out);
}

/** The programs `tri`, `res` and `pic` as docs/reference/live/site/t.js writes them, with its `${...}` filled in from `values`. */
export function shadersOf(text, values) {
  const fill = (source) => source.replace(/\$\{([^}]*)\}/g, (all, name) => {
    if (!(name in values)) throw new Error(`the reference of the live rides has a new value: ${all}`);
    return values[name];
  });
  const find = (pattern, name) => {
    const found = text.match(pattern);
    if (!found) throw new Error(`the reference of the live rides has no program "${name}" as before`);
    return found.slice(1).map(fill);
  };
  return {
    tri: find(/tri: prog\(`([^`]*)`,\s*`([^`]*)`\)/, 'tri'),
    res: find(/res: prog\(FULL, `([^`]*)`\)/, 'res'),
    pic: find(/pic: prog\(`([^`]*)`,\s*`([^`]*)`\)/, 'pic'),
  };
}

/** The depth of a pixel as the reference writes it, and as the park of the sketch wants it. */
export const DEPTH = ['clamp(0.5 - (vS + (c.b - 0.5) * 16.0) / 64.0, 0.0, 0.98)', '1.0 - (vS + (c.b - 0.5) * 16.0 + 8.0) / 150.0'];
export function parkDepth(fragment) {
  if (!fragment.includes(DEPTH[0])) throw new Error('the reference of the live rides writes its depth another way');
  return fragment.replace(DEPTH[0], DEPTH[1]);
}
