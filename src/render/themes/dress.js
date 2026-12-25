/**
 * @file Where the pieces of a theme go on one ride, stall, tree or gate: strings along its rim, something on top, two
 * things on the ground (docs/themes.md section 2). It reads only the points that the bake wrote (`BakedModel.hang`), so
 * a new ride is dressed without a line of its own.
 */

import { turnDir } from '../../shared/catalog/index.js';

/** The pieces that grow, and so wear the row of what grows. */
export const GROWN = new Set(['foot0']);

/** Bits of `how`: in the shade, and throwing no shadow. */
const SHADED = 1;
const NO_SHADOW = 8;
/** A ride without a rim gets posts in the corners of its lot, this far in, with strings at this height. */
const INSET = 0.14;
const POST_TOP = 1.42;

/**
 * @typedef {[string, number, number, number, number, number]} Piece  its name, x, height, y, front, how
 * @typedef {{ pieces: Piece[], glows: number[] }} Dressing  `glows`: five numbers each, as `Painter.frame` takes them
 * @typedef {typeof import('../../shared/themes/christmas.js').default['string']} Garland
 */

/** @returns {Dressing} */
export const newDressing = () => ({ pieces: [], glows: [] });

const hashOf = (x, y) => ((Math.round(x * 8) * 73) ^ (Math.round(y * 8) * 151)) >>> 0;

/**
 * Where a theme hangs its things on what looks another way: the facts are those of the picture that looks south.
 * @param {import('../../contracts/picture.js').BakedModel|null} facts @param {number} face
 */
export function turnedHang(facts, face) {
  if (!face || !facts?.hang) return facts;
  const at = (point) => [...turnDir([point[0], point[1]], face), ...point.slice(2)];
  const hang = Object.entries(facts.hang).map(([name, list]) => [name, list.map((item) => (Array.isArray(item[0]) ? item.map(at) : at(item)))]);
  return { ...facts, hang: /** @type {any} */ (Object.fromEntries(hang)) };
}

/** A ring is pushed out a little, so that its string does not hide in the edge of the roof. */
function outward(row) {
  const reach = row.map(([px, py]) => Math.hypot(px, py));
  const r = reach[0];
  if (r < 0.25 || reach.some((other) => Math.abs(other - r) > 0.06)) return row;
  return row.map(([px, py, h]) => [px * (1 + 0.05 / r), py * (1 + 0.05 / r), h]);
}

/**
 * A string from hook to hook that hangs through a little.
 * @param {Dressing} into @param {number[][]} row points [x, y, height] from the middle @param {number} x @param {number} y
 * @param {Garland} garland @param {{ bows?: boolean, cord?: boolean, sag?: number }} how
 */
function string(into, row, x, y, garland, { bows = true, cord = true, sag = garland.sag } = {}) {
  let n = 0;
  for (let i = 0; i + 1 < row.length; i++) {
    const [ax, ay, ah] = row[i];
    const [bx, by, bh] = row[i + 1];
    const long = Math.hypot(bx - ax, by - ay, bh - ah);
    const count = Math.max(1, Math.round(long / garland.step));
    for (let j = 0; j < count; j++, n++) {
      const u = j / count;
      const dip = sag * Math.min(1, long) * 4 * u * (1 - u);
      const px = x + ax + (bx - ax) * u;
      const py = y + ay + (by - ay) * u;
      const height = ah + (bh - ah) * u - dip - 0.03;
      if (cord) into.pieces.push(['cord', px, height, py, 0.07, NO_SHADOW]);
      if (n % garland.every === 0) into.pieces.push([garland.lights[(n / garland.every) % garland.lights.length], px, height - 0.04, py, 0.15, NO_SHADOW]);
    }
    if (bows && i % garland.hook === 0) into.pieces.push(['hang', x + ax, ah - 0.05, y + ay, 0.22, NO_SHADOW]);
  }
}

/** The highest of some points, or nothing. */
const highest = (points) => points?.reduce((best, p) => (!best || p[2] > best[2] ? p : best), null);

/** Up to two points on the ground, as far apart as they come. */
function apart(points = []) {
  if (points.length < 2) return points;
  let best = [points[0]];
  let far = 0;
  for (const a of points) {
    for (const b of points) {
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d > far) [far, best] = [d, [a, b]];
    }
  }
  return best;
}

/** Something on top, the heart of a wheel or of a gate, and two things on the ground. */
function corners(into, hang, x, y) {
  const top = highest(hang.top);
  if (top && top[2] > 1.2) into.pieces.push(['top', x + top[0], top[2], y + top[1], 0.12, NO_SHADOW]);
  const front = highest(hang.front);
  if (front && front[2] >= 1.3) into.pieces.push(['hub', x + front[0], front[2], y + front[1], 0.5, NO_SHADOW]);
  apart(hang.foot).forEach(([px, py], i) => into.pieces.push([`foot${i}`, x + px, 0, y + py, 0, SHADED]));
}

/**
 * Posts in three corners of a lot, with strings over the left and the back. The two sides towards the child stay open,
 * so that no string hangs before a rider. No post where a booth stands.
 */
