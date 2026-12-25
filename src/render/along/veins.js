/**
 * @file The inside of the Moonflower's bud as one sees it from a seat (docs/rides/moonflower.md, "Riding along"): deep
 * purple above and warm below, veins of light that climb the petals and beat with her waltz, and pollen that glows.
 * Drawn only while a petal is nearly shut; as it opens its part narrows from both sides, so that the sky comes in
 * through a crack. Pure: triangles and little lights, no drawing.
 */
import { petalPose, pieceLength, PETALS, PIECES } from '../rides/moonflower-petals.js';
import { flowerAt, veinLit } from '../rides/moonflower-time.js';

const TAU = Math.PI * 2;
/** Numbers a corner: place, offset, colour, the way it faces. */
const CORNER = 12;
/** A petal open this far has no inside any more. */
const SHUT = 0.085;
/** How far inward of the petals the inside lies, and the veins inward of that. */
const DEEP = 0.025;
const RAISED = 0.014;
/** Rows to a piece of a petal and columns across a petal. */
const ROWS = 2;
const COLUMNS = 3;
/** The way a face "faces" that the shader knows: not lit at all, and not lit but shining. */
const FLAT = [0, 0.5, 0];
const SHINES = [0, 0, 0];
/** The waltz: her first note and a beat, in seconds of the show (audio/music/moonflower-waltz.js). */
const FIRST_NOTE = 0.5;
const BEAT = 0.75;

/** The inside from below to above: warm, then dusk, then deep purple. */
const SKY = [[0, [0.66, 0.3, 0.46]], [0.3, [0.5, 0.2, 0.47]], [0.6, [0.27, 0.12, 0.42]], [1, [0.12, 0.06, 0.25]]];
/** A vein before the light reaches it, and lit: warm below, moon-pale above. */
const DARK_VEIN = [0.46, 0.22, 0.52];
const LIT_LOW = [1, 0.72, 0.5];
const LIT_HIGH = [0.82, 0.74, 1];

const mix = (a, b, f) => a + (b - a) * f;
const clamp = (x) => Math.max(0, Math.min(1, x));

function shade(at, into) {
  let k = 1;
  while (k < SKY.length - 1 && SKY[k][0] < at) k++;
  const [[a, from], [b, to]] = [SKY[k - 1], SKY[k]];
  const f = clamp((at - a) / (b - a));
  for (let c = 0; c < 3; c++) into[c] = mix(from[c], to[c], f);
  return into;
}

/** A side vein leaves the middle one at this row and climbs to the edge of the petal. */
const BRANCHES = [[2, -1], [4, 1], [7, -1]];

/**
 * @param {{ middle: [number, number], face: number }} at the ride in the park
 */
