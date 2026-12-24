/**
 * @file Which way a ride or thing looks (docs/turning.md): 0 south, down on the screen to the left, 1 east, 2 north, 3 west,
 * each a quarter turn on. The facts of a ride or stall are written for south; this is the one place that turns them, for
 * points, directions and tiles. A lot of `w` by `h` tiles lies `h` by `w` when it looks east or west.
 */
import { RIDES } from './rides/index.js';
import { THINGS } from './things/index.js';

/** All four ways, in the order in which the park takes them when all else is equal: those with the counter in sight first. */
const FACES = /** @type {const} */ ([0, 1, 3, 2]);
/** Ways from which the counter cannot be seen: the view shows what looks south or east. */
export const hidden = (face) => face === 2 || face === 3;

/** One step ahead of what looks this way, in tiles. */
export const AHEAD = [[0, 1], [1, 0], [0, -1], [-1, 0]];

/** @returns {[number, number]} the size of a lot of `w` by `h` as it lies */
export const turnSize = (w, h, face = 0) => (face & 1 ? [h, w] : [w, h]);

/** A point of a lot of `w` by `h` that looks south, in the lot as it lies. @returns {[number, number]} */
export function turnPoint([x, y], w, h, face = 0) {
  if (face === 1) return [y, w - x];
  if (face === 2) return [w - x, h - y];
  if (face === 3) return [h - y, x];
  return [x, y];
}

/** And back. @returns {[number, number]} */
export function unturnPoint([x, y], w, h, face = 0) {
  if (face === 1) return [w - y, x];
  if (face === 2) return [w - x, h - y];
  if (face === 3) return [y, h - x];
  return [x, y];
}

/** A direction of a lot that looks south, as it lies. @returns {[number, number]} */
export function turnDir([x, y], face = 0) {
  if (face === 1) return [y, -x];
  if (face === 2) return [-x, -y];
  if (face === 3) return [-y, x];
  return [x, y];
}

/** A heading (0 to 1 round, 0 to +x, 0.25 to +y) of something that looks south, as it lies. */
export const turnHeading = (heading, face = 0) => (heading + 1 - face / 4) % 1;

/** May this kind look another way at all? A giant lies where she lies, a station follows its track, the rest has no front. */
export function turns(kind) {
  const ride = RIDES[kind];
  return ride ? !ride.giant && kind !== 'coaster' : Boolean(THINGS[kind]?.friend);
}

/**
 * The ways that a child gets to see: those for which there are pictures (`sides` in the facts of a kind). The park chooses
 * from these, and the button "Turn" goes round them.
 * @returns {readonly (0|1|2|3)[]}
 */
export function facesOf(kind) {
  return turns(kind) && (RIDES[kind] ?? THINGS[kind]).sides === 4 ? FACES : FACES.slice(0, 1);
}

const TURNED = new Map();

/**
 * The facts of a ride as it lies there. `front` stays how deep the ride itself is, along the way it looks.
 * @param {{ kind: string, face?: number }} ride
 */
export function specOf({ kind, face }) {
  const spec = RIDES[kind];
  if (!spec || !face) return spec;
  const key = `${kind} ${face}`;
  let turned = TURNED.get(key);
  if (!turned) {
    const at = (point) => turnPoint(point, spec.w, spec.h, face);
    const [w, h] = turnSize(spec.w, spec.h, face);
    const [cx, cy] = at([spec.cx, spec.cy]);
    turned = { ...spec, w, h, cx, cy, line: spec.line.map(at), door: at(spec.door), exit: at(spec.exit) };
    TURNED.set(key, turned);
  }
  return turned;
}