function posts(into, x, y, lot, booth, garland) {
  const [x0, y0, x1, y1] = [x - lot.cx + INSET, y - lot.cy + INSET, x - lot.cx + lot.w - INSET, y - lot.cy + lot.h - INSET];
  const at = [[x0, y1], [x0, y0], [x1, y0]];
  for (const [px, py] of at) {
    if (!booth.some(([bx, by]) => Math.hypot(px - x - bx, py - y - by) < 0.6)) into.pieces.push(['post', px, 0, py, 0, SHADED]);
  }
  string(into, at.map(([px, py]) => [px - x, py - y, POST_TOP]), x, y, garland, { sag: 0.12 });
}

/**
 * A ride at [x, y], its middle. `lot`: its `RideSpec`.
 * @param {Dressing} into @param {import('../../contracts/picture.js').BakedModel|null} facts
 * @param {{ x: number, y: number, lot: { w: number, h: number, cx: number, cy: number }, garland: Garland }} at
 */
export function ride(into, facts, { x, y, lot, garland }) {
  const hang = facts?.hang ?? {};
  if (hang.rim) for (const row of hang.rim) string(into, outward(row), x, y, garland);
  else posts(into, x, y, lot, (hang.top ?? []).filter((p) => p[2] < 1.2), garland);
  corners(into, hang, x, y);
  const [rx, ry] = [lot.w * 0.34, lot.h * 0.3];
  for (const [dx, dy, h, r, strong] of [[rx, ry, 1, 2.1, 0.55], [rx, -ry, 1, 2.1, 0.5], [-rx, ry, 1, 2.1, 0.55], [0, 0, 1.8, 2.8, 0.4]]) {
    into.glows.push(x + dx, h, y + dy, r, strong);
  }
}

/** A stall or a shed with a roof: a string round it, without bows. */
export function roofed(into, facts, x, y, garland) {
  const rim = facts?.hang?.rim;
  if (!rim) return;
  for (const row of rim) if (row[0][2] > 0.6) string(into, outward(row), x, y, garland, { bows: false });
  into.glows.push(x + 0.3, 0.8, y + 0.3, 1.8, 0.5);
}

/** The gate: strings, stars on its towers, a wreath with a star in the middle and presents at its feet. */
export function gate(into, facts, x, y, garland) {
  const hang = facts?.hang ?? {};
  for (const row of hang.rim ?? []) string(into, row, x, y, garland);
  for (const [px, py, h] of hang.top ?? []) if (h > 3) into.pieces.push(['top', x + px, h, y + py, 0.12, NO_SHADOW]);
  corners(into, { front: hang.front, foot: hang.foot }, x, y);
  into.glows.push(x, 1.4, y + 1, 3.6, 0.6);
}

/** Lights along a rim without a cord: a fence, a hedge, a string of bulbs. */
export function edged(into, facts, x, y, garland) {
  for (const row of facts?.hang?.rim ?? []) string(into, row, x, y, garland, { bows: false, cord: false, sag: 0 });
}

/** A tree: lights on the side that the child sees, along its rim or in a spiral. Two trees in three wear them. */
export function tree(into, facts, x, y, garland) {
  const tall = facts?.tall ?? 0;
  if (tall < 1.4 || hashOf(x, y) % 3 === 0) return;
  const rim = facts?.hang?.rim;
  const lights = garland.lights;
  const hang = (i, dx, dy, height) => {
    if (dx + dy > -0.2) into.pieces.push([lights[i % lights.length], x + dx, height, y + dy, 0.3, NO_SHADOW]);
  };
  if (rim) rim.flat().forEach(([px, py, h], i) => hang(i, px * 0.96, py * 0.96, h));
  else {
    for (let i = 0; i < 14; i++) {
      const u = 0.18 + (0.7 * i) / 14;
      const r = 0.46 * (1 - u) + 0.05;
      hang(i, Math.sin(i * 2.4) * r, Math.cos(i * 2.4) * r, u * tall);
    }
  }
  into.glows.push(x + 0.2, 0.7, y + 0.2, 1.5, 0.35);
}

/** A rim of snow and holly round a flower bed. */
export function bed(into, x, y) {
  into.pieces.push(['rim', x, 0, y, 0, NO_SHADOW]);
}

/** A wreath on a lamp post. */
export function lamp(into, facts, x, y) {
  const [px, py, h] = facts?.hang?.post?.[0] ?? [0, 0, 0.7];
  into.pieces.push(['lamp', x + px + 0.07, h, y + py + 0.07, 0.2, NO_SHADOW]);
  into.glows.push(x, 0.5, y, 1.7, 0.5);
}

/** The great thing in the middle of the park. */
export function wonder(into, x, y) {
  into.glows.push(x + 1.4, 0.4, y + 1.4, 3, 0.8, x, 2.4, y, 3.6, 0.7, x - 1, 1.2, y + 1.2, 2.6, 0.6, x + 1.2, 1.2, y - 1, 2.6, 0.6);
}