export function createVeins({ middle, face }) {
  const rows = PIECES * ROWS;
  const data = new Float32Array(PETALS * (rows * COLUMNS + rows + BRANCHES.length * 4) * 6 * CORNER);
  let used = 0;
  const poses = Array.from({ length: PIECES }, () => ({ x: 0, y: 0, height: 0, turn: 0, pitch: 0 }));
  /** The line up the inside of a petal: how far from the middle and how high, for each row. */
  const radius = new Float64Array(rows + 1);
  const height = new Float64Array(rows + 1);
  const corners = [0, 1, 2, 3].map(() => [0, 0, 0]);
  const colour = [0, 0, 0];
  const motes = [];
  const turned = (face / 4) * TAU;
  let dim = 0;

  /** A corner at this angle round the flower (0 to +y), this far from its middle, into `out`. */
  function place(out, angle, r, h) {
    const way = angle + turned;
    out[0] = middle[0] + Math.sin(way) * r;
    out[1] = h;
    out[2] = middle[1] + Math.cos(way) * r;
    return out;
  }

  function quad(normal) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      data.set(corners[i], used);
      data.fill(0, used + 3, used + 6);
      data.set(colour, used + 6);
      data.set(normal, used + 9);
      used += CORNER;
    }
  }

  /** The inner line of petal `i`, which is `open` of the way. */
  function line(i, open, twist) {
    // As petal 2 stands: an inner one that is neither beside the bridge nor in front, so that all lie alike.
    const pose = petalPose(2, open, poses, twist);
    for (let p = 0; p < PIECES; p++) {
      const lean = pose[p].pitch * TAU;
      const long = pieceLength(p, 0) / ROWS;
      for (let s = 0; s <= ROWS; s++) {
        const k = p * ROWS + s;
        radius[k] = Math.max(0, Math.hypot(pose[p].x, pose[p].y) + Math.sin(lean) * long * s - DEEP);
        height[k] = pose[p].height + Math.cos(lean) * long * s - DEEP * 0.5;
      }
    }
    return (poses[0].turn - turned / TAU) * TAU + ((i - 2) / PETALS) * TAU;
  }

  /** A strip of vein from row `k` to the next, at `a` and `b` radians beside the middle, so wide at each end. */
  function strip(way, k, a, b, wideA, wideB, normal) {
    const [r0, r1] = [Math.max(0, radius[k] - RAISED), Math.max(0, radius[k + 1] - RAISED)];
    const [w0, w1] = [wideA / Math.max(0.12, r0) / 2, wideB / Math.max(0.12, r1) / 2];
    place(corners[0], way + a - w0, r0, height[k]);
    place(corners[1], way + a + w0, r0, height[k]);
    place(corners[2], way + b + w1, r1, height[k + 1]);
    place(corners[3], way + b - w1, r1, height[k + 1]);
    quad(normal);
  }

  /** @param {number} i petal @param {number} way its middle @param {number} span half of the angle it has @param {any} o */
  function petal(i, way, span, o, beat) {
    for (let k = 0; k < rows; k++) {
      const at = (k + 0.5) / rows;
      for (let c = 0; c < COLUMNS; c++) {
        const [a, b] = [-span + (2 * span * c) / COLUMNS, -span + (2 * span * (c + 1)) / COLUMNS];
        place(corners[0], way + a, radius[k], height[k]);
        place(corners[1], way + b, radius[k], height[k]);
        place(corners[2], way + b, radius[k + 1], height[k + 1]);
        place(corners[3], way + a, radius[k + 1], height[k + 1]);
        shade(at, colour);
        // the middle of a petal is a little lighter than its edges, so that one sees the ten of them
        const rib = c === 1 ? 1.14 : 1;
        for (let n = 0; n < 3; n++) colour[n] *= rib;
        quad(FLAT);
      }
    }
    const light = (k) => {
      const lit = veinLit(i, Math.floor(k / ROWS), o.veins);
      const at = k / rows;
      for (let n = 0; n < 3; n++) colour[n] = lit ? mix(LIT_LOW[n], LIT_HIGH[n], at) * beat : DARK_VEIN[n] * (1 - at * 0.45);
      return lit ? SHINES : FLAT;
    };
    // A vein grows thin with the part of the petal that is left: it never hangs beside it in the open.
    const room = clamp((span * PETALS) / Math.PI);
    if (room < 0.2) return;
    const wide = (k) => 0.05 * (1 - (k / rows) * 0.8) * room;
    for (let k = 0; k < rows; k++) strip(way, k, 0, 0, wide(k), wide(k + 1), light(k));
    for (const [from, side] of BRANCHES) {
      for (let n = 0; n < 4 && from + n < rows; n++) {
        const k = from + n;
        const out = (m) => side * span * 0.86 * Math.sin((m / 4) * (Math.PI / 2));
        strip(way, k, out(n), out(n + 1), wide(k) * 0.55, wide(k + 1) * 0.45, light(k));
      }
    }
  }

  /** A soft round light with a bright grain in it. */
  function mote(x, h, y, size, warm, much) {
    motes.push(x, h, y, -(ROUND + size * 3.2), 1, warm, warm * 0.55 + 0.2, 0.42 * much);
    motes.push(x, h, y, -(ROUND + size), 1, 0.97, 0.82, much);
  }

  /** Pollen that hangs in the bud and drifts up. */
  function pollen(o, seconds) {
    const much = clamp((o.u - 6) / 3) * clamp((15 - o.u) / 3);
    if (much <= 0) return;
    for (let i = 0; i < 28; i++) {
      const own = (i * 0.618034) % 1;
      const other = (i * 0.381966 + 0.37) % 1;
      const way = i * 2.39996 + seconds * 0.05 * (i % 2 ? 1 : -1);
      const r = 0.25 + 1.05 * Math.sqrt(other);
      const h = 1.75 + 0.95 * ((own + seconds * 0.025) % 1) * (1 - other * 0.5);
      mote(middle[0] + Math.sin(way) * r, h, middle[1] + Math.cos(way) * r, 0.55 + 0.6 * own, 0.82, much * 0.8);
    }
  }

  return {
    data,
    motes,
    /** How many corners of `data` are of this frame. */
    get corners() { return used / CORNER; },
    /** How shut the bud is, 0 to 1: so much of the day's light stays outside. */
    get dim() { return dim; },
    /**
     * @param {number} u seconds into the show @param {number} t the tick @param {boolean} eve whether she closes
     * @param {boolean} calm @param {import('./record.js').Recorder} recorder where the fireflies of this frame are
     */
    frame(u, t, eve, calm, recorder) {
      used = 0;
      dim = 0;
      motes.length = 0;
      const o = flowerAt(u, t, eve, calm);
      const into = (((u - FIRST_NOTE) / BEAT) % 1 + 1) % 1;
      const beat = calm ? 0.9 : 0.78 + 0.22 * Math.exp(-4 * into);
      if (eve && u >= 0) {
        for (let i = 0; i < PETALS; i++) {
          const have = 1 - clamp(o.open[i] / SHUT);
          if (have <= 0.02) continue;
          dim += have / PETALS;
          const way = line(i, o.open[i], o.twist);
          // a hair more than its share, so that no sky shows between two that are both shut
          petal(i, way, (Math.PI / PETALS) * 1.02 * have, o, beat);
        }
        pollen(o, calm ? 0 : u);
      }
      const { calls, count } = recorder.live;
      for (let c = 0; c < count; c++) {
        const call = calls[c];
        for (let i = 0; i < call.count; i++) {
          const part = call.parts[i];
          if (part.model === FLY) mote(call.x + part.x, part.height, call.y + part.y, 1.5, 0.9, 1);
        }
      }
    },
  };
}

/** The park's firefly is a square of a few pixels; from a seat it is a light. */
export const FLY = 'moonflower-fly';
/** Added to the size of a soft light that is round, not flat on the ground (shaders.js). */
export const ROUND = 1000;
