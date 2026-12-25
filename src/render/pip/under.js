/**
 * @file The rails of a coaster over Pip: how low they are where he is, shortly before and shortly after, so that he
 * slips under them in time and comes up again. It follows from the plan and the tick alone, so the sun may go back.
 */
import { readTrack } from '../../core/coaster/index.js';
import { BELOW, RAIL_WIDE, SIZE, WALK } from '../../core/coaster/rules.js';
import { BESIDE } from './flag.js';
import { GATE } from './frames.js';

/** So many ticks before and after are looked at, in steps of this. A tick is about 0.6 seconds. */
const REACH = 1.8;
const STEP = 0.15;
/** Near a moment: he walks low. Wider: he is half way down. From and to, in ticks. */
const NEAR = [-0.6, 0.9];
const WIDE = [-1.1, 1.7];
/**
 * Sitting, pointing or waving, his ears and his paw reach out to the side: all round his place, and down the screen as far
 * as this along x and along y, whatever way he looks. A rail so near beside him keeps him from it.
 */
const PAW = 0.22;
const REACHES = RAIL_WIDE + 0.24;
/** He is this long, from the tip of his tail to his nose, and his flag tips back this far, in tiles from his place. */
const BODY = [-0.7, 0.75];
const FLAG = [-0.95, 0.1];
/** Tipped down it also goes out to one side, up to 0.75 of a tile: strips so far out are looked at too. */
const ASIDE = [0, 0.4, 0.75];
/** Half a rail with half of him. */
const WIDTH = RAIL_WIDE + 0.1;
/** His pennant streams this far to the side. */
const CLOTH = 0.72;
/** His flag stays so far under a rail, and comes down or up so fast, in tiles a tick, after holding for a moment. */
const UNDER = 0.14;
const RATE = 0.8;
const HOLD = 0.3;
/** The lowest underside over a path. A rail lower than this is beside one: with his flag down he is nowhere near it. */
const LOWEST = WALK - BELOW;

/** For the way he looks: ahead, and where the pennant streams. */
const AHEAD = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const SIDE = Math.SQRT1_2;
const STREAM = [[-SIDE, SIDE], [SIDE, -SIDE], [SIDE, -SIDE], [-SIDE, SIDE]];

/** How far (px, py) is from the piece from a to b, squared. */
function off(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return (px - ax - k * dx) ** 2 + (py - ay - k * dy) ** 2;
}

/** The points of the coasters of a plan by their tile: x, y, the underside, and from when to when it stands. */
function lay(rides) {
  const grid = new Map();
  for (const ride of rides) {
    if (ride.kind !== 'coaster' || !ride.track) continue;
    const track = readTrack(ride.track);
    for (let i = 0; i < track.n; i++) {
      const key = Math.floor(track.y[i]) * SIZE + Math.floor(track.x[i]);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push([track.x[i], track.y[i], track.h[i] - BELOW, ride.opens, ride.until ?? Infinity]);
    }
  }
  return grid.size ? grid : null;
}

/** The lowest underside within `width` of the piece from a to b, of what stands at `t`. */
function lowest(grid, t, ax, ay, bx, by, width) {
  let low = Infinity;
  for (let v = Math.floor(Math.min(ay, by) - width); v <= Math.floor(Math.max(ay, by) + width); v++) {
    for (let u = Math.floor(Math.min(ax, bx) - width); u <= Math.floor(Math.max(ax, bx) + width); u++) {
      for (const [x, y, under, opens, until] of grid.get(v * SIZE + u) ?? []) {
        if (under < low && opens <= t && t < until && off(x, y, ax, ay, bx, by) <= width * width) low = under;
      }
    }
  }
  return low;
}

/**
 * What hangs over him: `near` and `wide` as `pose` takes them, `top` how high the top of his flag may be, and `high` the
 * lowest rail that a tall flag would meet. `beside`: the lowest underside within reach of his sides. `any`: there is a coaster at all.
 * @typedef {{ near: number, wide: number, beside: number, top: number, high: number, any: boolean }} Over
 */

export function createUnder() {
  let of = /** @type {unknown} */ (null);
  let grid = /** @type {ReturnType<typeof lay>} */ (null);
  const at = /** @type {import('../../contracts.js').Whereabouts} */ ({});

  /** One moment `ahead` ticks from `t`. @param {Over} out */
  function moment(here, t, ahead, out) {
    const way = Math.round(here.turn * 4) & 3;
    facing(way, here, t, ahead, out);
    // At the gate he sits looking down the way in, whatever way the day says (frames.js): both are looked at.
    if (way !== 1 && here.doing !== 'walk' && here.y >= GATE) facing(1, here, t, ahead, out);
  }

  /** The same for one way he may look. @param {Over} out */
  function facing(way, here, t, ahead, out) {
    const [dx, dy] = AHEAD[way];
    const { x, y } = here;
    const body = lowest(grid, t, x + dx * BODY[0], y + dy * BODY[0], x + dx * BODY[1], y + dy * BODY[1], WIDTH);
    if (ahead >= NEAR[0] && ahead <= NEAR[1]) {
      out.near = Math.min(out.near, body);
      out.beside = Math.min(out.beside, lowest(grid, t, x, y, x + PAW, y + PAW, REACHES));
    }
    if (ahead >= WIDE[0] && ahead <= WIDE[1]) out.wide = Math.min(out.wide, body);
    const [ax, ay, bx, by] = [x + dx * FLAG[0], y + dy * FLAG[0], x + dx * FLAG[1], y + dy * FLAG[1]];
    const [nx, ny] = BESIDE[way];
    let flag = lowest(grid, t, x, y, x + STREAM[way][0] * CLOTH, y + STREAM[way][1] * CLOTH, WIDTH);
    for (const side of ASIDE) flag = Math.min(flag, lowest(grid, t, ax + nx * side, ay + ny * side, bx + nx * side, by + ny * side, WIDTH));
    out.high = Math.min(out.high, flag);
    out.top = Math.min(out.top, Math.max(flag, LOWEST) - UNDER + RATE * Math.max(0, Math.abs(ahead) - HOLD));
  }

  return {
    /** @param {import('../../contracts.js').DayPlan} plan @param {number} t @param {Over} out filled and given back */
    over(plan, t, out) {
      if (plan !== of) {
        of = plan;
        grid = lay(plan.input?.rides ?? []);
      }
      out.near = out.wide = out.beside = out.top = out.high = Infinity;
      out.any = Boolean(grid);
      if (!grid || !plan.pip) return out;
      for (let k = -Math.round(REACH / STEP); k <= Math.round(REACH / STEP); k++) {
        const here = plan.pip(t + k * STEP, at);
        if (here) moment(here, t, k * STEP, out);
      }
      return out;
    },
  };
}
