/**
 * @file The hill of a tunnel over its stretch of the track: a round grassy mound in the colours of the park's ground,
 * an arch of boulders round each mouth and dark inside. It is drawn with the rails, so that the train is hidden while
 * it is in the hill. The bushes, flowers and rocks on it are the park's own pictures (`dressing`). The hill after the
 * station of a boat is one of these, smaller, with a house in it (boathouse.js).
 */
import { shedSpan } from '../../core/coaster/hill.js';
import { LAND_COLOURS } from '../gl/land-colours.js';
import { BOATHOUSE, boathouseDressing, house, windowLights } from './boathouse.js';
import { frameAt } from './frame.js';
import { add, cross, sub, unit } from './ribbon.js';

/** Of a hill: half as wide at its foot, high above the ground, half as wide as its mouth and its stones beside it, and room above the rails. */
const HILL = Object.freeze({ wide: 1.7, high: 3.15, inner: 0.86, foot: 0.42, room: 1.2 });
const ARC = 22; // steps across
const BOW = 0.6; // how high the top of a mouth bows over its walls
const STEP = 0.22; // tiles from one ring to the next
const BEYOND = 0.25; // the hill reaches this far past the level stretch at each end
const FLOOR_UP = 0.03; // the floor lies this far over the ground: at the same height the two flicker

const DARK = '#3b3550';
const FLOOR = '#575070';
const HALF_DARK = '#6a6088';
const LAMP = '#ffe58a';
const LAMP_EDGE = '#c98a2e';
const STONES = ['#d3dadd', '#b9c2c6', '#aab6bd'];
const EDGE = '#525d73';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => clamp01(t) * clamp01(t) * (3 - 2 * clamp01(t));
/** A number from 0 to 1 that is the same for the same two places. */
const lump = (k, i) => {
  const v = Math.sin(k * 12.9898 + i * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** The hill of one tunnel as a shape: where its ground is at `s` tiles along and `u` from -1 to 1 across. */
function shapeOf(line, a, b, size = HILL) {
  const [from, to] = [a - BEYOND, b + BEYOND];
  const long = to - from;
  const rails = frameAt(line, (a + b) / 2).p[1];
  /** 0 at a mouth, 1 a tile and more from both. */
  const deep = (s) => Math.sqrt(1 - (1 - clamp01(Math.min(s - from, to - s) / 1.3)) ** 2);
  const bulge = (s) => Math.sin(Math.PI * clamp01((s - from) / long));
  const high = (s) => size.high * (0.95 + 0.05 * deep(s)) + 0.3 * bulge(s) ** 2;
  const wide = (s) => size.wide * (0.9 + 0.1 * deep(s)) + 0.15 * bulge(s);
  /** The height of the round profile, 0 at both feet. */
  const round = (u) => Math.max(0, Math.cos(u * Math.PI / 2)) ** 0.7;
  /** A place of the hill. Near a mouth the top leans back and the feet come forward, round the way in. */
  const at = (s, u, lift = 0) => {
    const end = s - from < to - s ? 1 : -1;
    const near = 1 - smooth((Math.min(s - from, to - s)) / 1.1);
    const k = round(u);
    const shift = end * near * (0.5 * k * k - 0.35 * smooth((Math.abs(u) - 0.45) / 0.5));
    const f = frameAt(line, s + shift);
    return add([f.p[0], k * high(s) + lift, f.p[2]], f.flat, u * wide(s));
  };
  return { line, from, to, roof: rails + size.room, at, high, wide, inner: size.inner, foot: size.foot };
}

/** How far back from a mouth the hill has leaned at the height `h`, tiles. */
const leaned = (shape, s, h) => 0.5 * (Math.max(0, h) / shape.high(s)) ** 2;

/** A place inside, on the arch at `s`: it ends where the wall of the mouth stands, so nothing dark juts out. */
function inside(shape, s, k) {
  const h = arch(shape, s, k)[1];
  return arch(shape, Math.min(shape.to - leaned(shape, shape.to, h), Math.max(shape.from + leaned(shape, shape.from, h), s)), k);
}

/** A lumpy round stone: `r` to each side, flat below. */
function boulder(brush, middle, r, hex, seed) {
  const N = 7;
  const ring = (j) => {
    const t = [-0.35, 0.15, 0.62, 1][j] * Math.PI / 2;
    return Array.from({ length: N }, (_, i) => {
      const w = i / N * Math.PI * 2 + seed;
      const q = r * (0.85 + 0.3 * lump(seed + i, j));
      return add(middle, [Math.cos(w) * Math.cos(t) * q, Math.sin(t) * q * 0.85, Math.sin(w) * Math.cos(t) * q]);
    });
  };
  const rings = [0, 1, 2, 3].map(ring);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < N; i++) {
      const [p, q, s, o] = [rings[j][i], rings[j][(i + 1) % N], rings[j + 1][(i + 1) % N], rings[j + 1][i]];
      const n = unit(sub([(p[0] + s[0]) / 2, (p[1] + s[1]) / 2, (p[2] + s[2]) / 2], middle));
      brush.face(p, q, s, o, hex, n);
    }
  }
  brush.rod([...rings[0], rings[0][0]], 0.012, EDGE);
}

