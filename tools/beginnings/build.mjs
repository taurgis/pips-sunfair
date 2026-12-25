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
 *   |['path', number, number, number, number]|['track', [number, number][]]} Placing
 */

/** @param {Extract<Placing, ['path', ...any]>} placing */
function tiles([, x0, y0, x1, y1]) {
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(y * N + x);
  return out;
}

/** @param {Placing[]} recipe @returns {{ park: import('../../src/contracts.js').Park, faults: string[] }} */
export function build(recipe) {
  const park = createPark(newState('free'));
  const faults = [];
  for (const placing of recipe) {
    const [what] = placing;
    const name = what === 'path' || what === 'track' ? `${what} ${placing[1]},${placing[2] ?? ''}` : `${placing[1]} ${placing[2]},${placing[3]}`;
    const asked = what === 'ride' || what === 'thing' ? { do: what, kind: placing[1], x: placing[2], y: placing[3], face: placing[4] }
      : what === 'path' ? { do: 'path', tiles: tiles(placing) }
        : { do: 'track', line: placing[1] };
    const answer = park.ask(/** @type {any} */ (asked), 0);
    if (!answer.ok) faults.push(`${name}: ${answer.why}`);
    else if ((what === 'ride' || what === 'thing') && answer.lot) {
      const moved = Math.abs(answer.lot.x - placing[2]) + Math.abs(answer.lot.y - placing[3]);
      if (moved > FAR) faults.push(`${name}: went to ${answer.lot.x},${answer.lot.y}`);
    }
  }
  return { park, faults };
}
