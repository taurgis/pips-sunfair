/**
 * @file The eyes on a seat of a ride that carries its riders (`RideShow.carry`), such as the Moonflower and the Sun
 * Clock: where the seat is at every moment of the round, a little above and behind it, turned as the seat is. What a
 * child would look at is a matter of each ride (gazes.js). Pure.
 */
import { turnDir } from '../../shared/catalog/index.js';
import { swing } from '../rides/swing-boat.js';
import { sampledSteps } from './sampled.js';

const TAU = Math.PI * 2;
export const SECONDS_A_TICK = 0.6;
/**
 * So high above the seat are the eyes of the child, so far behind its middle, and so far aside, away from whoever sits
 * beside them, in tiles: close by, a neighbour filled a third of the picture, or half a face hung at its edge. In the
 * Sun Clock they sit up, to look over the heads opposite at the balcony.
 */
export const EYES = Object.freeze({
  moonflower: Object.freeze({ up: 0.52, back: 0.18, aside: 0.12 }),
  'sun-clock': Object.freeze({ up: 0.52, back: 0.12, aside: 0.09 }),
  /** In the swing boat they look past the one beside them on the narrow bench. Their head is up as the boat stands. */
  'swing-boat': Object.freeze({ up: 0.5, back: 0.02, aside: 0.08, tips: (k, calm) => swing(k, calm) }),
  /**
   * On a chair of the chair swing nobody is beside them. The chair leans out with the speed, and they with it. It
   * goes round faster than a head should turn by itself, so the look goes with the chair and only what the head does
   * on top of that is made soft.
   */
  'chair-swing': Object.freeze({ up: 0.52, back: 0.2, aside: 0, leans: true, turns: true }),
  /*
   * In a lily boat they stand up a little, above and behind the two in front, to see who those are and more of the
   * leaf. `ducks`: so much lower under an arch, for their head not to meet its deck.
   */
  'lily-boats': Object.freeze({ up: 0.8, back: 0.22, aside: 0, ducks: 0.32 }),
  /** Of any other ride that carries its riders, until it has its own. */
  any: Object.freeze({ up: 0.44, back: 0.1, aside: 0 }),
});

/**
 * A point [across, up, ahead] of a seat that leans, as far from the seat as it then is: [east, up, south]. In the
 * order of a part (`RidePart`): roll, pitch (turns), then the heading (radians).
 * @param {number[]} point @param {number} pitch @param {number} roll @param {number} heading
 */
function leaning([across, up, ahead], pitch, roll, heading) {
  const [r, p] = [roll * TAU, pitch * TAU];
  const x = across * Math.cos(r) - up * Math.sin(r);
  const rolled = across * Math.sin(r) + up * Math.cos(r);
  const z = rolled * Math.sin(p) + ahead * Math.cos(p);
  return [x * Math.cos(heading) + z * Math.sin(heading), rolled * Math.cos(p) - ahead * Math.sin(p), z * Math.cos(heading) - x * Math.sin(heading)];
}

/**
 * The ticks between which the ride moves in this round. `show.time` goes evenly from 0 to 1 between them, so two
 * moments in the middle say where it began and ends.
 * @param {import('../../contracts.js').RideShow} show @param {import('../../contracts.js').Round} round
 * @returns {[number, number]}
 */
export function movingIn(show, round) {
  const long = round.to - round.from;
  const a = round.from + long * 0.45;
  const b = round.from + long * 0.6;
  const ka = show.time(round, a);
  const whole = (b - a) / (show.time(round, b) - ka);
  return [a - ka * whole, a + (1 - ka) * whole];
}

/**
 * @param {{
 *   show: import('../../contracts.js').RideShow, middle: [number, number], face: number,
 *   round: import('../../contracts.js').Round, nth: number, seat: number, mate?: number, calm: boolean,
 *   gaze: import('./gazes.js').Gaze
 * }} on `middle`: of the ride in the park; `nth`: the place of the round in the day; `seat`: the child's; `mate`: one beside them
 */
export function createCarried(on) {
  const steps = carriedSteps(on);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/**
 * The same in steps.
 * @param {Parameters<typeof createCarried>[0]} on
 * @yields between two stretches of the way
 */
export function* carriedSteps({ show, middle, face, round, nth, seat, mate = -1, calm, gaze }) {
  const eyes = EYES[show.kind] ?? EYES.any;
  const [from, to] = movingIn(show, round);
  const beside = { x: 0, h: 0, y: 0 };
  const moment = { t: 0, k: 0, heading: 0, x: 0, h: 0, y: 0, calm, middle, face, mate: mate < 0 ? null : beside };

  const way = yield* sampledSteps((to - from) * SECONDS_A_TICK, (sec, look) => {
    const t = from + sec / SECONDS_A_TICK;
    const k = show.time(round, t);
    // The one beside them first: `carry` may hand out the same list each time.
    if (mate >= 0) {
      const other = show.carry(mate, k, t, nth, calm);
      const [ox, oy] = turnDir([other[0], other[1]], face);
      Object.assign(beside, { x: middle[0] + ox, h: other[2], y: middle[1] + oy });
    }
    const at = show.carry(seat, k, t, nth, calm);
    const [x, y] = turnDir([at[0], at[1]], face);
    const heading = (at[3] + face / 4) * TAU;
    // To which side of them the neighbour is; where the clock gives nobody to look at, they sit to the right of them.
    const right = mate >= 0 && (beside.x - middle[0] - x) * Math.cos(heading) > (beside.y - middle[1] - y) * Math.sin(heading);
    const aside = right ? -eyes.aside : eyes.aside;
    if (eyes.leans) {
      const [dx, high, dy] = leaning([aside, eyes.up, -eyes.back], at[5], at[6], heading);
      look.x = middle[0] + x + dx;
      look.y = middle[1] + y + dy;
      look.h = at[2] + high;
    } else {
      // Above the seat is up as the ride's floor stands: in a tipping boat that leans over with it.
      const tipped = eyes.tips ? eyes.tips(k, calm) * TAU : 0;
      const [ux, uy] = turnDir([-Math.sin(tipped) * eyes.up, 0], face);
      look.x = middle[0] + x + ux - Math.sin(heading) * eyes.back + Math.cos(heading) * aside;
      look.y = middle[1] + y + uy - Math.cos(heading) * eyes.back - Math.sin(heading) * aside;
      const down = eyes.ducks ? eyes.ducks * (show.under?.(look.x, look.y) ?? 0) : 0;
      look.h = at[2] + Math.cos(tipped) * eyes.up - down;
    }
    Object.assign(moment, { t, k, heading, x: look.x, h: look.h, y: look.y });
    gaze(moment, look);
    if (eyes.turns) look.yaw -= heading;
    return look;
  });
  if (!eyes.turns) return { from, to, ...way };
  const headingAt = (sec) => {
    const t = from + Math.max(0, Math.min(way.seconds, sec)) / SECONDS_A_TICK;
    return (show.carry(seat, show.time(round, t), t, nth, calm)[3] + face / 4) * TAU;
  };
  const eye = (sec, out) => {
    way.eye(sec, out);
    out.yaw += headingAt(sec);
    return out;
  };
  return { from, to, seconds: way.seconds, eye };
}
