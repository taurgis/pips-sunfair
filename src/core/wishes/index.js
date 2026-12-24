/**
 * @file The regular guests and their wishes (docs/design.md section 8). Who they are, and whether a wish came
 * true, which is read from the finished day and nowhere else. What a guest does about its wish is in
 * core/day/guests.js, and when one comes and moves on to the next is in arrive.js.
 */
import { createAround } from '../day/around.js';
import { worldOf } from '../world/index.js';
import { puddleTile } from './puddles.js';
import { benchByRide, hasTreeAndPond, lampsAt, nearSea, openSky } from './places.js';

/**
 * In the order in which they first come. `nerve` as of any visitor: all three are calm ones.
 * @type {Readonly<Record<string, { animal: import('../../contracts.js').Animal, nerve: number, likes: string[], wishes: string[] }>>}
 */
export const GUESTS = Object.freeze({
  rabbit: Object.freeze({ animal: 'rabbit', nerve: 0.4, likes: ['carousel', 'teacups'], wishes: ['watch', 'icecream', 'pip'] }),
  mouse: Object.freeze({ animal: 'mouse', nerve: 0.5, likes: ['sunflower-wheel', 'swan-pond'], wishes: ['sea', 'puddles', 'lamps'] }),
  mole: Object.freeze({ animal: 'mole', nerve: 0.4, likes: ['swan-pond', 'caterpillar-train'], wishes: ['shade', 'pond', 'fireworks'] }),
});

export const ORDER = Object.freeze(Object.keys(GUESTS));

/** The ticks of some wishes. */
export const NOON = 400;
/** The lamps come on over these ticks (render/sky/lamps.js), and the fireworks go from `FIREWORKS`. */
export const LAMPS_ON = [1056, 1117];
export const FIREWORKS = 1100;
/** So near (tiles) the mouse sees Pip as with her, and so much of the day the mole wants in the shade. */
export const WITH_PIP = 6;
export const SHADE = 0.9;
export const PUDDLES = 3;

/**
 * `DayInput.guests` holds each as `<name>-<wish>`; with wish 3 all three have come true.
 * @param {string} entry @returns {{ name: string, wish: number, id: string|undefined }}
 */
export function parseGuest(entry) {
  const [name, number] = entry.split('-');
  const wish = Number(number ?? 3);
  return { name, wish, id: GUESTS[name]?.wishes[wish] };
}

/** The number in the plan of the guest of this name, or -1. Guests are the last of the visitors. */
export function guestIn(plan, name) {
  /* The guests stand first in the list of a plan. */
  for (let n = 0; n < plan.count; n++) {
    const { guest } = plan.visitor(n);
    if (!guest) break;
    if (guest === name) return n;
  }
  return -1;
}

const there = (stay, t) => Boolean(stay) && t >= stay.opens && t < (stay.until ?? 1200);
const rideOf = (input, id) => input.rides.find((ride) => ride.id === id);
const thingOf = (input, id) => input.things.find((thing) => thing.id === id);

/** The first leg of this kind that fits, and what comes of it. */
const firstOf = (legs, kind, fits) => legs.find((leg) => leg.kind === kind && fits(leg));

/** A bench from which the carousel is seen, at the time somebody sits there. */
const watching = (input, leg) => {
  const bench = thingOf(input, leg.at);
  return Boolean(bench) && input.rides.some((ride) => ride.kind === 'carousel' && there(ride, leg.from) && benchByRide(bench, ride));
};

/** Somebody sits from before `from` to after `to`, on a bench that is right for it. */
const sitsThrough = (legs, from, to, right) => firstOf(legs, 'sit', (leg) => leg.from <= from && leg.to >= to && right(leg));

/**
 * For each wish: the tick at which it came true, or -1.
 * @type {Record<string, (plan: any, n: number, legs: any[]) => number>}
 */
