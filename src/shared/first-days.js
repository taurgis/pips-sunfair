/**
 * @file What is new belongs to the day (docs/onboarding.md): which needs there are, what is in the strip and which
 * buttons show. A child that stays on day two as long as it likes meets nothing new. The free island has everything.
 */

/** @typedef {import('../contracts.js').Need} Need */

/** The day from which somebody can miss this. `core/day/needs.js` keeps the same list, and a test holds them together. */
export const NEEDS_FROM = Object.freeze({ hungry: 1, thirsty: 3, paper: 4, hot: 5, wet: 5, toilet: 6, waiting: 7 });
/** The day on which a thing comes into the strip. What is not named is there from the first day. */
const THINGS_FROM = Object.freeze({ chips: 2, drinks: 3, bin: 4, parasol: 5, shelter: 5, toilet: 6, train: 8, water: 9, dry: 9 });
/** The day on which a button comes. Green, the camera and turning the view also wait, on the first day, for the first stall or the afternoon. */
const BUTTONS_FROM = Object.freeze({ 'tab-path': 2, 'tab-track': 2, along: 2, feast: 7 });
/** On this evening the letters for tomorrow come first. */
export const LETTERS_FROM = 5;
/** On the first day, after this hour, green and the camera are there also without a stall: 14:00. */
export const AFTERNOON = 600;
/** What waits for that on the first day. */
const LATER = new Set(['tab-green', 'photo', 'round']);

/** The free island knows everything from the start. */
const dayOf = (day, island = 'home') => (island === 'free' ? Infinity : day);

/**
 * @template {{ kind: string }} Item
 * @param {Item[]} items what a tab holds @param {number} day @param {string} [island]
 * @returns {Item[]} the part of it that is there on this day
 */
export const itemsOn = (items, day, island) => items.filter((item) => (THINGS_FROM[item.kind] ?? 1) <= dayOf(day, island));

/** The day on which water comes to the own island, and with it the lily boats. */
export const WATER_DAY = THINGS_FROM.water;

/** Whether water and grass can be chosen beside the path. @param {number} day @param {string} [island] */
export const waterOn = (day, island) => dayOf(day, island) >= THINGS_FROM.water;

/** What comes into the strip on this very day. */
export const newThingsOn = (day) => Object.keys(THINGS_FROM).filter((kind) => THINGS_FROM[kind] === day);

/**
 * @param {string[]} shown the buttons that the game would show
 * @param {{ day: number, island: string, t: number, stall: boolean, turned?: boolean }} now `stall`: the first stall stands.
 *   `turned`: the view is turned, so the way back has to be there
 */
export function buttonsOn(shown, { day, island, t, stall, turned = false }) {
  const at = dayOf(day, island);
  const early = at === 1 && !stall && t < AFTERNOON;
  return shown.filter((name) => (BUTTONS_FROM[name] ?? 1) <= at && !(early && LATER.has(name) && !(turned && name === 'round')));
}
