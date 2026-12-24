/**
 * @file The paths that a child laid and that grew by themselves. A tile can be a path more than once in a day, so
 * a stay keeps the earlier stretches in `before`: what was, stays. Stays are never changed in place.
 */

/** @returns {[number, number][]} the stretches of one path tile, the last one perhaps without an end */
const stretches = (stay) => [...(stay.before ?? []), /** @type {[number, number]} */ ([stay.opens, stay.until ?? Infinity])];

/** One stay from stretches in the order of time, or null when nothing is left. Stretches that touch become one. */
export function stayOf(list) {
  const joined = [];
  for (const [from, to] of list) {
    if (to <= from) continue;
    const last = joined[joined.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else joined.push([from, to]);
  }
  const now = joined.pop();
  if (!now) return null;
  const stay = /** @type {{ opens: number, until?: number, before?: [number, number][] }} */ ({ opens: now[0] });
  if (now[1] !== Infinity) stay.until = now[1];
  if (joined.length) stay.before = joined;
  return stay;
}

function put(paths, tile, stay) {
  if (stay) paths.set(tile, stay);
  else paths.delete(tile);
}

/** Lays a path tile from tick `at`. */
export function layPath(paths, tile, at) {
  const stay = paths.get(tile);
  if (stay && stay.until === undefined) return;
  put(paths, tile, stayOf([...(stay ? stretches(stay) : []), [at, Infinity]]));
}

/** Takes a path tile away from tick `at`. */
export function liftPath(paths, tile, at) {
  const stay = paths.get(tile);
  if (stay) put(paths, tile, stayOf(stretches(stay).map(([from, to]) => [Math.min(from, at), Math.min(to, at)])));
}

/** The sun was let go at `u`: what was laid later is there from u on, what was taken away is gone from u on. */
export function carryPaths(paths, u) {
  let changed = false;
  for (const [tile, stay] of paths) {
    if (stay.opens <= u && (stay.until === undefined || stay.until <= u)) continue;
    changed = true;
    put(paths, tile, stayOf(stretches(stay).map(([from, to]) => [Math.min(from, u), to === Infinity ? to : Math.min(to, u)])));
  }
  return changed;
}
