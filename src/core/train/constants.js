/**
 * @file Numbers of the park train (docs/rides/park-train.md). Lengths in tiles, times in ticks.
 */

/** Eight directions: 0 to +x, then by eighths of a turn towards +y. */
export const DIR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

/** A stop: so many straight tiles of rail, of which the first four have the platform beside them. */
export const HALT = 6;
export const PLATFORM = 4;

export const ENGINE = 1.5;
export const CAR = 1.2;
export const CARS = 3;
export const LENGTH = ENGINE + CARS * CAR;
/** Two benches of two in each basket. */
export const SEATS = CARS * 4;
/**
 * The seats of one basket, each [across, ahead] from its middle, `across` to the left of the way the train points.
 * One sits a little ahead of the other: ears are wide. Seat n of a train is BENCH[n & 3] of basket n >> 2.
 */
export const BENCH = Object.freeze([[0.16, 0.26], [-0.16, 0.1], [0.16, -0.12], [-0.16, -0.27]]);

/** Tiles a tick, at most, and how much faster or slower each tick. */
export const SPEED = 1.4;
export const PULL = 0.15;
/** Ticks that it stands at a stop. */
export const STOP = 11;
/** How far the front of the engine stands past the middle of the sixth tile of a stop. */
export const PAST = 0.4;

/** A crossing is taken so many ticks before the train reaches it and after it has left it. The arms close later. */
export const BEFORE = 5;
export const AFTER = 1.6;
export const ARMS = 3.6;

/** A bend starts so far before the middle of its tile, so that it stays within that tile. */
export const CORNER = 0.5;
/** Tiles between two points of the smooth line, about. */
export const SAMPLE = 0.125;

export const MOST_TRAINS = 3;
export const FIRST_DAY = 8;
export const LEAST_STOPS = 2;
export const MOST_STOPS = 5;

/** A coaster passes over the rails and platforms of a train at least so high, in tiles. */
export const UNDER = 1.95;
