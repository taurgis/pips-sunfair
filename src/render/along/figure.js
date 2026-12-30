/**
 * @file Pip's body from his shape: eight stiff pieces (art/models/pip.js, `friend`) that turn about joints found in the
 * shape itself, each giving a matrix from the shape to the park. Pure numbers.
 */

/**
 * His front paws stand on the bar and stay there, whatever his body does: each leg turns about its shoulder to where its
 * paw is. This much shorter or longer than it is a leg may become for that, and no more: a leg drawn out looks wrong.
 */
const LEG = Object.freeze({ least: 0.86, most: 1.16 });
/** So high over the bar the paw on the child's side comes when it pats, in tiles. */
const PAT = 0.075;

/** The pieces by their part number. */
const PIECE = Object.freeze({ body: 0, head: 1, earL: 2, earR: 3, pawL: 4, pawR: 5, mouth: 6, lids: 7 });
export const PIECES = 8;

/**
 * The box round each piece, from the finest size of the shape: 12 bytes a point, x, height, y in 2000ths, then the part.
 * @param {{ data: Uint8Array, lods: number[][] }} entry
 * @returns {{ min: number[], max: number[] }[]}
 */
export function boxesOf(entry) {
  const [at, count] = entry.lods[0];
  const view = new DataView(entry.data.buffer, entry.data.byteOffset + at, count * 12);
  const boxes = Array.from({ length: PIECES }, () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }));
  for (let i = 0; i < count; i++) {
    const box = boxes[view.getUint8(i * 12 + 6)];
    if (!box) continue;
    for (let k = 0; k < 3; k++) {
      const v = view.getInt16(i * 12 + k * 2, true) / 2000;
      box.min[k] = Math.min(box.min[k], v);
      box.max[k] = Math.max(box.max[k], v);
    }
  }
  return boxes;
}

const middle = (box, k) => (Number.isFinite(box.min[k]) ? (box.min[k] + box.max[k]) / 2 : 0);
const low = (box, k) => (Number.isFinite(box.min[k]) ? box.min[k] : 0);
const high = (box, k) => (Number.isFinite(box.max[k]) ? box.max[k] : 0);

/** A matrix of three rows of four: x, height, y. */
const matrix = () => new Float32Array(12);

/** `out` = `a` after `b`. */
export function after(a, b, out) {
  for (let r = 0; r < 3; r++) {
    const [p, q, s, t] = [a[r * 4], a[r * 4 + 1], a[r * 4 + 2], a[r * 4 + 3]];
    for (let c = 0; c < 4; c++) out[r * 4 + c] = p * b[c] + q * b[4 + c] + s * b[8 + c] + (c === 3 ? t : 0);
  }
  return out;
}

/**
 * Turn (to the left, about the upright), then pitch (forward for what is above the joint), then roll, about a joint, and
 * moved by `move`.
 */
export function about(joint, turn, pitch, roll, out, scale = 1, move = [0, 0, 0]) {
  const ct = Math.cos(turn), st = Math.sin(turn);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  out[0] = ct * cr + st * sp * sr;
  out[1] = -ct * sr + st * sp * cr;
  out[2] = st * cp;
  out[4] = cp * sr;
  out[5] = cp * cr;
  out[6] = -sp;
  out[8] = -st * cr + ct * sp * sr;
  out[9] = st * sr + ct * sp * cr;
  out[10] = ct * cp;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) out[r * 4 + c] *= scale;
    out[r * 4 + 3] = joint[r] + move[r] - (out[r * 4] * joint[0] + out[r * 4 + 1] * joint[1] + out[r * 4 + 2] * joint[2]);
  }
  return out;
}