const CAME = {
  watch({ input }, n, legs) {
    const sat = firstOf(legs, 'sit', (leg) => watching(input, leg));
    const got = sat && firstOf(legs, 'ride', (leg) => leg.from > sat.from && rideOf(input, leg.at)?.kind === 'carousel');
    return got ? got.from : -1;
  },
  icecream({ input }, n, legs) {
    const found = legs.find((leg, i) => {
      if (leg.kind !== 'stall' || thingOf(input, leg.at)?.kind !== 'icecream') return false;
      const next = legs.slice(i + 1).find((other) => other.kind !== 'walk' && other.kind !== 'wait');
      return next?.kind === 'sit' && watching(input, next);
    });
    const sat = found && firstOf(legs, 'sit', (leg) => leg.from > found.from);
    return sat ? sat.from + 8 : -1;
  },
  pip(plan, n, legs) {
    const spot = /** @type {any} */ ({});
    for (const [i, leg] of legs.entries()) {
      if (leg.kind !== 'ride' || rideOf(plan.input, leg.at)?.kind !== 'coaster') continue;
      const ride = rideOf(plan.input, leg.at);
      /* From when she set off for it until she got on. */
      let start = i - 1;
      while (start > 0 && legs[start].kind !== 'walk') start--;
      for (let t = legs[Math.max(0, start)].from; t <= leg.from; t += 2) {
        if (plan.pip(t, spot) && Math.abs(spot.x - ride.x - 2) <= WITH_PIP && Math.abs(spot.y - ride.y - 1) <= WITH_PIP) return leg.from;
      }
    }
    return -1;
  },
  sea({ input }, n, legs) {
    const world = worldOf(input.island);
    const got = firstOf(legs, 'ride', (leg) => {
      const ride = rideOf(input, leg.at);
      return ride?.kind === 'sunflower-wheel' && nearSea(world, ride);
    });
    return got ? got.from : -1;
  },
  puddles(plan, n, legs) {
    const seen = new Set();
    const spot = /** @type {any} */ ({});
    for (const leg of legs) {
      for (const [tick, code] of leg.steps ?? []) {
        if (leg.kind !== 'walk' || code !== -3 || !plan.where(n, tick + 1, spot)) continue;
        const x = Math.floor(spot.x);
        const y = Math.floor(spot.y);
        if (puddleTile(x, y)) seen.add(y * 64 + x);
        if (seen.size >= PUDDLES) return tick + 6;
      }
    }
    return -1;
  },
  lamps({ input }, n, legs) {
    const got = firstOf(legs, 'ride', (leg) => {
      const ride = rideOf(input, leg.at);
      return ride?.kind === 'sunflower-wheel' && leg.to >= LAMPS_ON[0] + 4 && leg.from < 1180 && lampsAt(input, ride, leg.from) >= 2;
    });
    return got ? Math.max(got.from, LAMPS_ON[0]) : -1;
  },
  shade(plan, n) {
    const around = createAround(plan.input, worldOf(plan.input.island));
    const spot = /** @type {any} */ ({});
    let all = 0;
    let shaded = 0;
    let first = -1;
    for (let t = 0; t < 1200; t += 5) {
      if (!plan.where(n, t, spot)) continue;
      if (first < 0) first = t;
      all++;
      if (around.shaded(spot.x, spot.y, t)) shaded++;
    }
    /* A whole day: who only came in the afternoon had none. */
    return first >= 0 && first <= 200 && shaded >= all * SHADE ? 1150 : -1;
  },
  pond({ input }, n, legs) {
    const sat = sitsThrough(legs, NOON, NOON + 10, (leg) => {
      const bench = thingOf(input, leg.at);
      return Boolean(bench) && hasTreeAndPond(input, bench, NOON);
    });
    return sat ? NOON : -1;
  },
  fireworks({ input }, n, legs) {
    const around = createAround(input, worldOf(input.island));
    /* Sits for a good while of them: the fireworks go on to the end of the day. */
    const sat = firstOf(legs, 'sit', (leg) => {
      const bench = thingOf(input, leg.at);
      return Math.min(leg.to, 1200) - Math.max(leg.from, FIREWORKS) >= 30 && Boolean(bench) && openSky(around, bench);
    });
    return sat ? Math.max(sat.from, FIREWORKS) + 10 : -1;
  },
};

/**
 * @param {string} name the guest @param {number} wish 0 to 2 @param {import('../../contracts.js').DayPlan} plan
 * @returns {number} the tick at which it came true in this day, or -1
 */
export function wishDone(name, wish, plan) {
  const id = GUESTS[name]?.wishes[wish];
  const n = id ? guestIn(plan, name) : -1;
  return n < 0 ? -1 : CAME[id](plan, n, plan.visitor(n).legs);
}
