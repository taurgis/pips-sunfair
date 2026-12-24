/**
 * @file From a place beside the path onto it, and on to a goal. Nobody ever holds a way that ends on a
 * path: every way goes from somewhere to stand to somewhere to stand, or out of the park. So a body that
 * finds no way stays where it is and tries again, and never stands in the middle of a path.
 *
 * A place: `cell`, the quarter where it meets the path; `points`, from where the body stands to there
 * (none for somebody who comes in at the gate); `ready(dep, steps)`, whether it may set off then;
 * `go(dep, steps)`, which frees what it held; `long`, for a body that others keep further from.
 */
import { LAST } from './constants.js';
import { cellAt, xOf, yOf } from './cells.js';
import { begin, key, spotAt, stepsAlong } from './trail.js';

/**
 * Somebody who steps between a path and what is beside it goes a shorter step than a quarter tile. So that
 * quarter has to be free the tick before they are on it, or the tick after.
 */

/**
 * A way from `place` to the goal of `field`, setting off at tick `from` or up to `tries` ticks later.
 * `suits(arrival)` may turn a way down. `off`: at the goal they step off the path. Nothing is changed when
 * this gives null.
 */
export function findWay(sim, n, place, field, from, tries, suits, off) {
  const { walker } = sim;
  const steps = place.points ? stepsAlong(place.points) : [];
  const k = steps.length;
  for (let dep = from; dep < from + tries; dep++) {
    const a = dep + k;
    if (a >= LAST - 40) return null;
    if (place.ready && !place.ready(dep, k)) continue;
    const open = walker.free(place.cell, a, place.long) && (!k || walker.free(place.cell, a - 1));
    const way = open ? walker.straight(n, place.cell, a, field, place.long) : null;
    if (!way) continue;
    const arrival = a + way.length - 1;
    if ((!off || walker.free(way[way.length - 1], arrival + 1)) && (!suits || suits(arrival))) return { dep, a, steps, way, arrival, off };
  }
  return null;
}

/** Sets off: reserves the way and writes the leg of the walk. Gives the leg. */
export function setOff(sim, body, place, found, more) {
  const { dep, a, steps, way } = found;
  sim.walker.take(way, a, place.long);
  if (steps.length) sim.walker.hold(place.cell, a - 1);
  if (found.off) sim.walker.hold(way[way.length - 1], found.arrival + 1);
  place.go?.(dep, steps.length);
  const leg = begin(body, 'walk', dep, more);
  if (place.points) key(leg, dep, place.points[0][0], place.points[0][1]);
  steps.forEach(([x, y], i) => key(leg, dep + i + 1, x, y));
  leg.cellsAt = a;
  leg.cells = new Uint16Array(a - dep + way.length);
  for (let i = 0; i < a - dep; i++) {
    const p = i ? steps[i - 1] : place.points[0];
    leg.cells[i] = cellAt(p[0], p[1]);
  }
  leg.cells.set(way, a - dep);
  leg.to = a + way.length - 1;
  leg.off = found.off;
  return leg;
}

/** Cuts a walk after tick t and lets go of the rest of its way. Gives what is needed to take it back. */
export function cutWalk(sim, leg, t) {
  const { walker } = sim;
  const keep = t - leg.cellsAt;
  const old = { cells: leg.cells, to: leg.to, off: leg.off };
  const end = leg.cells[leg.cells.length - 1];
  walker.cut(leg.cells.subarray(leg.cellsAt - leg.from), leg.cellsAt, keep);
  if (leg.off) walker.letGo(end, old.to + 1);
  leg.cells = leg.cells.subarray(0, t - leg.from + 1);
  leg.to = t;
  leg.off = false;
  return () => {
    Object.assign(leg, old);
    walker.take(leg.cells.subarray(leg.cellsAt - leg.from), leg.cellsAt);
    if (leg.off) walker.hold(end, leg.to + 1);
  };
}

/** Another way for somebody who is on a path at tick t. True when there is one; then the walk goes on there. */
export function turnWalk(sim, n, body, t, field, suits, more, off) {
  const { walker } = sim;
  const leg = body.legs[body.legs.length - 1];
  if (!leg.cells || t < leg.cellsAt || t >= leg.to) return false;
  const c = leg.cells[t - leg.from];
  const back = cutWalk(sim, leg, t);
  const way = walker.straight(n, c, t, field);
  const to = way ? t + way.length - 1 : 0;
  if (!way || (off && !walker.free(way[way.length - 1], to + 1)) || (suits && !suits(to))) {
    back();
    return false;
  }
  walker.take(way, t);
  if (off) walker.hold(way[way.length - 1], to + 1);
  body.legs.push({ kind: 'walk', from: t, to, keys: [], cellsAt: t, cells: way, off, ...more });
  return true;
}

/** Where a body is at a whole tick, whatever it does. */
export function posAt(body, t, out = { x: 0, y: 0 }) {
  let i = body.legs.length - 1;
  while (i > 0 && body.legs[i].from > t) i--;
  const leg = body.legs[i];
  if (leg.cells && t >= leg.cellsAt) {
    const c = leg.cells[(t < leg.to ? t : leg.to) - leg.from];
    out.x = xOf(c);
    out.y = yOf(c);
    return out;
  }
  return spotAt(leg, t, out);
}