/**
 * The arch of a mouth: from one foot up, round over the rails and down, `k` from 0 to 1. It is wider than high at the
 * top, so that the eyes of who rides in the front car pass well inside it.
 */
function arch(shape, s, k, grow = 0) {
  const wide = shape.inner + grow;
  const [spring, rise] = [shape.roof - BOW, BOW + grow];
  // the way up, over the bow and down, in shares of their lengths (a quarter ellipse is near to this)
  const half = Math.PI / 2 * Math.hypot(wide, rise) * Math.SQRT2;
  const d = k * (spring * 2 + half);
  let x;
  let h;
  if (d < spring) [x, h] = [-wide, d];
  else if (d > spring + half) [x, h] = [wide, spring * 2 + half - d];
  else {
    const w = (d - spring) / half * Math.PI;
    [x, h] = [-Math.cos(w) * wide, spring + Math.sin(w) * rise];
  }
  const f = frameAt(shape.line, s);
  return add([f.p[0], h, f.p[2]], f.flat, x);
}

/** One mouth: the wall of earth between the arch and the outline of the hill, and the boulders round the arch. */
function mouth(brush, shape, s, out, grass) {
  const f = frameAt(shape.line, s);
  const front = unit([f.along[0] * out, 0.55, f.along[2] * out]);
  const along = [f.along[0] * out, 0, f.along[2] * out];
  /* The outline of the hill at its end, and where the arch stands under it: as far back as the hill leans there. */
  const rim = (i) => shape.at(s, -1 + 2 * i / ARC);
  const back = (h) => -leaned(shape, s, h);
  // where the dark inside ends (`inside`), so that the two meet also where the rails turn
  const inner = (i) => add(inside(shape, s, i / ARC), along, 0.02);
  for (let i = 0; i < ARC; i++) brush.face(inner(i), inner(i + 1), rim(i + 1), rim(i), grass.face, front);
  brush.rod(Array.from({ length: ARC + 1 }, (_, i) => rim(i)), 0.016, grass.edge);
  const stones = 17;
  for (let i = 0; i < stones; i++) {
    const p = arch(shape, s, i / (stones - 1), 0.08);
    const top = i === (stones - 1) / 2;
    const r = (top ? 0.22 : 0.15) + 0.05 * lump(i, s);
    boulder(brush, add(p, along, back(p[1]) + 0.09), r, STONES[(i + (out > 0 ? 1 : 0)) % 3], i * 1.7 + s);
  }
  // two larger ones at the foot of the arch
  for (const side of [-1, 1]) {
    const big = add(add([f.p[0], 0.14, f.p[2]], f.flat, side * (shape.inner + shape.foot)), along, 0.22);
    boulder(brush, big, shape.foot * 0.8, STONES[side > 0 ? 1 : 2], s * 3 + side);
    // the boathouse has its boots and its mole there, and no second stone
    if (shape.foot === HILL.foot) boulder(brush, add(add(big, f.flat, side * 0.34), along, 0.12), 0.19, STONES[0], s + side * 2);
  }
}

