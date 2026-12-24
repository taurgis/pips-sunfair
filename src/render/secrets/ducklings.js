/**
 * @file The duck and her young on the screen. Where they are is part of the day (core/day/passers.js); here they
 * waddle, sit with their legs under them, and dabble in the grass, as mallards do.
 */
import { TAU, createPartList, onBody } from './place.js';

/** The first of each family is the mother. */
const FAMILY = 5;
/** Sizes of a mother and of a young one: where the neck is, how long a step, how far down they sit. */
const HEN = { body: 'secret-mallard', neck: [0.1, 0.17], hip: [0.035], step: 0.2, lift: 0.022, sit: 0.05 };
const YOUNG = { body: 'secret-duckling', neck: [0.048, 0.098], hip: [0.024], step: 0.12, lift: 0.014, sit: 0.022 };

/** One duck. `far`: the ground covered, so that the feet follow it. */
function duck(parts, n, spot, doing, far, seconds, calm) {
  const one = n % FAMILY ? YOUNG : HEN;
  const heading = 0.25 - spot.turn;
  const walking = doing === 'walk';
  const sitting = doing === 'wait';
  const step = walking ? far / one.step + n * 0.37 : 0;
  const at = { x: spot.x, y: spot.y, height: sitting ? -one.sit : 0 };
  /* Dabbling: head and breast go down, again and again, each at its own time. */
  const dip = doing === 'look' && !calm ? Math.max(0, Math.sin(seconds * 3.1 + n * 1.9)) ** 0.5 : 0;
  const body = onBody(parts, one.body, 'e', at, heading, 0, 0, 0);
  /* A waddle: over the foot that stands. */
  if (walking && !calm) body.roll = Math.sin(step * TAU) * 0.028;
  body.pitch = dip * 0.035;
  const [ahead, high] = one.neck;
  const breath = sitting && !calm ? Math.sin(seconds * 2.3 + n) * 0.003 : 0;
  const nod = walking && !calm ? Math.sin(step * TAU * 2) * 0.008 : 0;
  const lean = body.pitch * TAU;
  const head = onBody(parts, `${one.body}-head`, 'e', at, heading, -body.roll * TAU * high,
    ahead * Math.cos(lean) + high * Math.sin(lean) + nod + dip * 0.012,
    high * Math.cos(lean) - ahead * Math.sin(lean) - dip * high * 0.3 + breath);
  head.pitch = dip * 0.21;
  head.on = 0;
  /* Now and then one that sits looks about. */
  if (sitting && !calm) head.turn = heading + Math.round(Math.sin(seconds * 0.7 + n * 2.4)) * 0.11;
  if (sitting) return;
  const [across] = one.hip;
  for (const side of [1, -1]) {
    const swing = (step + (side > 0 ? 0 : 0.5)) * TAU;
    const foot = onBody(parts, `${one.body}-foot`, 'e', at, heading, side * across,
      walking ? Math.sin(swing) * one.step * 0.25 : side * 0.006, walking ? Math.max(0, Math.cos(swing)) * one.lift : 0);
    foot.on = 0;
  }
}

/** @param {import('../../contracts.js').Painter} painter */
export function createDucklings(painter) {
  const parts = createPartList();
  const spot = /** @type {import('../../contracts.js').Whereabouts} */ ({});
  return {
    /** @param {import('../../contracts.js').DayPlan} plan @returns {boolean} whether any are there */
    put(plan, t, seconds, calm, how) {
      let any = false;
      for (let n = 0; n < (plan.passers ?? 0); n++) {
        if (!plan.passerAt?.(n, t, spot)) continue;
        any = true;
        parts.start(spot.x, spot.y);
        duck(parts, n, spot, spot.doing, spot.far, seconds, calm);
        painter.live?.(parts.x, parts.y, how, 0, parts.list, parts.count);
      }
      return any;
    },
  };
}
