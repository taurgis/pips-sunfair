/**
 * @file The numbers of the visitors' pictures in the painter. Which picture has which name is in looks.js (package
 * V1). The animals that do not have its form yet keep the four walking pictures of the first pixel park.
 */
import { ANIMALS } from '../../shared/animals.js';
import { inSeat, onFoot } from './looks.js';

export const HATS = 3;

/**
 * The pictures of the sketch's walk are shown in this order, so that the foot on the ground goes backwards under the
 * body. In the other order they walk like on the moon.
 */
export const ORDER = Object.freeze([0, 3, 2, 1]);
/** Tiles that one walk of four pictures covers. */
export const STRIDE = 0.39;

/** Which of the ways of the sketch's pictures (0 to +x, 1 to -x, 2 to +y, 3 to -y) for a quarter of a turn. */
const WALKS = [0, 2, 1, 3];

/** The quarter that a `Whereabouts.turn` looks to: +x, +y, -x, -y. */
export const quarterOf = (turn) => Math.round(turn * 4) & 3;
/** From the turn of the models (0 looks to +y, 0.25 to +x) to that of a `Whereabouts`. */
export const fromModel = (turn) => (1.25 - turn) % 1;

/** The step of the sketch's walk that shows after `far` tiles. */
export const stepAt = (far) => ORDER[(((far / STRIDE) % 1) * 4) | 0];

/**
 * @typedef {{
 *   walk: number[][]|null, stand: number[], sad: number, cheer: number, sit: number[], straddle: number[]
 * }} Frames  by quarter of a turn; `walk` then by step; `sit` and `straddle` by eighth and sixteenth of the models' turn
 */

/** @param {import('../../contracts.js').Painter} painter */
export function createFrames(painter) {
  let made = null;

  /** @returns {Frames} */
  function of(animal, look) {
    const id = (name) => painter.id(animal, name);
    const sketch = id(`${look}.0.0.0`) || id(`${look}.0.0`);
    const stand = [0, 0.25, 0.5, 0.75].map((turn) => id(onFoot(animal, look, turn)));
    const walk = sketch ? WALKS.map((way) => [0, 1, 2, 3].map((step) => id(`${look}.${way}.${step}`))) : null;
    // The sketch has a picture to stand to +x and to +y only; to the other two ways the first step of the walk does.
    if (walk) for (const quarter of [2, 3]) stand[quarter] = walk[quarter][0];
    const sit = Array.from({ length: 8 }, (_, n) => id(inSeat(animal, look, 'sit', n / 8)));
    const straddle = Array.from({ length: 16 }, (_, n) => id(inSeat(animal, look, 'straddle', n / 16)));
    return {
      walk, stand, sit, straddle,
      sad: walk ? id(`${look}.sad`) : 0,
      cheer: walk ? id(`${look}.cheer`) : 0,
    };
  }

  return {
    /** All animals and looks, or null while the sheets are not there. */
    get all() {
      if (!made && painter.has('visitors')) {
        made = ANIMALS.flatMap((animal) => Array.from({ length: HATS }, (_, look) => of(animal, look)));
      }
      return made;
    },
  };
}
