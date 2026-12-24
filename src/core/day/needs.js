/**
 * @file What visitors miss on a day, and from when somebody thinks of what. Which needs there are on which
 * day follows docs/onboarding.md.
 */
import { rnd } from './rnd.js';

/** @returns {Set<import('../../contracts.js').Need>} */
export function needsOn(day, island = 'home') {
  const at = island === 'free' ? 99 : day;
  /** @type {[number, import('../../contracts.js').Need][]} */
  const list = [[1, 'hungry'], [3, 'thirsty'], [4, 'paper'], [5, 'hot'], [5, 'wet'], [6, 'toilet'], [7, 'waiting']];
  return new Set(list.filter(([from]) => at >= from).map(([, need]) => need));
}

/**
 * The first day asks for one stall and nothing else (docs/onboarding.md section 1), so only so many get hungry
 * that one stall by the rides can feed most of them. The rabbits who come first always do: one of them is the
 * animal of the story (section 2).
 */
const FIRST_DAY_EATS = 0.3;
const EARLY_RABBIT = 150;

/** The tick from which somebody is hungry, or nothing. */
function hungerOf({ n, from, animal }, input) {
  const hunger = from + 130 + Math.floor(rnd(n, 4, input.day) * 300);
  if (input.island === 'free' || input.day > 1) return hunger;
  if (animal === 'rabbit' && from < EARLY_RABBIT) return 250;
  return rnd(n, 12, input.day) < FIRST_DAY_EATS ? Math.max(250, hunger) : undefined;
}

/** The first time of the day somebody thinks of food and of a drink. */
export function firstWishes(person, input, needs) {
  const out = {};
  const { n, from } = person;
  const hunger = needs.has('hungry') ? hungerOf(person, input) : undefined;
  if (hunger !== undefined) out.hungry = hunger;
  if (needs.has('thirsty')) {
    const thirst = from + 90 + Math.floor(rnd(n, 5, input.day) * 330);
    out.thirsty = input.kind === 'warm' ? from + 70 + Math.floor((thirst - from - 90) * 0.7) : thirst;
  }
  return out;
}

/** After a drink, some have to go. Gives the tick, or nothing. */
export function toiletAfter(person, input, t) {
  return rnd(person.n, 6, input.day) < 0.45 ? t + 110 + Math.floor(rnd(person.n, 7, input.day) * 60) : undefined;
}
