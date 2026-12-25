/**
 * @file The rods of the park, made round for who rides along. The park lays a rod as a flat ribbon that turns to the
 * child, with a wider ribbon of ink behind it (render/track/ribbon.js). From a seat such a ribbon is seen from its
 * edge, as a line of dashes, or from behind, where only the ink shows. Here each becomes a square rod in the same
 * place and colour, and its ink is left out: the ride draws its own round everything. Flat faces stay as they are.
 */
import { EYES } from '../track/ribbon.js';

/** How far the brush lays a colour before its ink, and how much wider the ink is to each side. */
const NEAR = 0.035;
const INK = 0.018;
/** A square rod this much thicker than the ribbon was wide looks as thick as that from most sides. */
const FULL = 1.15;

/** Numbers of one corner (place, offset, colour, direction) and of one quad. */
const CORNER = 12;
const QUAD = CORNER * 6;
/** Cells in which ribbons are looked for, in tiles. */
const CELL = 0.05;
/** So many pieces are done at a go. */
const PART = 200;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-3;
const at = (data, i) => [data[i], data[i + 1], data[i + 2]];
const shifted = (p, eye, by) => [p[0] + eye[0] * by, p[1] + eye[1] * by, p[2] + eye[2] * by];

/**
 * The quads of a buffer: a ribbon has its two ends `p` and `q`, half its width and its colour.
 * @param {Float32Array} data
 */
function quadsOf(data) {
  const out = [];
  for (let i = 0; i + QUAD <= data.length; i += QUAD) {
    const half = Math.hypot(data[i + 3], data[i + 4], data[i + 5]);
    out.push({ from: i, half, p: at(data, i), q: at(data, i + CORNER * 2), colour: at(data, i + 6), ink: false, nudged: null });
  }
  return out;
}

/**
 * Marks the ink behind a colour, and that colour, which lies `NEAR` before its true place, towards one of the eyes.
 * @yields every `PART` pieces
 */
function* findInk(quads) {
  const cells = new Map();
  const key = (p, x = 0, y = 0, z = 0) => `${Math.floor(p[0] / CELL) + x},${Math.floor(p[1] / CELL) + y},${Math.floor(p[2] / CELL) + z}`;
  for (const quad of quads) {
    if (!quad.half) continue;
    const k = key(quad.p);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(quad);
  }
  for (const [m, quad] of quads.entries()) {
    if (m % PART === 0) yield;
    if (!quad.half) continue;
    for (const eye of EYES) {
      const [p, q] = [shifted(quad.p, eye, NEAR), shifted(quad.q, eye, NEAR)];
      for (let n = 0; n < 27; n++) {
        const found = cells.get(key(p, (n % 3) - 1, (Math.floor(n / 3) % 3) - 1, Math.floor(n / 9) - 1))
          ?.find((o) => Math.abs(o.half - (quad.half - INK)) < 1e-4 && near(o.p, p) && near(o.q, q));
        if (!found) continue;
        quad.ink = true;
        found.nudged = eye;
        break;
      }
    }
  }
}

/** Two directions across the piece along `along`, the first as near to `old` as can be. */
function acrossOf(along, old) {
  let u = old && sub(old, [along[0] * dot(old, along), along[1] * dot(old, along), along[2] * dot(old, along)]);
  if (!u || Math.hypot(u[0], u[1], u[2]) < 0.3) u = cross(along, Math.abs(along[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]);
  u = unit(u);
  return [u, cross(along, u)];
}

/** The four corners round a point, and the way each faces. */
const ringOf = (p, [u, v]) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => ({
  p, off: [(u[0] * a + v[0] * b) * Math.SQRT1_2, (u[1] * a + v[1] * b) * Math.SQRT1_2, (u[2] * a + v[2] * b) * Math.SQRT1_2],
}));

/**
 * @param {Float32Array} data triangles as `Painter.lines` takes them
 * @returns {Float32Array} the same, with every ribbon made a rod
 */
export function roundRods(data) {
  const steps = rounding(data);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** Milliseconds of rounding before the page has its turn: beside a frame of the park, which is left the longer. */
const SHARE = 20;

/**
 * The same, in steps of a few milliseconds with `next` between them: a long coaster has thousands of pieces.
 * @param {Float32Array} data @param {() => Promise<unknown>} next
 */
export async function roundRodsSlowly(data, next) {
  const steps = rounding(data);
  let step = steps.next();
  let from = performance.now();
  while (!step.done) {
    if (performance.now() - from > SHARE) {
      await next();
      from = performance.now();
    }
    step = steps.next();
  }
  return step.value;
}

/**
 * @param {Float32Array} data
 * @returns {Generator<undefined, Float32Array>}
 * @yields {undefined} after each `PART` pieces
 */
function* rounding(data) {
  const quads = quadsOf(data);
  yield;
  yield* findInk(quads);
  const out = [];
  const corner = ({ p, off }, radius, colour) =>
    out.push(p[0], p[1], p[2], off[0] * radius, off[1] * radius, off[2] * radius, colour[0], colour[1], colour[2], ...off);
  const face = (a, b, c, d, radius, colour) => {
    for (const one of [a, b, c, a, c, d]) corner(one, radius, colour);
  };
  /** The end of an open rod, closed with a lid that faces out. */
  const lid = (ring, radius, colour, facing) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const { p, off } = ring[i];
      out.push(p[0], p[1], p[2], off[0] * radius, off[1] * radius, off[2] * radius, colour[0], colour[1], colour[2], ...facing);
    }
  };
  /** Pieces that are there already: the park lays a post as several ribbons, one for each side it is seen from. */
  const made = new Set();
  /** The rod that is open: its last ring goes on into the next piece. */
  let open = null;
  const close = () => {
    if (open) lid(open.ring, open.radius, open.colour, open.along);
    open = null;
  };
  for (const [n, quad] of quads.entries()) {
    if (n % PART === 0) yield;
    if (!quad.half) {
      close();
      for (let i = quad.from; i < quad.from + QUAD; i++) out.push(data[i]);
      continue;
    }
    if (quad.ink) continue;
    const p = quad.nudged ? shifted(quad.p, quad.nudged, -NEAR) : quad.p;
    const q = quad.nudged ? shifted(quad.q, quad.nudged, -NEAR) : quad.q;
    const name = [...p, ...q, ...quad.colour, quad.half].map((v) => Math.round(v * 500)).join();
    if (made.has(name)) continue;
    made.add(name);
    const along = unit(sub(q, p));
    const goesOn = open && near(open.end, p) && near(open.colour, quad.colour) && Math.abs(open.half - quad.half) < 1e-4;
    if (!goesOn) close();
    const radius = quad.half * FULL;
    const across = acrossOf(along, goesOn ? open.across[0] : null);
    // a piece begins with the ring the one before ended on, so that a bend has no gap
    const first = goesOn ? open.ring : ringOf(p, across);
    const last = ringOf(q, across);
    if (!goesOn) lid(first, radius, quad.colour, [-along[0], -along[1], -along[2]]);
    for (let i = 0; i < 4; i++) face(first[i], first[(i + 1) % 4], last[(i + 1) % 4], last[i], radius, quad.colour);
    open = { end: q, ring: last, across, along, colour: quad.colour, half: quad.half, radius };
  }
  close();
  yield;
  return new Float32Array(out);
}
