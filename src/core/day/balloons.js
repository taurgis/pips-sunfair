/** @file Troubles of one kind that are close to each other hang in one balloon, until something helps against them. */
import { N } from '../../shared/iso.js';
import { NEAR, SOON, createAnswers } from './answer.js';
import { BALLOON } from './rules.js';

const LEAD = 30;

/** @typedef {import('../../contracts.js').Balloon} Balloon */
/** @typedef {import('../../contracts.js').Trouble} Trouble */

/** The place of the first is the place of the balloon. @param {Trouble[]} troubles in order of time */
function groupsOf(troubles) {
  /** @type {{ need: string, x: number, y: number, list: Trouble[] }[]} */
  const groups = [];
  for (const trouble of troubles) {
    const x = (trouble.tile % N) + 0.5;
    const y = Math.floor(trouble.tile / N) + 0.5;
    const group = groups.find((g) => g.need === trouble.need && (g.x - x) * (g.x - x) + (g.y - y) * (g.y - y) <= NEAR * NEAR);
    if (group) group.list.push(trouble);
    else groups.push({ need: trouble.need, x, y, list: [trouble] });
  }
  return groups;
}

/** @returns {Balloon} */
function balloonOf({ need, x, y, list }) {
  const visitors = [...new Set(list.map((trouble) => trouble.visitor))];
  const first = list[0].tick;
  return { need, x, y, count: visitors.length, first, lead: Math.max(0, first - LEAD), visitors };
}

/**
 * What hangs on this day. A balloon that is helped ends there (`help`), however few it was for. What is missed there
 * from a minute later on is another balloon: it comes up when a whole group misses the same again.
 *
 * @param {Pick<import('../../contracts.js').DayPlan, 'input'|'count'|'visitor'|'where'|'troubles'>} plan
 * @param {number} visitors how many there are: in a small park one is enough for a balloon, in a large one a
 * group counts from one in sixty, so that no balloon hangs for what only moved elsewhere
 * @param {number} most of those that nothing helps
 * @param {boolean} first the first day, whose story hangs a balloon for three
 * @returns {Balloon[]} the largest first, and after them those that were helped
 */
export function balloonsOf(plan, visitors, most, first) {
  const many = first ? BALLOON.firstDay : Math.max(BALLOON.least, Math.ceil(visitors / BALLOON.share));
  const least = visitors <= BALLOON.small ? 1 : many;
  const answer = createAnswers(plan);
  /** @type {Balloon[]} */
  const open = [];
  /** @type {Balloon[]} */
  const helped = [];
  const hang = (group, again) => {
    const balloon = balloonOf(group);
    /* A new one comes up when there are enough of them, not at the first: help has only just come. */
    const since = again ? group.list.find((one, i) => new Set(group.list.slice(0, i + 1).map((t) => t.visitor)).size >= least) : group.list[0];
    if (!since) return;
    const help = answer({ ...balloon, first: since.tick });
    const before = help ? balloonOf({ ...group, list: group.list.filter((one) => one.tick <= help.from) }) : balloon;
    if (again) Object.assign(before, { first: since.tick, lead: Math.max(again, before.lead) });
    if (help) helped.push({ ...before, help });
    else if (before.count >= least) open.push(before);
    if (!help) return;
    for (const rest of groupsOf(group.list.filter((one) => one.tick > help.from + SOON))) hang(rest, help.from);
  };
  for (const group of groupsOf(plan.troubles)) hang(group, 0);
  return [...open.sort((a, b) => b.count - a.count || a.first - b.first).slice(0, most), ...helped.sort((a, b) => a.first - b.first)];
}
