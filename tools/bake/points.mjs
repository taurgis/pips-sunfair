/** @file What the bake writes down about places on a model: seats, lamps, hats, points for a theme and the outline. */
import { FLOOR } from './triangles.mjs';

const round = (v) => Math.round(v * 1000) / 1000;
const place = (m) => [round(m.x), round(m.y), round(m.height), round(m.turn)];

export const seatsOf = (markers) => markers.filter((m) => m.kind === 'seat').map((m) => [...place(m), m.way]);
export const lampsOf = (markers) =>
  markers.filter((m) => m.kind === 'lamp').map((m) => [round(m.x), round(m.y), round(m.height), round(m.radius)]);
export const headOf = (markers) => markers.filter((m) => m.kind === 'head').map(place)[0];

/** The points of one frame that stands still, by kind. A rim stays a row. */
export function hangOf(markers) {
  const rows = new Map();
  for (const m of markers.filter((k) => k.kind === 'rim')) rows.set(m.row, [...(rows.get(m.row) ?? []), place(m)]);
  const kind = (name, make = place) => markers.filter((m) => m.kind === name).map(make);
  const top = kind('top', (m) => [round(m.x), round(m.y), round(m.height), round(m.width)]);
  const hang = { rim: [...rows.values()], top, post: kind('post'), front: kind('front'), foot: kind('foot') };
  const filled = Object.entries(hang).filter(([, list]) => list.length);
  return filled.length ? Object.fromEntries(filled) : undefined;
}

/** A square of the ground, in tiles. */
const CELL = 0.1;
/** The part of the air that a visitor's body fills. */
const [LOW, HIGH] = [0.04, 0.6];

/** Marks the squares under all of the model that is at a visitor's height. */
export function cover({ position, flags }, cells = new Set()) {
  for (let t = 0; t < flags.length; t++) {
    if (flags[t] & FLOOR) continue;
    const p = position.subarray(t * 9, t * 9 + 9);
    if (Math.max(p[1], p[4], p[7]) < LOW || Math.min(p[1], p[4], p[7]) > HIGH) continue;
    const longest = Math.max(
      Math.hypot(p[3] - p[0], p[5] - p[2]),
      Math.hypot(p[6] - p[3], p[8] - p[5]),
      Math.hypot(p[0] - p[6], p[2] - p[8]),
      Math.abs(p[4] - p[1]),
      Math.abs(p[7] - p[1]),
    );
    const n = Math.max(1, Math.ceil(longest / (CELL / 2)));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; i + j <= n; j++) {
        const a = i / n, b = j / n, c = 1 - a - b;
        const height = a * p[1] + b * p[4] + c * p[7];
        if (height < LOW || height > HIGH) continue;
        const x = Math.floor((a * p[0] + b * p[3] + c * p[6]) / CELL);
        const y = Math.floor((a * p[2] + b * p[5] + c * p[8]) / CELL);
        cells.add(`${x},${y}`);
      }
    }
  }
  return cells;
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** All squares that cannot be reached from outside, and among them those on the edge. */
export function closed(cells) {
  if (!cells.size) return { inside: new Set(), outline: [] };
  const list = [...cells].map((k) => k.split(',').map(Number));
  const [left, right] = [Math.min(...list.map((c) => c[0])) - 1, Math.max(...list.map((c) => c[0])) + 1];
  const [top, bottom] = [Math.min(...list.map((c) => c[1])) - 1, Math.max(...list.map((c) => c[1])) + 1];
  const outside = new Set([`${left},${top}`]);
  const open = [[left, top]];
  while (open.length) {
    const [x, y] = open.pop();
    for (const [a, b] of SIDES) {
      const [u, v] = [x + a, y + b];
      const key = `${u},${v}`;
      if (u < left || u > right || v < top || v > bottom || outside.has(key) || cells.has(key)) continue;
      outside.add(key);
      open.push([u, v]);
    }
  }
  const inside = new Set();
  const outline = [];
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (outside.has(`${x},${y}`)) continue;
      inside.add(`${x},${y}`);
      if (SIDES.some(([a, b]) => outside.has(`${x + a},${y + b}`))) outline.push([round((x + 0.5) * CELL), round((y + 0.5) * CELL)]);
    }
  }
  return { inside, outline };
}

export const isInside = (inside, x, y) => inside.has(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`);
