/**
 * @file What the card of a ride or stall says at this moment (docs/research/ride-info.md): how many came today, who came
 * last and how they left, and who stands in line. All of it is counted in the plan, up to where the sun is: nothing is
 * guessed, nothing is a mark, and nothing that is still to come is told.
 */
import { paintOf } from '../render/crowd/looks.js';
import { THINGS, RIDES } from '../shared/catalog/index.js';

/** @typedef {import('../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../contracts/screens.js').AboutCard} AboutCard */
/** @typedef {{ id: number, kind: string, opens: number, until?: number }} Stood */
/** @typedef {{ n: number, tick: number, mood: string|null }} Left somebody who left it, when, and what they missed then */

/** So many faces stand on the card. */
const FACES = 5;
/** So many needs are told at the most: the ones that most of them had. */
const NEEDS = 2;
/** Fewer guests than this say nothing about who comes most. */
const ENOUGH = 6;

/** Whether there is a card for it: for a ride, and for a stall or toilet where somebody is helped. @param {string} kind */
export const tellsOf = (kind) => Boolean(RIDES[kind] || THINGS[kind]?.serves);

/**
 * It and what it was before the child moved or turned it today: the day calls that another one, a child does not.
 * @param {Stood[]} stood all of them, also what is gone @param {number} id
 * @returns {number[]}
 */
export function sameOnes(stood, id) {
  const ids = [];
  let one = stood.find((other) => other.id === id);
  while (one && !ids.includes(one.id)) {
    const { kind, opens } = one;
    ids.push(one.id);
    one = opens > 0 ? stood.find((other) => other.kind === kind && other.until === opens && !ids.includes(other.id)) : undefined;
  }
  return ids;
}

/** Everybody who left a ride or stall today, and everybody who stood in line, in the order of the day. @param {DayPlan} plan */
export function readVisits(plan) {
  /** @type {Map<number, Left[]>} */
  const left = new Map();
  /** @type {Map<number, [number, number][]>} */
  const lines = new Map();
  const at = /** @type {import('../contracts.js').Whereabouts} */ ({});
  const list = (map, id) => map.get(id) ?? map.set(id, []).get(id);
  for (let n = 0; n < plan.count; n++) {
    for (const leg of plan.visitor(n).legs) {
      if (leg.at === undefined) continue;
      if (leg.kind === 'queue') list(lines, leg.at).push([leg.from, leg.to]);
      if (leg.kind !== 'ride' && leg.kind !== 'stall') continue;
      // Just after they left. Who misses nothing then had a good time, whether the heart is up already or not.
      const mood = plan.where(n, leg.to + 0.5, at)?.mood ?? null;
      list(left, leg.at).push({ n, tick: leg.to, mood: mood === 'glad' ? null : mood });
    }
  }
  for (const one of left.values()) one.sort((a, b) => a.tick - b.tick || a.n - b.n);
  return { left, lines };
}

/**
 * The one that most of them are, when there is one.
 * @param {Map<import('../contracts.js').Animal, number>} counts @param {number} all
 */
function favourite(counts, all) {
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  return first && all >= ENOUGH && first[1] > (second?.[1] ?? 0) ? first[0] : null;
}

/**
 * @param {{ plan: DayPlan, visits: ReturnType<typeof readVisits>, ids: number[], kind: string, t: number }} of
 * @returns {Omit<AboutCard, 'id'>}
 */
export function aboutOf({ plan, visits, ids, kind, t }) {
  // How somebody left the last time is how they are counted: once, however often they came.
  /** @type {Map<number, Left>} */
  const guests = new Map();
  for (const one of ids.flatMap((id) => visits.left.get(id) ?? []).sort((a, b) => a.tick - b.tick)) {
    if (one.tick > t) break;
    guests.delete(one.n);
    guests.set(one.n, one);
  }
  const all = [...guests.values()];
  const needs = new Map();
  /** @type {Map<import('../contracts.js').Animal, number>} */
  const animals = new Map();
  for (const { n, mood } of all) {
    if (mood) needs.set(mood, (needs.get(mood) ?? 0) + 1);
    const { animal } = plan.visitor(n);
    animals.set(animal, (animals.get(animal) ?? 0) + 1);
  }
  return {
    kind,
    guests: all.length,
    faces: all.slice(-FACES).reverse().map(({ n, mood }) => {
      const { animal, look } = plan.visitor(n);
      return { n, animal, look: look % 3, paint: paintOf(animal, look % 3, n), mood };
    }),
    glad: all.filter(({ mood }) => !mood).length,
    needs: [...needs].sort((a, b) => b[1] - a[1]).slice(0, NEEDS).map(([need, count]) => ({ need, count })),
    line: ids.flatMap((id) => visits.lines.get(id) ?? []).filter(([from, to]) => from <= t && t < to).length,
    most: favourite(animals, all.length),
  };
}
