/**
 * @file What `pip` puts in the picture: Pip where the day plan has him, and the small flag by which he is found from far.
 */
import { TICKS_PER_SECOND } from '../../shared/clock.js';
import { COUNTS, SPOT, namesOf, pose } from './frames.js';

/** Bits of `how`: in the shade, as everybody; and throwing no shadow. */
const SHADED = 1;
const NO_SHADOW = 8;
/** Looking this far ahead, in ticks, tells whether he moves. */
const AHEAD = 0.2;

/** @typedef {import('../../contracts.js').Whereabouts} Whereabouts */

/** Where he sits without a day plan for him, looking down the way in. */
const rest = () => /** @type {Whereabouts} */ (/** @type {unknown} */ ({ x: SPOT.x, y: SPOT.y, turn: 0.25, doing: 'wait', far: 0 }));

/** @param {import('../../contracts.js').Painter} painter */
export function createPip(painter) {
  const at = /** @type {Whereabouts} */ ({});
  const soon = /** @type {Whereabouts} */ ({});
  const still = rest();
  const now = { t: 0, seconds: 0, calm: false, moving: false, ghost: /** @type {{ x: number, y: number }|null} */ (null) };
  const out = /** @type {import('./frames.js').Pose} */ ({ kind: 'sit', way: 0, n: 0 });
  /** The numbers of his pictures and the flag's, by posture, way and step; made once his set is there. */
  let table = /** @type {Record<string, [number, number][]>|null} */ (null);

  function look() {
    if (table || !painter.has('pip')) return table;
    table = {};
    for (const [kind, count] of /** @type {[keyof typeof COUNTS, number][]} */ (Object.entries(COUNTS))) {
      table[kind] = Array.from({ length: 4 * count }, (_, i) => {
        const [body, flag] = namesOf(kind, Math.floor(i / count), i % count);
        return [painter.id('pip', body), painter.id('pip', flag)];
      });
    }
    return table;
  }

  return {
    /**
     * @param {import('../../contracts.js').DayPlan} plan @param {number} t
     * @param {{ calm: boolean, seconds?: number, ghost?: { x: number, y: number }|null }} manner `seconds`: of the
     * screen, so that he blinks while the sun stands. `ghost`: the place of what is being put down.
     */
    put(plan, t, manner) {
      const ids = look();
      if (!ids) return;
      const here = plan.pip?.(t, at) ?? still;
      const ahead = here === still ? null : plan.pip?.(t + AHEAD, soon);
      now.t = t;
      now.seconds = manner.seconds ?? t / TICKS_PER_SECOND;
      now.calm = manner.calm;
      now.ghost = manner.ghost ?? null;
      now.moving = Boolean(ahead) && (Math.abs(soon.x - here.x) > 0.004 || Math.abs(soon.y - here.y) > 0.004);
      pose(here, now, out);
      const [body, flag] = ids[out.kind][out.way * COUNTS[out.kind] + out.n];
      painter.put(body, here.x, 0, here.y, 0, SHADED, 0);
      painter.put(flag, here.x, 0, here.y, 0, SHADED | NO_SHADOW, 0);
    },
    changed() {},
    dispose() {},
  };
}
