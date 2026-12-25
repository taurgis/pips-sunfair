/**
 * @file What stands in the way of an umbrella: under the awning of a stall and under a parasol it is held
 * low, beside the post of a lamp it is folded in.
 */
import { THINGS } from '../../shared/catalog/index.js';
import { lasting } from '../../shared/clock.js';
import { xyOf } from '../../shared/iso.js';

/** Half the width of the roof of a stall and of a parasol, and how high a shade may be held under each. */
const STALL = { r: 0.62, top: 0 };
const PARASOL = { r: 0.72, top: 1 };
const POST = 0.03;

export function createAwnings() {
  let roofs = /** @type {{ x: number, y: number, r: number, top: number, from: number, to: number }[]} */ ([]);
  let posts = /** @type {{ x: number, y: number, r: number, top: number }[]} */ ([]);
  let of = /** @type {[number, number][] | null} */ (null);

  return {
    /** The stalls and parasols of a day. @param {import('../../contracts.js').DayInput} input */
    take(input) {
      roofs = [];
      for (const thing of input.things) {
        const spec = THINGS[thing.kind];
        const roof = spec?.serves ? STALL : thing.kind === 'parasol' ? PARASOL : null;
        if (!roof) continue;
        const [x, y] = xyOf(thing.tile);
        roofs.push({ x: x + 0.5, y: y + 0.5, ...roof, from: thing.opens, to: lasting(thing.until) });
      }
    },
    /**
     * @param {(post: { x: number, y: number, r: number, top: number }) => void} add @param {number} t
     * @param {[number, number][]} lamps
     */
    put(add, t, lamps) {
      for (const roof of roofs) if (t >= roof.from && t < roof.to) add(roof);
      if (lamps !== of) {
        of = lamps;
        posts = lamps.map(([x, y]) => ({ x, y, r: POST, top: -1 }));
      }
      for (const post of posts) add(post);
    },
  };
}
