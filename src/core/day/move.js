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

/** Ticks after the arrival in which somebody who steps off the path is still close to it. */
const OFF = 4;

/**
 * From quarter c at tick t to the goal of `field`. With a `stop` somebody stands for `ticks` on the way: at the
 * goal of `stop.field`, or at once. `code`: what they do there (the steps of a walk, see the contract). A list of
 * stops is one after the other.
 */
function route(walker, n, c, t, field, long, stop) {
  if (!stop) {
    const way = walker.straight(n, c, t, field, long);
    return way && { way, steps: null };
  }
  const parts = [];
  const steps = [];
  let at = c;
  let from = t;
  for (const one of Array.isArray(stop) ? stop : [stop]) {
    const first = one.field ? walker.straight(n, at, from, one.field, long) : Uint16Array.of(at);
    if (!first) return null;
    at = first[first.length - 1];
    from += first.length - 1;
    if (!walker.sides.mayStand(at, from, from + one.ticks)) return null;
    for (let i = 1; i <= one.ticks; i++) if (!walker.free(at, from + i, long)) return null;
    parts.push({ first, ticks: one.ticks });
    steps.push([from, one.code], [from + one.ticks, -1]);
    from += one.ticks;
  }
  const rest = walker.straight(n, at, from, field, long);
  if (!rest) return null;
  const way = new Uint16Array(from - t + rest.length);
  let done = 0;
  for (const { first, ticks } of parts) {
    way.set(first, done);
    done += first.length - 1;
    way.fill(first[first.length - 1], done + 1, done + ticks + 1);
    done += ticks;
  }
  way.set(rest, done);
  return { way, steps };
}

/** Writes down that somebody stands a while on quarter c, or takes that back. */
function stands(walker, c, stops, keep) {
  if (!stops) return;
  for (let i = 0; i < stops.length; i += 2) {
    if (keep) walker.sides.stand(c(stops[i][0]), stops[i][0], stops[i + 1][0]);
    else walker.sides.leave(c(stops[i][0]), stops[i][0], stops[i + 1][0]);
  }
}

/**
 * A way from `place` to the goal of `field`, setting off at tick `from` or up to `tries` ticks later.
 * `suits(arrival)` may turn a way down. `off`: at the goal they step off the path. `stop`: see `route`.
 * Nothing is changed when this gives null.
 */
export function findWay(sim, n, place, field, from, tries, suits, off, stop) {
  const { walker } = sim;
  const steps = place.points ? stepsAlong(place.points) : [];
  const k = steps.length;
  for (let dep = from; dep < from + tries; dep++) {
    const a = dep + k;
    if (a >= LAST - 40) return null;
    if (place.ready && !place.ready(dep, k)) continue;
    if (k && !walker.sides.mayStep(place.cell, dep, a)) continue;
    const open = walker.free(place.cell, a, place.long) && (!k || walker.free(place.cell, a - 1));
    const found = open ? route(walker, n, place.cell, a, field, place.long, stop) : null;
    if (!found) continue;
    const { way } = found;
    const arrival = a + way.length - 1;
    const stepsOff = !off || (walker.free(way[way.length - 1], arrival + 1) && walker.sides.mayStep(way[way.length - 1], arrival, arrival + OFF));
    if (stepsOff && (!suits || suits(arrival))) {
      return { dep, a, steps, way, stops: found.steps, arrival, off };
    }
  }
  return null;
}

/** Sets off: reserves the way and writes the leg of the walk. Gives the leg. */
export function setOff(sim, body, place, found, more) {
  const { dep, a, steps, way } = found;
  sim.walker.take(way, a, place.long);
  if (steps.length) {
    sim.walker.hold(place.cell, a - 1);
    sim.walker.sides.step(place.cell, dep, a + 1);
  }
  if (found.off) {
    sim.walker.hold(way[way.length - 1], found.arrival + 1);
    sim.walker.sides.step(way[way.length - 1], found.arrival, found.arrival + OFF);
  }
  stands(sim.walker, (tick) => way[tick - a], found.stops, true);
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
  if (found.stops) leg.steps = found.stops;
  return leg;
}

/** Cuts a walk after tick t and lets go of the rest of its way. Gives what is needed to take it back. */
export function cutWalk(sim, leg, t) {
  const { walker } = sim;
  const keep = t - leg.cellsAt;
  const old = { cells: leg.cells, to: leg.to, off: leg.off, steps: leg.steps };
  const end = leg.cells[leg.cells.length - 1];
  walker.cut(leg.cells.subarray(leg.cellsAt - leg.from), leg.cellsAt, keep);
  if (leg.off) walker.letGo(end, old.to + 1);
  leg.cells = leg.cells.subarray(0, t - leg.from + 1);
  leg.to = t;
  leg.off = false;
  const cell = (tick) => old.cells[tick - leg.from];
  stands(walker, cell, old.steps, false);
  leg.steps = old.steps?.filter(([tick]) => tick < t);
  /* A pause that was under way ends here. */
  const stays = leg.steps?.length % 2 ? [...leg.steps, [t, -1]] : leg.steps;
  stands(walker, cell, stays, true);
  return () => {
    stands(walker, cell, stays, false);
    Object.assign(leg, old);
    stands(walker, cell, old.steps, true);
    walker.take(leg.cells.subarray(leg.cellsAt - leg.from), leg.cellsAt);
    if (leg.off) walker.hold(end, leg.to + 1);
  };
}

/** Another way for somebody who is on a path at tick t. True when there is one; then the walk goes on there. */
export function turnWalk(sim, n, body, t, field, suits, more, off, stop) {
  const { walker } = sim;
  const leg = body.legs[body.legs.length - 1];
  if (!leg.cells || t < leg.cellsAt || t >= leg.to) return false;
  const c = leg.cells[t - leg.from];
  const back = cutWalk(sim, leg, t);
  const found = route(walker, n, c, t, field, false, stop);
  const way = found?.way;
  const to = way ? t + way.length - 1 : 0;
  const stuck = off && way && (!walker.free(way[way.length - 1], to + 1) || !walker.sides.mayStep(way[way.length - 1], to, to + OFF));
  if (!way || stuck || (suits && !suits(to))) {
    back();
    return false;
  }
  walker.take(way, t);
  if (off) {
    walker.hold(way[way.length - 1], to + 1);
    walker.sides.step(way[way.length - 1], to, to + OFF);
  }
  stands(walker, (tick) => way[tick - t], found.steps, true);
  const next = { kind: 'walk', from: t, to, keys: [], cellsAt: t, cells: way, off, ...more };
  if (found.steps) next.steps = found.steps;
  body.legs.push(next);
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