/** `out` = the shortest turn that takes the way `a` to the way `b`, longer or shorter with it, about a joint. */
function reach(joint, a, b, out) {
  const la = Math.hypot(...a), lb = Math.hypot(...b);
  const [x, y, z] = a.map((v) => v / la);
  const [p, q, r] = b.map((v) => v / lb);
  const [u, v, w] = [y * r - z * q, z * p - x * r, x * q - y * p];
  const c = x * p + y * q + z * r;
  const k = 1 / (1 + Math.max(-0.99, c));
  const size = Math.min(LEG.most, Math.max(LEG.least, lb / la));
  const turn = [c + u * u * k, u * v * k - w, u * w * k + v, u * v * k + w, c + v * v * k, v * w * k - u, u * w * k - v, v * w * k + u, c + w * w * k];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) out[i * 4 + j] = turn[i * 3 + j] * size;
    out[i * 4 + 3] = joint[i] - (out[i * 4] * joint[0] + out[i * 4 + 1] * joint[1] + out[i * 4 + 2] * joint[2]);
  }
  return out;
}

/** @param {ReturnType<typeof boxesOf>} boxes */
export function createFigure(boxes) {
  const { body, head, earL, earR, pawL, pawR, mouth, lids } = PIECE;
  const joint = (piece, x, h, y) => [x(boxes[piece], 0), h(boxes[piece], 1), y(boxes[piece], 2)];
  const joints = [
    joint(body, middle, low, middle),
    joint(head, middle, low, middle),
    joint(earL, middle, low, middle),
    joint(earR, middle, low, middle),
    joint(pawL, middle, high, low),
    joint(pawR, middle, high, low),
    joint(mouth, middle, high, low),
    joint(lids, middle, middle, middle),
  ];
  /** Where the end of each front leg is, on the bar. */
  const ends = [pawL, pawR].map((piece) => [middle(boxes[piece], 0), low(boxes[piece], 1), high(boxes[piece], 2)]);
  const own = matrix();
  const bodyIs = matrix();
  const bodyIn = matrix();
  const headIn = matrix();
  /** Which of the two paws is on the side of the child, who sits to his right (model x below 0). */
  const right = middle(boxes[pawR], 0) < middle(boxes[pawL], 0) ? pawR : pawL;

  return {
    /**
     * @param {import('./pip.js').Moment} now
     * @param {Float32Array} car from the shape's space to the park, three rows of four
     * @param {number} seconds for the breath
     * @param {Float32Array} out `PIECES * 12`
     */
    pose(now, car, seconds, out) {
      const rows = (piece) => out.subarray(piece * 12, piece * 12 + 12);
      const breath = Math.sin(seconds * 2.1) * 0.006;
      about(joints[body], now.body, now.lean, -now.roll, bodyIs, 1, [0, breath + now.up, 0]);
      after(car, bodyIs, bodyIn);
      rows(body).set(bodyIn);
      about(joints[head], now.turn, now.nod - now.lean * 0.6, now.tilt - now.roll * 0.5, own, 1, [0, now.lean * 0.05, 0]);
      after(bodyIn, own, headIn);
      rows(head).set(headIn);
      const flap = now.ears * (0.1 * Math.sin(seconds * 19) + 0.05 * Math.sin(seconds * 31));
      for (const ear of [earL, earR]) {
        const side = joints[ear][0] < joints[head][0] ? -1 : 1;
        after(headIn, about(joints[ear], 0, -now.ears * 1.1 + flap, -side * now.out * 0.75, own), rows(ear));
      }
      // His mouth is shut until he calls out: the open shape is only there then.
      after(headIn, about(joints[mouth], 0, now.mouth * 0.5, 0, own, Math.min(1, now.mouth * 1.6)), rows(mouth));
      // The lids are only there while he blinks.
      after(headIn, about(joints[lids], 0, 0, 0, own, now.lids ? 1 : 0), rows(lids));
      for (const [n, paw] of [pawL, pawR].entries()) {
        const joint = joints[paw];
        const lift = paw === right ? now.pat * PAT : 0;
        // Where the paw stands, seen from his body: back through a turn is its rows for its columns.
        const from = [ends[n][0] - bodyIs[3], ends[n][1] + lift - bodyIs[7], ends[n][2] - bodyIs[11]];
        const to = [0, 1, 2].map((k) => from[0] * bodyIs[k] + from[1] * bodyIs[4 + k] + from[2] * bodyIs[8 + k] - joint[k]);
        after(bodyIn, reach(joint, ends[n].map((v, k) => v - joint[k]), to, own), rows(paw));
      }
      return out;
    },
  };
}
