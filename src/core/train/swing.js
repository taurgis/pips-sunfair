/**
 * @file In a bend the cars swing out over the tile beside the rails. The quarters of a path that they reach are closed
 * while the train passes, like those of a crossing. A quarter beside straight rails is 0.75 away and stays open.
 */
import { N, spotOf } from '../../shared/iso.js';
import { pointAt } from './curve.js';

/**
 * A quarter whose middle is nearer than this to the middle of the rails can be touched by a car. In and near a bend
 * a car stands at a slant, so it reaches further: also somebody who turns round on a quarter leans out towards it.
 */
const REACH = 0.65;
const SWUNG = 0.8;
/** Half a car: from so near a bend the rails count as bent. */
const NEAR = 1.2;
/** How far apart the line is looked at, and from how big a gap on two parts of it are two pieces. */
const STEP = 0.25;
const APART = 1;

/**
 * @param {import('./read.js').Rails} rails
 * @returns {{ cell: number, from: number, to: number }[]} each quarter beside the rails, with a piece of the line
 */
export function swingOf(rails) {
  const on = new Set(rails.tiles);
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
          if ((u - at.x) * (u - at.x) + (v - at.y) * (v - at.y) < far * far) reach(cell, s);
        }
      }
    }
  }
  return found;
}
