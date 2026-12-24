/**
 * @file The measures of the caterpillar train that its movement, its models and its tests share: where each ring
 * stands, the seats, the rounded shape of a ring seen from above and where the tunnel of one big leaf stands. In tiles.
 */
import { MIDDLE_Y, RADIUS } from './caterpillar-track.js';
import { BESIDE } from '../../shared/seats.js';

/** Where each ring of the train is along the track when it stands in the station. `half`: from its middle to an axle. */
export const HEAD = Object.freeze({ at: 4.91, half: 0.15 });
export const NECK = Object.freeze({ at: 4.37, half: 0.22 });
/** The four wagons, the last one first. */
export const WAGONS = Object.freeze([0.92, 1.78, 2.64, 3.5].map((at) => Object.freeze({ at, half: 0.22 })));
/** Half the length of a wagon or the neck, along the train. */
export const HALF_WAGON = 0.4;

/** Where the lap bar hinges, on the lip of a wagon: how high and how far to the front of its middle. */
export const HINGE = { height: 0.45, along: 0.31 };
/** The seat in a wagon: this far to each side of its middle and this far back, and the height of its floor. */
export const SEAT = Object.freeze({ aside: BESIDE / 2, back: 0.04, height: 0.32 });
/** The floor of the station, level with the floor of the wagons. */
export const PLATFORM = 0.22;

/** Half the width of a wagon and of the neck, and the radius of the head. */
export const HALF_WIDTH = 0.37;
export const HALF_HEAD = 0.41;
/** How round a ring is from above: 2 an oval, higher squarer. */
const ROUNDNESS = 2.2;

/** A point on the outline of a ring at the angle `a` (0 to 2π), as [along, aside] from its middle. */
export function edge(a, halfLength, halfWidth) {
  const cut = (v) => Math.sign(v) * Math.abs(v) ** (2 / ROUNDNESS);
  return [cut(Math.cos(a)) * halfLength, cut(Math.sin(a)) * halfWidth];
}

/**
 * The outline of a ring whose middle is at [x, y] and that runs at `turn` (0 looks to +y), as points [x, y].
 * @returns {[number, number][]}
 */
export function footprint(x, y, turn, halfLength, halfWidth) {
  const fx = Math.sin(turn * Math.PI * 2);
  const fy = Math.cos(turn * Math.PI * 2);
  return Array.from({ length: 20 }, (_, i) => {
    const [along, aside] = edge((i / 20) * Math.PI * 2, halfLength, halfWidth);
    return [x + fx * along - fy * aside, y + fy * along + fx * aside];
  });
}

/**
 * The tunnel: a leaf bent over the back straight. `x`, `halfLength`: where it lies along the straight. `half`: from
 * the middle of the track to where it comes down, on both sides. `clear`: how high it is inside above the ground.
 */
export function tunnel() {
  const x = 0.3;
  const halfLength = 0.7;
  const half = 0.45;
  const clear = 1.62;
  const thick = 0.02;
  const middle = MIDDLE_Y - RADIUS;
  const legs = /** @type {[number, number][]} */ ([-1, 1].flatMap((side) => [-1, 1].map((end) => [x + end * halfLength, middle + side * half])));
  /** How high the leaf is inside, `aside` from the middle of the track: flat on top, steep at the sides. */
  const arch = (aside) => clear * Math.max(0, 1 - (aside / half) ** 4) ** 0.25;
  return { x, halfLength, half, clear, thick, middle, legs, arch };
}
