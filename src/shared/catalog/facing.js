/**
 * @file Which way a ride or thing looks (docs/turning.md): to the south, down on the screen to the left, or to the east,
 * down to the right. Never away from the child. What looks east is the same thing with x and y changed places, so there is
 * one set of facts and one picture for both.
 */
import { RIDES } from './rides/index.js';

/** `Stay.face`: 1 looks east; not there: south. */
export const EAST = 1;

/** @param {[number, number]} at @returns {[number, number]} the same place seen the other way round */
export const swap = ([x, y]) => [y, x];

const TURNED = new Map();

/**
 * The facts of a ride as it stands there. `front` stays how deep the ride itself is, along the way it looks.
 * @param {{ kind: string, face?: number }} ride
 */
export function specOf({ kind, face }) {
  const spec = RIDES[kind];
  if (!spec || face !== EAST) return spec;
  let turned = TURNED.get(kind);
  if (!turned) {
    turned = {
      ...spec, w: spec.h, h: spec.w, cx: spec.cy, cy: spec.cx, line: spec.line.map(swap), door: swap(spec.door), exit: swap(spec.exit),
    };
    TURNED.set(kind, turned);
  }
  return turned;
}

/** Rides that look one way only: a giant lies where she lies, and a station follows its track. */
export const turns = (kind) => (RIDES[kind] ? !RIDES[kind].giant && kind !== 'coaster' : true);
