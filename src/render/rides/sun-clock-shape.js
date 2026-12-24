/**
 * @file The measures of the Sun Clock (docs/rides/sun-clock.md), which the pictures, the moving parts and the walk of
 * the riders all read, so that nobody sits in a wall or walks through a post. Tiles from the middle of the ride: x to
 * the right and down on the screen, y to the left and down, height up.
 *
 * The house is turned to face whoever looks: its own places are [across, to the front], turned by `HOUSE`.
 */
import spec from '../../shared/catalog/rides/sun-clock.js';

const TAU = Math.PI * 2;

/** How far the house is turned, in turns (0.62 rad). */
export const HOUSE = 0.0987;
const COS = Math.cos(HOUSE * TAU);
const SIN = Math.sin(HOUSE * TAU);

/** A place of the house, `across` and `front` of its middle, as [x, y] of the ride. */
export const fromHouse = (across, front) => [across * COS + front * SIN, -across * SIN + front * COS];

/* ------------------------------------------------------------------ heights */

/** The floor of a cabin standing on its landing, and at the window. */
export const LOW = 0.31;
export const HIGH = 3.82;
/** At the window one cabin goes this far down and the other up. */
export const BOB = 0.24;
/** The floor of the balcony, where the animal of the hour walks. */
export const BALCONY = 4.12;
/** The ridge of the roof. */
export const RIDGE = 7.4;
/** The eaves, and how far the roof reaches to both sides of the house. */
export const EAVE = 6.05;
export const ROOF_HALF = 2.25;
/** Where the cables go over their wheels, under the roof. */
export const WHEEL = 5.98;

/* ------------------------------------------------------------------ the two cabins */

/** Where the cables hang, from the middle of the house. The cabins are world-square, so that the lot holds them. */
const ACROSS = 2.0;
const FRONT = 0.3;
// The right one a little nearer, so that its bowl clears the fence.
export const CABINS = /** @type {[number, number][]} */ ([fromHouse(-ACROSS, FRONT), fromHouse(ACROSS - 0.05, FRONT)]);
/**
 * The floor of a cabin, its posts (on the diagonals), where its cap begins and its top, all above its floor, and how
 * deep its bowl reaches below the floor. Together a pine cone, open round between floor and cap.
 */
export const CABIN = { floor: 0.55, rim: 0.64, post: 0.64, posts: 1.08, top: 1.72, deep: 0.28 };
/** The two benches, `aside` of the middle of the cabin: planks to walk over, and to sit on. */
export const BENCH = { aside: 0.26, width: 0.24, depth: 0.72, height: 0.14 };
/** How high above the floor of the cabin somebody sits: a sitting figure reaches 0.044 below its seat. */
export const SEAT_UP = BENCH.height + 0.044;
/** Seats to the side of the middle of a cabin, and to the front or back. Two on a bench face the two opposite. */
export const SEAT = { aside: 0.26, along: 0.21 };

/*
 * The even seats are in the left cabin, which is entered from the +x side and left to -x; the odd ones in the right one,
 * entered from the front and left to -x. So those who get on take the two in turn and they hang in balance. In each, in
 * the order of their numbers, riders come in to the far seats first and leave the near seats first, so that nobody walks
 * through somebody who sits.
 */
const PLACES = [[[-1, 1], [-1, -1], [1, 1], [1, -1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]]];

/** Seat `n`: which cabin, its place from the middle of that cabin and the way it looks (to the other bench). */
export const seatPlace = (n) => {
  const cabin = n % 2;
  const [side, along] = PLACES[cabin][(n % 8) >> 1];
  return { cabin, dx: side * SEAT.aside, dy: along * SEAT.along, turn: side < 0 ? 0.25 : 0.75 };
};

/* ------------------------------------------------------------------ the walk */

/** The gate to get on and the gate to get off, from the middle of the ride. */
export const DOOR = /** @type {[number, number]} */ ([spec.door[0] - spec.cx, spec.door[1] - spec.cy]);
export const EXIT = /** @type {[number, number]} */ ([spec.exit[0] - spec.cx, spec.exit[1] - spec.cy]);
/** The round step under each cabin: a ring, so that the tip of the cabin's bowl has room in its middle. */
export const LANDING = { r: 0.66, hole: 0.52, height: 0.16 };

/** The corners that somebody walks by, from the gate to seat `n` or from seat `n` to the gate, seat included. */
export function walkPoints(side, n) {
  const { cabin, dx, dy } = seatPlace(n);
  const [cx, cy] = CABINS[cabin];
  const sit = [cx + dx, cy + dy];
  if (side === 'in') {
    // the left cabin is entered along x, the right one along y
    return cabin === 0 ? [DOOR, [cx + 0.8, cy + dy], sit] : [DOOR, [cx + dx, cy + 0.8], sit];
  }
  const out = [cx - 0.78, cy + dy];
  return cabin === 0 ? [sit, out, EXIT] : [sit, out, [0.9, 0.35], [0.45, 1.3], [-0.55, 1.96], [-2.05, 2.08], EXIT];
}

/* ------------------------------------------------------------------ the clock */

/** The dial: its middle above the ground, in front of the house, and the radius of its face and its rays. */
export const DIAL = { height: 5.18, front: 0.56, r: 0.63, rays: 0.81 };
/** The two doors of the balcony: the middle of each, across the house, their size and the wall they are in. */
export const DOORS = { across: 0.95, width: 0.46, height: 0.74, front: 0.53 };
/** A piece of cable is this long. No shorter than from the wheel down into a cap at the top, where what is over is hidden. */
export const PIECE = 0.8;
/** The little window of the bird above the dial. */
export const BIRD = { height: 6.22, front: 0.5 };
/** Where the pendulum hangs, how long it is to the middle of its disc, and how far it swings to each side, in turns. */
export const PENDULUM = { height: 3.82, front: 0.62, length: 2.35, swing: 0.038, seconds: 2.6 };
/** The balcony: half as wide, and how far to the front its edge comes in the middle. */
export const PORCH = { half: 1.24, back: 0.5, front: 1.36 };
/** How far to the front the edge of the balcony is, `across` from the middle. */
export const porchEdge = (across) => PORCH.back + (PORCH.front - PORCH.back) * Math.sqrt(Math.max(0, 1 - (across / PORCH.half) ** 2));
