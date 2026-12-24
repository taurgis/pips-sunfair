/**
 * @file When a regular guest first comes, and when it moves on to its next wish. Both happen only between two
 * days, so that the day under the sun never changes by it. What is remembered is in `ParkState.wishes`:
 * for each guest how many wishes came true, and under `<name>_day` the day on which it first came.
 */
import { GUESTS, ORDER, parseGuest, wishDone } from './index.js';

/** The rabbit comes on this day, and each of the others at least so many days after the one before. */
const FIRST_DAY = 6;
const APART = 2;

/** Is there in the park what the first wish of this guest needs? */
const ready = (state, name) => name !== 'mouse' || state.known.includes('sunflower-wheel')
  || state.rides.some((ride) => ride.kind === 'sunflower-wheel');

/** A new day: at most one more guest comes. Guests live on the home island. */
function arrive(state) {
  const { wishes, day } = state;
  if (state.island !== 'home' || wishes.checked === day) return;
  wishes.checked = day;
  if (day < FIRST_DAY) return;
  const came = ORDER.map((name) => wishes[`${name}_day`]).filter((from) => from !== undefined);
  if (came.some((from) => from > day - APART)) return;
  /* The rabbit is the first of all; after it, whoever's turn and whose wish can be granted. */
  const next = ORDER.find((name) => wishes[`${name}_day`] === undefined && (name === ORDER[0] || came.length) && ready(state, name));
  if (next) {
    wishes[next] = 0;
    wishes[`${next}_day`] = day;
  }
}

/** What came true in the finished day of yesterday counts from this morning. */
function settle(state, plan) {
  if (plan.input.day >= state.day || plan.input.island !== state.island) return;
  for (const entry of plan.input.guests) {
    const { name, wish } = parseGuest(entry);
    if (state.wishes[name] === wish && wishDone(name, wish, plan) >= 0) state.wishes[name] = wish + 1;
  }
}

/**
 * Brings `state.wishes` up to today and gives `DayInput.guests`. `last`: the day that was on the screen before.
 * @param {import('../../contracts.js').ParkState} state
 * @param {import('../../contracts.js').DayPlan|null} last
 * @returns {string[]}
 */
export function guestsToday(state, last) {
  if (state.island !== 'home') return [];
  if (last) settle(state, last);
  arrive(state);
  return ORDER.filter((name) => state.wishes[`${name}_day`] <= state.day && GUESTS[name])
    .map((name) => `${name}-${state.wishes[name] ?? 0}`);
}
