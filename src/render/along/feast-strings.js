/**
 * @file The strings of a feast as one mesh for the ride. In the park a string is a row of small pictures: a piece of
 * cord every tenth of a tile and a light on every other one. From a seat each of those would be a shape of its own, a
 * whole block of triangles for a thing of a few pixels, thousands of times. Here the cords of a string are thin rods of
 * three sides and each light a bulb of six faces that shines, all of them one drawing with the rails. Pure.
 *
 * The triangles are those of `Painter.lines`: for each corner a place, an offset that stays zero, a colour and a
 * direction. A face with no direction is drawn as a lamp (shaders.js). Six corners and six again, as rods.js reads them.
 */

/** Numbers of one corner. */
const CORNER = 12;
/** Two pieces of cord this far apart or nearer are one string: a little more than a step of any garland. */
const LINKED = 0.19;
/** A rod may leave a piece of cord this far to the side, in tiles. */
const SLACK = 0.012;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const long = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** How far `p` lies from the straight way from `a` to `b`. */
function off(p, a, b) {
  const way = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), way) / (dot(way, way) || 1)));
  return Math.hypot(p[0] - a[0] - way[0] * t, p[1] - a[1] - way[1] * t, p[2] - a[2] - way[2] * t);
}

/** The places of one string that are needed to keep its hang, from `from` to `to` without `from` itself. */
function thinned(places, from, to, into) {
  let worst = 0;
  let at = 0;
  for (let i = from + 1; i < to; i++) {
    const far = off(places[i], places[from], places[to]);
    if (far > worst) [worst, at] = [far, i];
  }
  if (worst <= SLACK) into.push(places[to]);
  else {
    thinned(places, from, at, into);
    thinned(places, at, to, into);
  }
}

/**
 * The strings that the pieces of cord make, in the order in which they were hung: from hook to hook, where a string
 * hangs highest, so that one that is left out ends on a hook and not in the air.
 * @param {number[][]} places [x, height, y] @returns {number[][][]} each with the places where it bends
 */
export function stringsOf(places) {
  const out = [];
  for (let from = 0, i = 1; i <= places.length; i++) {
    const on = i < places.length && Math.hypot(...sub(places[i], places[i - 1])) <= LINKED;
    const hook = on && i - from > 1 && i + 1 < places.length && places[i][1] > places[i - 1][1] && places[i][1] >= places[i + 1][1];
    if (on && !hook) continue;
    const to = hook ? i : i - 1;
    if (to > from) {
      const kept = [places[from]];
      thinned(places, from, to, kept);
      out.push(kept);
    }
    from = i;
  }
  return out;
}

/** A list of floats that grows. */
export function createMesh() {
  let data = new Float32Array(CORNER * 1024);
  let length = 0;
  const corner = (p, colour, facing) => {
    if (length + CORNER > data.length) {
      const next = new Float32Array(data.length * 2);
      next.set(data);
      data = next;
    }
    data.set([p[0], p[1], p[2], 0, 0, 0, colour[0], colour[1], colour[2], facing[0], facing[1], facing[2]], length);
    length += CORNER;
  };
  return {
    get data() { return data.slice(0, length); },
    get triangles() { return length / CORNER / 3; },
    /**
     * A rod of three sides along a string, `radius` thick to each side.
     * @param {number[][]} string @param {number} radius @param {number[]} colour
     */
    rod(string, radius, colour) {
      for (let i = 0; i + 1 < string.length; i++) {
        const [p, q] = [string[i], string[i + 1]];
        const along = unit(sub(q, p));
        const u = unit(cross(along, Math.abs(along[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]));
        const v = cross(along, u);
        const ring = [0, 1, 2].map((k) => {
          const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
          return [0, 1, 2].map((n) => u[n] * Math.cos(a) + v[n] * Math.sin(a));
        });
        const at = (end, side) => end.map((value, n) => value + side[n] * radius);
        for (let k = 0; k < 3; k++) {
          const [a, b] = [ring[k], ring[(k + 1) % 3]];
          const facing = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
          for (const [end, side] of [[p, a], [p, b], [q, b], [p, a], [q, b], [q, a]]) corner(at(end, side), colour, facing);
        }
      }
    },
    /**
     * A light: a little bulb of six faces round `p`, taller than wide, that shines in its colour. From a seat a light
     * of the station is near, and a bulb reads there where a flat six-sided patch did not.
     * @param {number[]} p @param {number} radius that of the piece in the park @param {number[]} colour
     */
    light(p, radius, colour) {
      const wide = radius * 0.72;
      const ring = [0, 1, 2].map((k) => [p[0] + Math.cos((k / 3) * Math.PI * 2) * wide, p[1], p[2] + Math.sin((k / 3) * Math.PI * 2) * wide]);
      const top = [p[0], p[1] + radius * 1.25, p[2]];
      const bottom = [p[0], p[1] - radius * 0.85, p[2]];
      for (let k = 0; k < 3; k++) {
        const [a, b] = [ring[k], ring[(k + 1) % 3]];
        for (const corners of [[top, b, a], [bottom, a, b]]) for (const at of corners) corner(at, colour, [0, 0, 0]);
      }
    },
  };
}
