/**
 * @file The room that the child, their car and Pip take up along a way, in which no piece of a feast may be: a string
 * over the rails, a post beside them or a light under the roof of a station that the park hangs there for its own
 * picture would go through them. Such a piece is left out of the ride; in the park it stays. Pure.
 */
import { RAIL } from '../trains/way.js';
import { inCar } from './seat.js';

/** The room is kept as small cubes of this side, in tiles. */
const V = 0.15;
/** Cubes along one side of the island and its rim, for the number of a cube. */
const ACROSS = 512;
const RIM = 8;

const key = (i, k, j) => ((k + 64) * ACROSS + j + RIM) * ACROSS + i + RIM;

/** The steps from `lo` to `hi`, both among them, no further apart than a cube. */
function steps(lo, hi) {
  const many = Math.ceil((hi - lo) / V);
  return Array.from({ length: many + 1 }, (_, i) => (many ? lo + ((hi - lo) * i) / many : lo));
}

export function createRoom() {
  const cubes = new Set();
  const cube = (v) => Math.floor(v / V);
  const has = (x, h, y) => cubes.has(key(cube(x), cube(h), cube(y)));
  return {
    add(x, h, y) {
      cubes.add(key(cube(x), cube(h), cube(y)));
    },
    /** A box round [x, h, y] of half `side` across, from `down` under it to `up` over it. */
    box(x, h, y, side, down, up) {
      for (const dh of steps(-down, up)) for (const dx of steps(-side, side)) for (const dy of steps(-side, side)) this.add(x + dx, h + dh, y + dy);
    },
    /** Whether a thing at [x, h, y] that is `half` wide to each side, from `lo` to `hi` over it, comes into the room. */
    meets(x, h, y, half = 0, lo = 0, hi = 0) {
      for (const dh of steps(lo, hi)) for (const dx of steps(-half, half)) for (const dy of steps(-half, half)) if (has(x + dx, h + dh, y + dy)) return true;
      return false;
    },
    /** Whether the way from `a` to `b`, each [x, h, y], comes into the room. */
    crosses(a, b) {
      const many = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (V / 2)));
      for (let i = 0; i <= many; i++) if (has(...[0, 1, 2].map((n) => a[n] + ((b[n] - a[n]) * i) / many))) return true;
      return false;
    },
  };
}

/** @typedef {ReturnType<typeof createRoom>} Room */

/**
 * How far a piece reaches, from its shape at its finest: half its width, and from where to where in height.
 * @param {{ data: Uint8Array, lods: number[][] }} entry
 */
export function reachOf(entry) {
  const [at, count] = entry.lods[0];
  const view = new DataView(entry.data.buffer, entry.data.byteOffset + at, count * 12);
  let half = 0;
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < count; i++) {
    const [x, h, y] = [0, 2, 4].map((k) => view.getInt16(i * 12 + k, true) / 2000);
    half = Math.max(half, Math.abs(x), Math.abs(y));
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
  }
  return { half, lo, hi };
}

/** A hat or a lantern: it goes with whoever wears it, and nowhere without them. @param {string} model */
export const isWorn = (model) => model.endsWith('-hat');

/** A room that is being made: yields between two places of the way. @typedef {Generator<void, Room, void>} Making */

/** The room of these steps, all at once. @param {Making} making */
function made(making) {
  let step = making.next();
  while (!step.done) step = making.next();
  return step.value;
}

/**
 * The room along the way of a coaster: that of the front car with who sits in it, and that of the eyes, which stay
 * behind and above it.
 * @param {ReturnType<typeof import('./seat.js').createSeat>} seat
 */
export const coasterRoom = (seat) => made(coasterRoomSteps(seat));

/** The same in steps. @param {ReturnType<typeof import('./seat.js').createSeat>} seat @returns {Making} @yields between two places of the way */
export function* coasterRoomSteps(seat) {
  const room = createRoom();
  const car = [0, 0, 0, 0, 0, 0];
  const eye = { x: 0, h: 0, y: 0, yaw: 0, pitch: 0 };
  const spot = { x: 0, h: 0, y: 0 };
  let last = null;
  for (let sec = 0; sec <= seat.seconds; sec += 1 / 30) {
    seat.car(sec, car);
    seat.eye(sec, eye, 0, 1);
    const at = [car[0], car[1], car[2], eye.x, eye.h, eye.y];
    if (last && at.every((v, i) => Math.abs(v - last[i]) < 0.07)) continue;
    last = at;
    for (const up of steps(0.1, 0.95)) {
      for (const aside of steps(-0.36, 0.36)) {
        for (const ahead of steps(-0.28, 0.28)) {
          inCar(car, aside, up, ahead, spot);
          room.add(spot.x, spot.h, spot.y);
        }
      }
    }
    room.box(eye.x, eye.h, eye.y, 0.2, 0.2, 0.2);
    yield;
  }
  return room;
}

/**
 * The room round the eyes of a seat that carries: the child's body under them and who sits beside them.
 * @param {{ seconds: number, eye(sec: number, out: any): unknown }} way
 */
export const seatRoom = (way) => made(seatRoomSteps(way));

/** The same in steps. @param {{ seconds: number, eye(sec: number, out: any): unknown }} way @returns {Making} @yields between two places of the way */
export function* seatRoomSteps(way) {
  const room = createRoom();
  const eye = { x: 0, h: 0, y: 0, yaw: 0, pitch: 0 };
  for (let sec = 0; sec <= way.seconds; sec += 0.1) {
    way.eye(sec, eye);
    room.box(eye.x, eye.h, eye.y, 0.34, 0.55, 0.15);
    yield;
  }
  return room;
}

/**
 * The room that the baskets of a train take on their rails, from over the rails to under the edge of their cloth.
 * @param {{ n: number, x: ArrayLike<number>, y: ArrayLike<number> }} line
 */
export const trainRoom = (line) => made(trainRoomSteps(line));

/** The same in steps. @param {{ n: number, x: ArrayLike<number>, y: ArrayLike<number> }} line @returns {Making} @yields between two places of the way */
export function* trainRoomSteps(line) {
  const room = createRoom();
  for (let i = 0; i <= line.n; i++) {
    room.box(line.x[i], RAIL, line.y[i], 0.34, -0.15, 1.05);
    yield;
  }
  return room;
}
