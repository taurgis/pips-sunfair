/**
 * @file Pip's body from his shape: eight stiff pieces (art/models/pip.js, `friend`) that turn about joints found in the
 * shape itself, each giving a matrix from the shape to the park. Pure numbers.
 */

/**
 * Where his arm is when it is all the way up: out to the far side from the child, who sits behind him and to his right,
 * so that the whole arm shows with sky round it. Only that one goes up. Straight up, both stood behind his head like two
 * horns, and the near one lay along his muzzle from where the child looks and made a long black snout of it.
 */
const RAISED = Object.freeze({ pitch: -0.5, roll: 2.2 });
/** A raised arm stretches: at its own length the paw would not come above his ears. */
const STRETCH = 0.25;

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
function after(a, b, out) {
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
function about(joint, turn, pitch, roll, out, scale = 1, move = [0, 0, 0]) {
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
  const own = matrix();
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
      about(joints[body], now.body, now.lean, -now.roll, own, 1, [0, breath + now.wave * 0.04 + now.up, 0]);
      after(car, own, bodyIn);
      rows(body).set(bodyIn);
      about(joints[head], now.turn, now.nod - now.lean * 0.6, now.tilt - now.roll * 0.5, own, 1, [0, now.lean * 0.05, 0]);
      after(bodyIn, own, headIn);
      rows(head).set(headIn);
      const flap = now.ears * (0.1 * Math.sin(seconds * 19) + 0.05 * Math.sin(seconds * 31));
      for (const ear of [earL, earR]) after(headIn, about(joints[ear], 0, -now.ears * 1.1 + flap, 0, own), rows(ear));
      // His mouth is shut until he calls out: the open shape is only there then.
      after(headIn, about(joints[mouth], 0, now.mouth * 0.5, 0, own, Math.min(1, now.mouth * 1.6)), rows(mouth));
      // The lids are only there while he blinks.
      after(headIn, about(joints[lids], 0, 0, 0, own, now.lids ? 1 : 0), rows(lids));
      for (const paw of [pawL, pawR]) {
        const side = middle(boxes[paw], 0) < 0 ? -1 : 1;
        // The paw on the child's side stays on the bar.
        const free = paw !== right;
        const up = free ? Math.max(now.paws, now.wave) : 0;
        const swing = free ? now.wave * Math.sin(seconds * 11) * 0.35 : 0;
        const pitch = up * RAISED.pitch + now.tremble * now.paws;
        after(bodyIn, about(joints[paw], 0, pitch, side * (up * RAISED.roll + swing), own, 1 + up * STRETCH), rows(paw));
      }
      return out;
    },
  };
}
