/**
 * @file What a finger hits: a body first, with room round it, then a ride or a thing, then the ground.
 */
import { specOf } from '../../shared/catalog/index.js';
import { N, inIsland, tileOf } from '../../shared/iso.js';

/** A finger is this wide, in pixels, on each side. */
const ROOM = 24;

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {{ park: any, plan: any, t: number, land: any }} seen what is on the screen
 * @param {{ hit(x: number, y: number): number|null }} [trains]
 */
export function createHit(painter, seen, trains) {
  const where = /** @type {import('../../contracts.js').Whereabouts} */ ({});

  /** The visitor or friend nearest to the finger, within its width. */
  function body(sx, sy) {
    const { plan, t } = seen;
    let best = null;
    let near = ROOM;
    const look = (kind, n) => {
      const [x, y] = painter.toScreen(where.x, where.y, 0.3);
      const far = Math.hypot(x - sx, y - sy);
      if (far < near) {
        near = far;
        best = { kind, n, x: where.x, y: where.y };
      }
    };
    for (let n = 0; n < (plan?.count ?? 0); n++) if (plan.where(n, t, where) && where.doing !== 'ride' && where.doing !== 'train') look('visitor', n);
    for (let n = 0; n < (plan?.friends.length ?? 0); n++) if (plan.friendAt(n, t, where)) look('friend', n);
    return best;
  }

  return (sx, sy) => {
    const found = body(sx, sy);
    if (found) return found;
    const [x, y] = painter.toTile(sx, sy);
    const { park, land } = seen;
    const train = trains?.hit(x, y) ?? null;
    if (train !== null) return { kind: 'train', n: train, x, y };
    for (const ride of park?.state.rides ?? []) {
      const spec = specOf(ride);
      if (!spec) continue;
      // Its lot on the ground, or what rises from it.
      const [cx, cy] = painter.toScreen(ride.x + spec.cx, ride.y + spec.cy, (spec.tall ?? 1) / 2);
      const [left] = painter.toScreen(ride.x, ride.y + spec.cy);
      // As wide as it is, to whichever side that point lies in a turned view.
      if ((x >= ride.x && x < ride.x + spec.w && y >= ride.y && y < ride.y + spec.h) || Math.hypot(cx - sx, cy - sy) < Math.abs(cx - left)) {
        return { kind: 'ride', n: ride.id, x, y };
      }
    }
    if (inIsland(x, y)) {
      const tile = tileOf(x, y);
      const thing = park?.state.things.find((other) => other.tile === tile || other.front === tile);
      if (thing) return { kind: 'thing', n: thing.id, x, y };
      if (land?.clouded?.(x, y)) return { kind: 'cloud', n: park.world.area[tile], x, y };
    }
    return { kind: 'ground', n: -1, x: Math.max(0, Math.min(N, x)), y: Math.max(0, Math.min(N, y)) };
  };
}
