/**
 * @file In a bend the cars swing out over the tile beside the rails. The quarters of a path that they reach are closed
 * while the train passes, like those of a crossing. A quarter beside straight rails is 0.75 away and stays open.
 *
 * The way to a platform is looked at more closely. The train passes it again just after it has stood there, so a
 * quarter of it that is closed for nothing would keep its riders from ever getting off.
 */
import { N, spotOf } from '../../shared/iso.js';
import { pointAt } from './curve.js';
import { CAR, ENGINE } from './constants.js';

/**
 * A quarter whose middle is nearer than this to the middle of the rails can be touched by a car. In and near a bend
 * a car stands at a slant, so it reaches further: also somebody who turns round on a quarter leans out towards it.
 */
const REACH = 0.65;
const SWUNG = 0.8;
/** Half a car: from so near a bend the rails count as bent. */
const NEAR = 1.2;
/** The engine and a car, each with half the way between its wheels. */
const PARTS = [[ENGINE, 0.5], [CAR, 0.4]];
/** Beside the middle of a car, and ahead of its end, a body is touched; and so much more to be sure. */
const BESIDE = 0.5;
const AHEAD = 0.14;
const SURE = 0.12;
/** How far apart the line is looked at, and from how big a gap on two parts of it are two pieces. */
const STEP = 0.25;
const APART = 1;

/** Whether an engine or a car whose middle is at place `s` touches somebody at (u, v). */
function touches(line, s, u, v) {
  const [a, b] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  return PARTS.some(([length, wheels]) => {
    pointAt(line, s - wheels, a);
    pointAt(line, s + wheels, b);
    const long = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)) || 1;
    const [dx, dy] = [(b.x - a.x) / long, (b.y - a.y) / long];
    const [x, y] = [u - (a.x + b.x) / 2, v - (a.y + b.y) / 2];
    return Math.abs(x * dx + y * dy) < length / 2 + AHEAD + SURE && Math.abs(y * dx - x * dy) < BESIDE + SURE;
  });
}

/**
 * @param {import('./read.js').Rails} rails
 * @returns {{ cell: number, from: number, to: number }[]} each quarter beside the rails, with a piece of the line
 */
export function swingOf(rails) {
  const on = new Set(rails.tiles);
  const gates = new Set(rails.stops.map((stop) => stop.gate));
  /** @type {Map<number, { cell: number, from: number, to: number }>} the last piece of each quarter */
  const last = new Map();
  const found = [];
  const at = { x: 0, y: 0 };
  const reach = (cell, s) => {
    const piece = last.get(cell);
    if (piece && s - piece.to <= APART) piece.to = s;
    else {
      const made = { cell, from: s, to: s };
      last.set(cell, made);
      found.push(made);
    }
  };
  const [a, b] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  const bent = (s) => {
    pointAt(rails.line, s - NEAR, a);
    pointAt(rails.line, s + NEAR, b);
    return Math.abs((at.x - a.x) * (b.y - at.y) - (at.y - a.y) * (b.x - at.x)) > 0.01;
  };
  for (let s = 0; s <= rails.line.length; s += STEP) {
    pointAt(rails.line, s, at);
    const far = bent(s) ? SWUNG : REACH;
    for (let y = Math.floor(at.y - far); y <= Math.floor(at.y + far); y++) {
      for (let x = Math.floor(at.x - far); x <= Math.floor(at.x + far); x++) {
        const tile = y * N + x;
        if (x < 0 || y < 0 || x >= N || y >= N || on.has(tile)) continue;
        for (let cell = tile * 4; cell < tile * 4 + 4; cell++) {
          const [u, v] = spotOf(cell);
          if ((u - at.x) * (u - at.x) + (v - at.y) * (v - at.y) < far * far && (!gates.has(tile) || touches(rails.line, s, u, v))) reach(cell, s);
        }
      }
    }
  }
  return found;
}
