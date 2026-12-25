/**
 * @file Pip dressed for a feast, in the ride: at one with hats the hat of the feast on the crown of his head, between
 * his ears, which lean out to make room; at one with lanterns, where nobody wears anything on their head, two red
 * ribbons with golden ends from the knot of his scarf, down his back.
 */
import { themeOf } from '../../core/park/index.js';
import { landRow, THEMES } from '../../shared/themes/index.js';
import { WARM_BIT } from './who.js';

/**
 * On his head, in the numbers of his shape: how high, how far ahead, how far tipped forward, how large, and how tall
 * against that. A small round hat on the crown, a little before and between his ears.
 */
export const HAT = Object.freeze({ up: 0.505, ahead: 0.06, tip: 0.12, size: 0.62, tall: 1 });
/**
 * Room for it between his ears: how far they lean out, in radians, and where they stand on his head. The second of his
 * pieces for them is the one on the side of +x.
 */
export const EARS = Object.freeze({ lean: 0.4, aside: 0.069, up: 0.465, pieces: /** @type {const} */ ([[2, 1], [3, -1]]) });
/**
 * The ribbons down his back, in the numbers of his shape, from the knot: how high, how far behind his middle (just
 * clear of his fur, whichever way they move: they only lift away from it) and how far each lies from the middle. The
 * last step of each is golden.
 */
export const RIBBONS = Object.freeze({
  way: /** @type {const} */ ([[0.348, -0.087, 0.012], [0.326, -0.095, 0.024], [0.302, -0.103, 0.034], [0.28, -0.114, 0.042], [0.262, -0.122, 0.047]]),
  wide: 0.028,
  lift: 0.035,
  red: /** @type {const} */ ([0.95, 0.2, 0.17]),
  gold: /** @type {const} */ ([1, 0.79, 0.23]),
});
/** Two ribbons of so many steps, each step two triangles of twelve numbers a corner (rails: `lines.js`). */
const STEPS = RIBBONS.way.length - 1;
const CORNER = 12;

/** `out` = `a` after `b`. Matrices of three rows of four: x, height, ahead. */
function times(a, b, out) {
  for (let r = 0; r < 3; r++) {
    const [p, q, s, t] = [a[r * 4], a[r * 4 + 1], a[r * 4 + 2], a[r * 4 + 3]];
    for (let k = 0; k < 4; k++) out[r * 4 + k] = p * b[k] + q * b[4 + k] + s * b[8 + k] + (k === 3 ? t : 0);
  }
  return out;
}

/** `out` = the way back through `m`, which turns, moves and is as large every way. */
function inverse(m, out) {
  const large = m[0] ** 2 + m[4] ** 2 + m[8] ** 2;
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) out[r * 4 + k] = m[k * 4 + r] / large;
    out[r * 4 + 3] = -(m[r] * m[3] + m[4 + r] * m[7] + m[8 + r] * m[11]) / large;
  }
  return out;
}

const lean = new Float32Array(12);
const undone = new Float32Array(12);
const leant = new Float32Array(12);
const inHead = new Float32Array(12);

/** Leans both ears of a posed Pip out to the sides, each about where it stands on his head. @param {Float32Array} poses */
export function splay(poses) {
  const head = poses.subarray(12, 24);
  inverse(head, undone);
  for (const [piece, side] of EARS.pieces) {
    const c = Math.cos(EARS.lean);
    const s = Math.sin(EARS.lean) * side;
    const x = EARS.aside * side;
    lean.set([c, s, 0, x - c * x - s * EARS.up, -s, c, 0, EARS.up + s * x - c * EARS.up, 0, 0, 1, 0]);
    const ear = poses.subarray(piece * 12, piece * 12 + 12);
    // Out of where his head is, into the numbers of his shape, leant out there, and back.
    times(undone, ear, inHead);
    times(lean, inHead, leant);
    times(head, leant, ear);
  }
}

/**
 * `out` = `on` after: made `size` as large and `tall` times as tall as that, tipped forward by `tip`, and put `up` and
 * `ahead`. Matrices of three rows of four: x, height, ahead. @param {ArrayLike<number>} on
 */