function mound(brush, line, [a, b, size], from, to, land) {
  const shape = shapeOf(line, a, b, size);
  const middle = (shape.from + shape.to) / 2;
  if (size === BOATHOUSE && middle >= from && middle < to) house(brush, shape);
  const grass = { main: land.meadow, patch: land.meadowMid, face: land.meadowMid, edge: land.meadowTuft };
  const n = Math.max(4, Math.round((shape.to - shape.from) / STEP));
  const at = (k) => shape.from + (shape.to - shape.from) * k / n;
  for (let k = 0; k < n; k++) {
    const [s0, s1] = [at(k), at(k + 1)];
    if ((s0 + s1) / 2 < from || (s0 + s1) / 2 >= to) continue;
    for (let i = 0; i < ARC; i++) {
      const [u0, u1] = [-1 + 2 * i / ARC, -1 + 2 * (i + 1) / ARC];
      const [p, q, r, o] = [shape.at(s0, u0), shape.at(s0, u1), shape.at(s1, u1), shape.at(s1, u0)];
      let flat = unit(cross(sub(r, p), sub(q, o)));
      if (flat[1] < 0) flat = [-flat[0], -flat[1], -flat[2]];
      // soft patches as on the ground, large and few
      const [mx, my] = [(p[0] + r[0]) / 2, (p[2] + r[2]) / 2];
      const patch = Math.sin(mx * 2.1 + my * 0.7) + Math.sin(my * 2.6 - mx * 0.9) > 1.15;
      brush.face(p, q, r, o, patch ? grass.patch : grass.main, flat);
    }
    // the inside: dark, lighter near the mouths where the day comes in, and the earth on the ground
    const near = Math.min((s0 + s1) / 2 - shape.from, shape.to - (s0 + s1) / 2) < 0.6;
    for (let i = 0; i < ARC; i++) {
      const [p, q, r, o] = [inside(shape, s0, i / ARC), inside(shape, s1, i / ARC), inside(shape, s1, (i + 1) / ARC), inside(shape, s0, (i + 1) / ARC)];
      brush.face(p, q, r, o, near ? HALF_DARK : DARK, [0, -1, 0]);
    }
    const floor = [inside(shape, s0, 0), inside(shape, s1, 0), inside(shape, s1, 1), inside(shape, s0, 1)].map((p) => add(p, [0, FLOOR_UP, 0]));
    brush.face(floor[0], floor[1], floor[2], floor[3], near ? FLOOR : DARK, [0, 1, 0]);
  }
  // little lamps along both walls
  for (let s = shape.from + 1; s < shape.to - 0.8; s += 1.1) {
    if (s < from || s >= to) continue;
    const f = frameAt(shape.line, s);
    for (const side of [-1, 1]) {
      const p = add([f.p[0], shape.roof - BOW, f.p[2]], f.flat, side * (shape.inner - 0.06));
      brush.rod([add(p, [0, 0.06, 0]), add(p, [0, -0.06, 0])], 0.05, LAMP, LAMP_EDGE, [0, 1, 0], true);
    }
  }
  for (const u of [-1, 1]) {
    brush.rod(Array.from({ length: n + 1 }, (_, k) => add(shape.at(at(k), u), [0, 0.02, 0])), 0.016, grass.edge);
  }
  for (const [s, out] of [[shape.from, -1], [shape.to, 1]]) {
    // each mouth in one of the chunks that the rails are laid in
    if (s >= from && s < to) mouth(brush, shape, s, out, grass);
  }
}

/** Every hill of a track: [from, to, its size], the boathouse first. */
const tunnels = (line) => [
  ...(line.shed ? [[...shedSpan(line.shed), BOATHOUSE]] : []),
  ...(line.pieces ?? []).filter((one) => one.kind === 'tunnel').map((one) => [one.from * line.step, one.to * line.step, HILL]),
];

/** Whether the rails at `s` are under a hill: no post is seen there. */
export const buried = (line, s) => tunnels(line).some(([a, b]) => s > a - BEYOND && s < b + BEYOND);

/** Lays the hills of every tunnel between `from` and `to`, tiles. */
export function mounds(brush, line, from, to, land = LAND_COLOURS) {
  for (const hill of tunnels(line)) {
    const [a, b] = hill;
    // the hill reaches past its piece, into the chunk before or after
    if (b + BEYOND > from && a - BEYOND < to) mound(brush, line, hill, from, to, land);
  }
}

/** The lights in the windows of the boathouse. */
export const lightsOf = (line) => tunnels(line).filter(([, , size]) => size === BOATHOUSE)
  .flatMap(([a, b, size]) => windowLights(shapeOf(line, a, b, size)));

/* What grows and lies on a hill: [along 0 to 1, across -1 to 1, model, frame]. */
const GROWS = [
  [0.3, 0.2, 'bush', 'e'], [0.66, -0.2, 'bush', 'e2'], [0.55, 0.72, 'bush', 'e1'],
  [0.42, -0.72, 'daisies', 'e'], [0.75, 0.3, 'daisies', 'e'], [0.2, -0.2, 'tulip', 'e'], [0.82, -0.72, 'daisies', 'e'],
  [0.5, 0.05, 'tulip', 'e'],
  [0.22, 0.86, 'rock', 'e'], [0.72, 0.9, 'rock', 'e1'], [0.3, -0.9, 'rock', 'e1'], [0.8, -0.85, 'rock', 'e'],
];

/** Where the pictures on the hills stand: { model, frame, x, height, y }. */
export function dressing(line) {
  return tunnels(line).flatMap(([a, b, size]) => {
    const shape = shapeOf(line, a, b, size);
    if (size === BOATHOUSE) return boathouseDressing(line, shape);
    return GROWS.map(([along, u, model, frame]) => {
      const [x, height, y] = shape.at(shape.from + (shape.to - shape.from) * along, u, -0.08);
      return { model, frame, x, height, y };
    });
  });
}
