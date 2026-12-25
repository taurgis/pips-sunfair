/**
 * @file The eyes in the park train (docs/rides/park-train.md, "Riding along"): on the back bench of the first basket,
 * on the side that looks into the park, half sideways there, with Pip on the bench ahead. Pure.
 */
import { BENCH, trainAt } from '../../core/train/index.js';
import { TRAIN } from '../trains/numbers.js';
import { RAIL, place, unitAt } from '../trains/way.js';
import { SECONDS_A_TICK } from './carried.js';
import { sampled } from './sampled.js';

/**
 * So high above the bench are the eyes, and so far behind the middle of the seat, in tiles. Across they lean in to the
 * middle of the basket: from the outer end of the bench Pip stood at the very edge of the picture.
 */
const EYES = Object.freeze({ up: 0.52, back: 0.26 });
/** Never further back in the basket than this: behind it comes the next one. */
const REAR = -0.45;
/**
 * A train takes its bends faster than an eye likes to turn. The look only turns round here, so it may have all of the 45
 * degrees a second, and it is spread over a short time: else Pip is left out of the picture in a bend.
 */
const LOOK = Object.freeze({ soft: 0.5, turn: (44 * Math.PI) / 180 });
/** So far the look turns in to the park, radians; less on a screen that stands upright, so that Pip stays in it. */
const INWARD = 0.62;
const UPRIGHT = 0.4;
/** On an upright screen Pip would take more than a quarter of the picture: from so much higher, looking so much less down. */
const TALL = Object.freeze({ up: 0.09, pitch: 0.07 });

/**
 * Which side of the train looks into the park over most of this way: 1 the left, -1 the right.
 * @param {(t: number) => import('../../core/train/run.js').TrainAt|null} at
 */
function sideOf(line, at, from, to) {
  let x = 0;
  let y = 0;
  for (let i = 0; i < line.n; i++) {
    x += line.x[i] / line.n;
    y += line.y[i] / line.n;
  }
  const unit = { x: 0, y: 0, dx: 1, dy: 0, s: 0 };
  let sum = 0;
  for (let k = 0; k <= 40; k++) {
    const now = at(from + ((to - from) * k) / 40);
    if (!now) continue;
    unitAt(line, now.head, 1, unit);
    const dx = x - unit.x;
    const dy = y - unit.y;
    sum += (dx * unit.dy - dy * unit.dx) / (Math.hypot(dx, dy) || 1);
  }
  return sum >= 0 ? 1 : -1;
}

/**
 * @param {{
 *   rails: NonNullable<ReturnType<typeof import('../../core/train/index.js').readTrain>>, day: import('../../contracts.js').TrainDay,
 *   from: number, to: number
 * }} on the ticks between which the child rides
 */
export function createTrainSeat({ rails, day, from, to }) {
  const out = /** @type {any} */ ({});
  const at = (t) => trainAt(rails, day, t, out);
  const side = sideOf(rails.line, at, from, to);
  /** The child's bench place and Pip's, in the first basket (core/train/constants.js). */
  const seats = Object.freeze(side > 0 ? { child: 2, pip: 0 } : { child: 3, pip: 1 });
  const unit = { x: 0, y: 0, dx: 1, dy: 0, s: 0 };
  const spot = { x: 0, y: 0 };
  const ahead = BENCH[seats.child][1];
  const floor = RAIL + TRAIN.basket.bench;

  const way = sampled((to - from) * SECONDS_A_TICK, (sec, look) => {
    unitAt(rails.line, at(from + sec / SECONDS_A_TICK).head, 1, unit);
    place(unit, 0, Math.max(REAR, ahead - EYES.back), spot);
    look.x = spot.x;
    look.y = spot.y;
    look.h = floor + EYES.up;
    look.yaw = Math.atan2(unit.dx, unit.dy);
    look.pitch = -0.14;
    return look;
  }, LOOK);

  /** Where seat `n` of the first basket is at `sec`, and the way the basket looks, radians. */
  function seatAt(n, sec, into) {
    const now = at(from + Math.min(sec, way.seconds) / SECONDS_A_TICK);
    unitAt(rails.line, now.head, 1, unit);
    place(unit, BENCH[n][0], BENCH[n][1], into);
    into.h = floor;
    into.heading = Math.atan2(unit.dx, unit.dy);
    return into;
  }

  return {
    seconds: way.seconds,
    side,
    seats,
    seatAt,
    /** @param {number} sec @param {any} into @param {number} [tall] how much the screen stands upright, 0 to 1 */
    eye(sec, into, tall = 0) {
      way.eye(sec, into);
      into.yaw += side * (INWARD - (INWARD - UPRIGHT) * tall);
      into.h += TALL.up * tall;
      into.pitch += TALL.pitch * tall;
      return into;
    },
  };
}
