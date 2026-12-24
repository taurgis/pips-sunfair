/**
 * @file His flag, drawn live from the shapes of art/models/pip.js: a pole of two halves that slide into each other, and
 * the pennant. Under a rail the pole slides together and tips back, and the pennant swings down flat along his back.
 */

/** The top of his flag above the ground, in tiles, and with the flag down as low as it goes. */
export const TOP = 2.2;
const DOWN = 0.97;
/** A half of the pole (art/models/pip.js; a test reads both). */
export const POLE = 0.95;
/** Upright it leans back a little. */
const UPRIGHT = 0.12;
/** The pennant hangs with its middle so far under the top of the pole. */
const HANG = 0.3;
/** Coming down it tips out to the child's side too, so that the pole passes beside his tail. */
const SPREAD = 0.55;

/** For the way he looks: ahead, how far his pictures are turned, and how far the pennant is, broad side to the child. */
const AHEAD = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const TURNS = [0.25, 0, 0.75, 0.5];
const BROAD = [0.875, 0.375, 0.375, 0.875];
/** The side of him that the child sees, and the roll that tips the pole that way. */
export const BESIDE = [[0, 1], [1, 0], [0, 1], [1, 0]];
const ROLL = [1, -1, -1, 1];

const TAU = Math.PI * 2;

export function createFlag() {
  const parts = /** @type {import('../../contracts/picture.js').RidePart[]} */ (['pole-low', 'pole-high', 'cloth'].map((frame) => (
    { model: 'pip', frame, live: true, x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0 })));
  const [lower, upper, cloth] = parts;

  return {
    /**
     * The three parts from where he stands.
     * @param {number} way @param {readonly number[]} pivot so far ahead and so high the pole starts
     * @param {number} top how high its top may be
     */
    set(way, [along, up], top) {
      const high = Math.min(TOP, top);
      const down = Math.min(1, (TOP - high) / (TOP - DOWN));
      const full = (TOP - up) / Math.cos(UPRIGHT);
      const long = full + (POLE - full) * down;
      const out = SPREAD * Math.min(1, down * 2.2);
      const lean = Math.max(UPRIGHT, Math.acos(Math.min(1, (high - up) / (long * Math.cos(out)))));
      const [dx, dy] = AHEAD[way];
      const [nx, ny] = BESIDE[way];
      /** Puts a part so far up the pole. */
      const at = (part, far) => {
        const back = along - far * Math.cos(out) * Math.sin(lean);
        const beside = far * Math.sin(out);
        part.x = dx * back + nx * beside;
        part.y = dy * back + ny * beside;
        part.height = up + far * Math.cos(out) * Math.cos(lean);
      };
      at(lower, 0);
      at(upper, long - POLE);
      at(cloth, long - HANG);
      lower.turn = upper.turn = TURNS[way];
      lower.pitch = upper.pitch = -lean / TAU;
      lower.roll = upper.roll = (ROLL[way] * out) / TAU;
      // The short way round, from broad side to the child to lying forward along him.
      const round = ((TURNS[way] - BROAD[way] + 1.5) % 1) - 0.5;
      cloth.turn = BROAD[way] + round * down;
      cloth.roll = down / 4;
      return parts;
    },
  };
}
