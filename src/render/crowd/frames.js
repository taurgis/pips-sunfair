/**
 * @file The numbers of the visitors' pictures in the painter. Which picture has which name is in looks.js (package V1).
 * What is asked for often, walking and sitting, is looked up once; a posture is asked of looks.js as it comes.
 */
import { ORDER as GUESTS } from '../../core/wishes/index.js';
import { ANIMALS } from '../../shared/animals.js';
import { WALK, inSeat, onFoot, walking } from './looks.js';

export const HATS = 3;

/** The place in `createFrames(…).all` of the guest of this name, after all kinds with all their looks. */
export const guestKind = (name) => ANIMALS.length * HATS + GUESTS.indexOf(name);

/** The quarter that a `Whereabouts.turn` looks to: +x, +y, -x, -y. */
export const quarterOf = (turn) => Math.round(turn * 4) & 3;
/** From the turn of the models (0 looks to +y, 0.25 to +x) to that of a `Whereabouts`. */
export const fromModel = (turn) => (1.25 - turn) % 1;

/**
 * @typedef {{
 *   animal: import('../../contracts.js').Animal, look: number, stride: number, walk: number[][]|null,
 *   stand: number[], sit: number[], straddle: number[]
 * }} Frames  `stand` by quarter of a turn; `walk` by quarter and then by the part of `stride` that is covered, null
 * for a kind without pictures of walking; `sit` and `straddle` by eighth and sixteenth of the models' turn
 */

/** The walking picture after `far` tiles to the quarter `quarter`. */
export function stepOf(set, quarter, far) {
  const steps = set.walk[quarter];
  return steps[Math.round((far / set.stride) * steps.length) % steps.length];
}

/** @param {import('../../contracts.js').Painter} painter */
export function createFrames(painter) {
  let made = null;

  /** @returns {Frames} */
  function of(animal, look) {
    const id = (name) => painter.id(animal, name);
    const gait = WALK[animal];
    const walk = gait ? [0, 0.25, 0.5, 0.75].map((turn) => Array.from({ length: gait.frames },
      (_, k) => id(walking(animal, look, turn, (k * gait.stride) / gait.frames)))) : null;
    return {
      animal, look, walk, stride: gait?.stride ?? 0,
      stand: [0, 0.25, 0.5, 0.75].map((turn) => id(onFoot(animal, look, turn))),
      sit: Array.from({ length: 8 }, (_, n) => id(inSeat(animal, look, 'sit', n / 8))),
      straddle: Array.from({ length: 16 }, (_, n) => id(inSeat(animal, look, 'straddle', n / 16))),
    };
  }

  return {
    /** All animals and looks, or null while the sheets are not there. */
    get all() {
      if (!made && painter.has('visitors')) {
        made = ANIMALS.flatMap((animal) => Array.from({ length: HATS }, (_, look) => of(animal, look)));
        /* Each regular guest is a model of its own, with one look. */
        made.push(...GUESTS.map((name) => of(/** @type {any} */ (`guest-${name}`), 0)));
      }
      return made;
    },
  };
}
