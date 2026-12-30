/** @file Who comes, and when, and what each of them is like. Nothing here looks at what happens in the day. */
import { ANIMALS } from '../../shared/animals.js';
import { GUESTS } from '../wishes/index.js';
import { EARLY, FIRST_RIDES, MOST, PER_LATER_RIDE, PER_RIDE, T } from './constants.js';
import { PAGES } from './rules.js';
import { rnd } from './rnd.js';
import { firstDay } from './needs.js';

/** How wild somebody likes a ride, by animal. */
const NERVE = { rabbit: 1.2, hedgehog: 0.9, penguin: 1.7, mouse: 0.3, mole: 0.7, duck: 2.2 };

/** @param {import('../../contracts.js').DayInput} input */
export function createCrowd(input) {
  const morning = new Set(input.rides.filter((r) => r.opens === 0 && (r.until ?? T) > 0).map((r) => r.id));
  /* The own park grows more slowly after its first rides. The first day and the free island have one number for all. */
  const even = firstDay(input) || input.island === 'free';
  /** How many a ride brings that is the `k`th in the park, from 0. */
  const brought = (k) => (even || k < FIRST_RIDES ? PER_RIDE : PER_LATER_RIDE);
  let base = 8;
  for (let k = 0; k < morning.size; k++) base += brought(k);
  base = morning.size ? Math.min(MOST, Math.max(EARLY, base)) : EARLY;
  const people = [];
  const one = (n, from) => {
    const day = input.day;
    const animal = ANIMALS[(rnd(n, 1, day) * ANIMALS.length) | 0];
    const stays = rnd(n, 3, day) < 0.7 ? 0.93 + rnd(n, 8, day) * 0.05 : 0.7 + rnd(n, 8, day) * 0.2;
    return {
      n,
      animal,
      look: (rnd(n, 11, day) * 1000) | 0,
      party: n,
      umbrella: input.kind === 'rain' && animal !== 'duck' && animal !== 'penguin' && rnd(n, 9, day) < 0.5,
      from,
      until: Math.max(Math.floor(T * stays), from + 200),
      nerve: NERVE[animal] + (rnd(n, 2, day) - 0.5) * 0.8,
    };
  };
  for (let n = 0; n < base; n++) {
    const f = n / base;
    people.push(one(n, n < EARLY ? 2 + n * 3 : 6 + Math.floor(f * Math.sqrt(Math.sqrt(f)) * T * 0.42)));
  }
  /** Each ride that is new during the day brings more, a little after it opens. */
  const seen = new Set(morning);
  const later = input.rides.filter((r) => r.opens > 0).sort((a, b) => a.opens - b.opens || a.id - b.id);
  let n = base;
  for (const ride of later) {
    if (seen.has(ride.id)) continue;
    seen.add(ride.id);
    const more = brought(seen.size - 1);
    for (let i = 0; i < more && n < MOST; i++, n++) {
      const from = ride.opens + 10 + i * 8;
      if (from < T * 0.8) people.push({ ...one(n, from), ride: ride.id });
      else people.push(null);
    }
  }
  return people;
}

/** How much somebody likes a ride: a number of their own for it, less what it is too wild or too calm. */
export const liking = (person, ride) => rnd(person.n, ride.id, 17) * 70 - Math.abs(ride.wild - person.nerve) * 34;

/**
 * The rides somebody has in mind, of those that are there when they come in.
 * @param {{ id: number, wild: number, ride: { kind: string } }[]} rides
 */
export function booklet(person, rides) {
  return rides
    .map((r) => ({ id: r.id, like: liking(person, r) + (person.guest && GUESTS[person.guest].likes.includes(r.ride.kind) ? 100 : 0) }))
    .sort((a, b) => b.like - a.like || a.id - b.id)
    .slice(0, PAGES)
    .map((p) => p.id);
}
