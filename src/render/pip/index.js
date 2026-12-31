/**
 * @file What `pip` puts in the picture: Pip where the day plan has him, and the flag by which he is found from far.
 * Under the rails of a coaster he walks low and tips the flag (under.js, flag.js).
 */
import { TICKS_PER_SECOND } from '../../shared/clock.js';
import { TILE_H, TILE_W } from '../../shared/iso.js';
import { createBoarding } from './boarding.js';
import { createFlag } from './flag.js';
import { COUNTS, FAR, PIVOT, SPOT, nameOf, pose } from './frames.js';
import { createUnder } from './under.js';

/**
 * Bits of `how`: his flag throws no shadow. Neither of the two is ever drawn in the shade: the painter looks for it at one
 * point behind the feet, his own shadow reaches that far at some hours, and all of him went dark.
 */
const NO_SHADOW = 8;
/** A rail lower than this would meet the large flag of far away. */
const TALL_FLAG = 3.75;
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
  const now = {
    t: 0, seconds: 0, calm: false, moving: false, greet: false, ghost: /** @type {{ x: number, y: number }|null} */ (null), near: 0, wide: 0, beside: 0,
  };
  const under = createUnder();
  const over = /** @type {import('./under.js').Over} */ ({});
  const flag = createFlag();
  const out = /** @type {import('./frames.js').Pose} */ ({ kind: 'sit', way: 0, n: 0 });
  /** The numbers of his pictures, by posture, way and step; made once his set is there. */
  let table = /** @type {Record<string, number[]>|null} */ (null);
  let large = 0;

  /** How far the picture is zoomed out: from how long a tile along x is on the screen. */
  function zoomAt(x, y) {
    const [ax, ay] = painter.toScreen(x, y);
    const [bx, by] = painter.toScreen(x + 1, y);
    return Math.hypot(bx - ax, by - ay) / Math.hypot(TILE_W / 2, TILE_H / 2);
  }

  /** His low walks, once somebody drew a coaster: their numbers by way and step, when they have come. */
  let ducked = /** @type {Record<string, number[]>|null} */ (null);
  let asked = false;

  function lower() {
    if (ducked) return ducked;
    if (!painter.has('pip-low')) {
      // It may be tried again, at the next rail.
      if (!asked) painter.load('pip-low').catch(() => { asked = false; });
      asked = true;
      return null;
    }
    ducked = {};
    for (const kind of /** @type {const} */ (['half', 'low'])) {
      ducked[kind] = Array.from({ length: 4 * COUNTS[kind] }, (_, i) => (
        painter.id('pip-low', nameOf(kind, Math.floor(i / COUNTS[kind]), i % COUNTS[kind]))));
    }
    return ducked;
  }

  function look() {
    if (table || !painter.has('pip')) return table;
    table = {};
    large = painter.id('pip', 'flag.far');
    for (const [kind, count] of /** @type {[keyof typeof COUNTS, number][]} */ (Object.entries(COUNTS))) {
      if (kind === 'half' || kind === 'low') continue;
      table[kind] = Array.from({ length: 4 * count }, (_, i) => painter.id('pip', nameOf(kind, Math.floor(i / count), i % count)));
    }
    return table;
  }

  /** On his way into a car, or sitting in it; null when he is where the day has him. */
  let boarding = /** @type {ReturnType<typeof createBoarding>|null} */ (null);

  return {
    /**
     * He walks to the car and hops in, and stays there until told null.
     * @param {{ legs: import('./boarding.js').Leg[] }|null} way
     */
    go(way) { boarding = way && createBoarding(way.legs); },
    get onWay() { return Boolean(boarding?.onWay); },
    /**
     * @param {import('../../contracts.js').DayPlan} plan @param {number} t
     * @param {{ calm: boolean, seconds?: number, greet?: boolean, ghost?: { x: number, y: number }|null, lift?: (x: number, y: number) => number }} manner
     * `seconds`: of the screen, so that he blinks while the sun stands. `ghost`: the place of what is being put down.
     * `lift`: how high somebody stands on a bridge.
     */
    put(plan, t, manner) {
      const ids = look();
      if (!ids) return;
      if (boarding) {
        const spot = boarding.at(manner.seconds ?? t / TICKS_PER_SECOND);
        painter.put(ids[spot.kind][spot.way * COUNTS[spot.kind] + spot.n], spot.x, spot.h, spot.y, 0, NO_SHADOW, 0);
        return;
      }
      const here = plan.pip?.(t, at) ?? still;
      const ahead = here === still ? null : plan.pip?.(t + AHEAD, soon);
      now.t = t;
      now.seconds = manner.seconds ?? t / TICKS_PER_SECOND;
      now.calm = manner.calm;
      now.greet = Boolean(manner.greet);
      now.ghost = manner.ghost ?? null;
      now.moving = Boolean(ahead) && (Math.abs(soon.x - here.x) > 0.004 || Math.abs(soon.y - here.y) > 0.004);
      under.over(plan, t, over);
      // His low walks come when the first coaster stands, so that they are there before he reaches it.
      const lows = over.any ? lower() : null;
      now.near = over.near;
      now.wide = over.wide;
      now.beside = over.beside;
      pose(here, now, out);
      let chosen = out.kind === 'half' || out.kind === 'low' ? lows : ids;
      if (!chosen) {
        // Not there yet: he keeps his walk for that moment.
        out.n = Math.floor((out.n * COUNTS.walk) / COUNTS[out.kind]);
        out.kind = 'walk';
        chosen = ids;
      }
      const up = manner.lift?.(here.x, here.y) ?? 0;
      painter.put(chosen[out.kind][out.way * COUNTS[out.kind] + out.n], here.x, up, here.y, 0, 0, 0);
      if (over.high >= TALL_FLAG && zoomAt(here.x, here.y) < FAR) painter.put(large, here.x, up, here.y, 0, NO_SHADOW, 0);
      else {
        const parts = flag.set(out.way, PIVOT[out.kind], over.top);
        for (let i = 0; i < 3; i++) parts[i].height += up;
        painter.live?.(here.x, here.y, NO_SHADOW, 0, parts, 3);
      }
    },
    changed() {},
    dispose() {},
  };
}
