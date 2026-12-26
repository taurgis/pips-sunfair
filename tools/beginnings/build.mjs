/**
 * @file A recipe played by the park's own rules (docs/plan.md, TP1): what it refuses, or moves further than a
 * few tiles, is a fault. The result is a park as any child could have built it.
 */
import { createPark, newState } from '../../src/core/park/index.js';
import { N } from '../../src/shared/iso.js';

/** A thing or ride may stand so many tiles from where the recipe asks for it, and no further. */
export const FAR = 4;

/**
 * @typedef {['ride', string, number, number, (0|1|2|3)?]|['thing', string, number, number, (0|1|2|3)?]
 *   |['path'|'water'|'dry', number, number, number, number]|['track'|'train', [number, number][]]|['tale', number, number]} Placing
 */

/** The same kind at each of these places. @param {string} kind @param {...[number, number]} at @returns {Placing[]} */
export const each = (kind, ...at) => at.map(([x, y]) => /** @type {Placing} */ (['thing', kind, x, y]));

/** @param {Extract<Placing, ['path'|'water'|'dry', ...any]>} placing */
function tiles([, x0, y0, x1, y1]) {
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(y * N + x);
  return out;
}

/** How far a point lies from a lot, in tiles. @param {{ x: number, y: number, w: number, h: number }} lot @param {number} x @param {number} y */
const apart = (lot, x, y) => Math.max(0, lot.x - x, x - lot.x - lot.w) + Math.max(0, lot.y - y, y - lot.y - lot.h);

/** @param {Placing[]} recipe @returns {{ park: import('../../src/contracts.js').Park, faults: string[] }} */
export function build(recipe) {
  const park = createPark(newState('free'));
  const faults = [];
  for (const placing of recipe) {
    const [what] = placing;
    const drawn = what === 'track' || what === 'train';
    const name = drawn ? `${what} ${placing[1][0]}` : what === 'ride' || what === 'thing' ? `${placing[1]} ${placing[2]},${placing[3]}`
      : `${what} ${placing[1]},${placing[2]}`;
    const asked = what === 'ride' || what === 'thing' ? { do: what, kind: placing[1], x: placing[2], y: placing[3], face: placing[4] }
      : drawn ? { do: what, line: placing[1] }
        : what === 'tale' ? { do: what, id: park.state.rides.find((ride) => ride.x === placing[1] && ride.y === placing[2])?.id }
          : { do: what, tiles: tiles(placing) };
    const answer = park.ask(/** @type {any} */ (asked), 0);
    if (!answer.ok) faults.push(`${name}: ${answer.why}`);
    else if ((what === 'ride' || what === 'thing') && answer.lot) {
      if (apart(answer.lot, placing[2], placing[3]) > FAR) faults.push(`${name}: went to ${answer.lot.x},${answer.lot.y}`);
    }
  }
  return { park, faults };
}