export function set(on, { up, ahead, size, tip, tall }, out) {
  const c = Math.cos(tip) * size;
  const s = Math.sin(tip) * size;
  const local = [size, 0, 0, 0, 0, c * tall, -s, up, 0, s * tall, c, ahead];
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 4; k++) {
      out[r * 4 + k] = on[r * 4] * local[k] + on[r * 4 + 1] * local[4 + k] + on[r * 4 + 2] * local[8 + k] + (k === 3 ? on[r * 4 + 3] : 0);
    }
  }
  return out;
}

/**
 * The triangles of the two ribbons behind him into `into`: `body` is his body as posed, `flutter` how much the wind
 * takes them, 0 to 1, `seconds` the time and `night` how dark it is, 0 to 1.
 * @param {ArrayLike<number>} body three rows of four @param {Float32Array} into
 */
export function ribbons(body, flutter, seconds, into, night = 0) {
  const at = (x, h, y) => [0, 1, 2].map((r) => body[r * 4] * x + body[r * 4 + 1] * h + body[r * 4 + 2] * y + body[r * 4 + 3]);
  // Lit as what looks up and back: straight back they would be in their own shade.
  const long = Math.hypot(body[1] - body[2], body[5] - body[6], body[9] - body[10]);
  // At night they are in the same lamp's light as his fur: a face this short is drawn as it is, with no halo (shaders.js).
  const lamp = night > 0.35;
  const facing = lamp ? [0, 0.3, 0] : [(body[1] - body[2]) / long, (body[5] - body[6]) / long, (body[9] - body[10]) / long];
  let n = 0;
  const corner = (p, colour) => {
    into.set([p[0], p[1], p[2], 0, 0, 0, colour[0], colour[1], colour[2], facing[0], facing[1], facing[2]], n);
    n += CORNER;
  };
  for (const side of [-1, 1]) {
    const ends = RIBBONS.way.map(([h, y, aside], k) => {
      const free = (flutter * k) / STEPS;
      const x = side * aside + free * 0.01 * Math.sin(seconds * 9 + side);
      const back = y - free * RIBBONS.lift * (0.6 + 0.4 * Math.sin(seconds * 13 + side * 2 + k));
      return [at(x - RIBBONS.wide / 2, h, back), at(x + RIBBONS.wide / 2, h, back)];
    });
    for (let k = 0; k < STEPS; k++) {
      let colour = k === STEPS - 1 ? RIBBONS.gold : RIBBONS.red;
      if (lamp) colour = colour.map((v, i) => v * [0.94, 0.85, 0.72][i]);
      const [[a, b], [c, d]] = [ends[k], ends[k + 1]];
      for (const p of [a, b, d, a, d, c]) corner(p, colour);
    }
  }
}

/**
 * @param {{ park: any, world: any }} on the ride
 * @param {Record<string, any>} stay where the child got on, a ride or `{ tile }`: its feast is the one he dresses for
 */
export function createPipWear({ park, world }, stay) {
  const name = themeOf(park.world, park.state, stay);
  const theme = name ? THEMES[name] : null;
  if (!theme) return null;
  const hat = theme.wear === 'hat';
  const model = `${name}-pip`;
  const paint = landRow(Object.keys(THEMES).indexOf(name) + 1);
  const matrices = new Float32Array(12);
  // The park view need not have shown him dressed: the shape is asked for here.
  if (hat) world.recorder.painter.id(model, 'e');
  const corners = 2 * STEPS * 6;
  const own = hat ? null : { corners, data: new Float32Array(corners * CORNER), motes: new Float32Array(0) };

  return {
    model: hat ? model : null,
    /** What the ride draws of its own for him (own.js), or null. */
    own,
    /**
     * After he is posed, in the same frame. @param {any} gather @param {Float32Array} poses of Pip's figure
     * @param {number} flutter how much the wind takes what is loose, 0 to 1 @param {number} seconds
     */
    add(gather, poses, flutter, seconds) {
      if (own) {
        ribbons(poses.subarray(0, 12), flutter, seconds, own.data, /** @type {any} */ (world.recorder.frame.light)?.night);
        return;
      }
      const entry = world.shapes.find(model, 'e');
      if (!entry) return;
      // The hat takes its place between his ears: the pose is drawn after this.
      splay(poses);
      set(poses.subarray(12, 24), HAT, matrices);
      const one = gather.moving.next();
      Object.assign(one, { entry, x: matrices[3], h: matrices[7], y: matrices[11], paint, how: WARM_BIT, poses: 1, matrices, model });
    },
  };
}
