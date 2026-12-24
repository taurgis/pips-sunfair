/** @file Troubles of one kind that are close to each other hang in one balloon. */
import { N } from '../../shared/iso.js';
import { BALLOON } from './rules.js';

const NEAR = 6.5;
const LEAD = 30;

/**
 * @param {import('../../contracts.js').Trouble[]} troubles in order of time
 * @param {number} visitors how many there are: in a small park one is enough for a balloon, in a large one a
 * group counts from one in sixty, so that no balloon hangs for what only moved elsewhere
 * @param {number} most
 * @param {boolean} first the first day, whose story hangs a balloon for three
 * @returns {import('../../contracts.js').Balloon[]} the largest first
 */
export function balloonsOf(troubles, visitors, most, first) {
  const groups = [];
  for (const { need, tick, tile, visitor } of troubles) {
    const x = (tile % N) + 0.5;
    const y = Math.floor(tile / N) + 0.5;
    let group = groups.find((g) => g.need === need && (g.x - x) * (g.x - x) + (g.y - y) * (g.y - y) <= NEAR * NEAR);
    if (!group) {
      group = { need, x, y, count: 0, first: tick, lead: Math.max(0, tick - LEAD), visitors: [] };
      groups.push(group);
    }
    if (!group.visitors.includes(visitor)) {
      group.visitors.push(visitor);
      group.count++;
    }
  }
  const many = first ? BALLOON.firstDay : Math.max(BALLOON.least, Math.ceil(visitors / BALLOON.share));
  const least = visitors <= BALLOON.small ? 1 : many;
  return groups.filter((g) => g.count >= least).sort((a, b) => b.count - a.count || a.first - b.first).slice(0, most);
}
