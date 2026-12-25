/**
 * @file The live parts of one train at one moment, for `Painter.live`: the kettle with its lid, driver, wheels and
 * rods, and three baskets on wheels of their own. The same list and objects are used in every frame.
 *
 * Far out a train is one plain shape for the kettle and one for each basket, and a block for each rider: wheels, rods,
 * lid and driver are left out (`RidePart.far`, art/models/train/far.js).
 */
import { BENCH, passes } from '../../core/train/index.js';
import { TRAIN, HANG } from './numbers.js';
import { AXLES, RAIL, onLine, place, rolled, turnOf, unitAt } from './way.js';

const TAU = Math.PI * 2;
const W = TRAIN.wheel;
/** Ticks before a crossing at which the kettle whistles and its lid hops. */
export const WHISTLE = 2.4;

export const TRAIN_MODELS = Object.freeze([
  'train-kettle', 'train-lid', 'train-driver', 'train-basket', 'train-axle', 'train-axle-big', 'train-rod',
  'train-post', 'train-arm', 'train-puff', 'train-stop',
  ...['duck', 'hedgehog', 'mole', 'mouse', 'penguin', 'rabbit'].flatMap((animal) => [`train-${animal}`, `train-${animal}-far`]),
  'train-kettle-far', 'train-basket-far',
]);
const BASKETS = ['c0', 'c1', 'c2'];

/** A list of live parts that is filled anew for every frame, about a middle in the park. */
export function createPartList() {
  const list = [];
  const self = {
    list,
    count: 0,
    x: 0,
    y: 0,
    /** Where it belongs, for what runs about (`Painter.live`). @type {{ x: number, y: number }|undefined} */
    home: undefined,
    start(x, y) {
      self.x = x;
      self.y = y;
      self.count = 0;
    },
    /** A part at [x, y] in the park. @returns {object} the part, to say what else it does */
    add(model, frame, x, y, height, turn) {
      const part = (list[self.count++] ??= { model: '', frame: '', x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, live: true });
      part.model = model;
      part.frame = frame;
      part.x = x - self.x;
      part.y = y - self.y;
      part.height = height;
      part.turn = turn;
      part.pitch = 0;
      part.roll = 0;
      part.far = undefined;
      part.paint = undefined;
      part.on = undefined;
      part.joins = undefined;
      part.hang = undefined;
      return part;
    },
  };
  return self;
}

const UNIT = { x: 0, y: 0, dx: 1, dy: 0, s: 0 };
const AT = { x: 0, y: 0, dx: 1, dy: 0 };
const PIN = { x: 0, y: 0 };

/** The wheels of unit `n`, which follows the part `on`. Each axle is on the line by itself. */
function axles(parts, line, far, unit, n, on) {
  const list = AXLES[n ? 1 : 0];
  for (let i = 0; i < list.length; i++) {
    const big = !n && i < 2;
    onLine(line, unit.s + list[i], AT);
    const part = parts.add(big ? 'train-axle-big' : 'train-axle', 'e', AT.x, AT.y, RAIL + (big ? W.big : W.small), turnOf(AT.dx, AT.dy));
    part.pitch = rolled(far, big ? W.big : W.small);
    part.far = '';
    part.on = on;
    part.joins = on;
  }
}

/** The two rods that go round with the pins of the big wheels, one side a quarter turn after the other. */
function rods(parts, unit, far, on) {
  const [front, back] = TRAIN.engine.big;
  const turn = turnOf(unit.dx, unit.dy);
  const whole = rolled(far, W.big);
  for (const side of [1, -1]) {
    const angle = (whole + (side > 0 ? 0 : 0.25)) * TAU;
    place(unit, side * (TRAIN.gauge + 0.05), (front + back) / 2 + Math.sin(angle) * W.pin, PIN);
    const part = parts.add('train-rod', 'e', PIN.x, PIN.y, RAIL + W.big + Math.cos(angle) * W.pin, turn);
    part.far = '';
    part.on = on;
    part.joins = on;
  }
}

/**
 * The lid dances, as on a kettle that boils, and hops before a crossing.
 * @param {number} soon ticks until the whistle of a crossing is over, or -1
 */
function lid(parts, unit, turn, seconds, soon, calm, on) {
  const [ahead, high] = TRAIN.lid;
  place(unit, 0, ahead, PIN);
  const hop = soon >= 0 ? Math.abs(Math.sin(seconds * 11)) * 0.06 : 0;
  const bob = calm ? 0 : Math.max(0, Math.sin(seconds * 9)) * 0.014 + hop;
  const part = parts.add('train-lid', 'e', PIN.x, PIN.y, RAIL + high + bob, turn);
  if (!calm) part.roll = Math.sin(seconds * 7) * (soon >= 0 ? 0.03 : 0.012);
  part.far = '';
  part.on = on;
  part.joins = on;
}

/**
 * The kettle and the baskets of a train that is at `at`. Fills `units`, the place in the list of each unit, for
 * whoever sits in it. `soon`: as for the lid.
 */
export function addTrain(parts, rails, at, seconds, soon, calm, units) {
  const line = rails.line;
  for (let n = 0; n < 4; n++) {
    unitAt(line, at.head, n, UNIT);
    const turn = turnOf(UNIT.dx, UNIT.dy);
    const on = parts.count;
    units[n] = on;
    const unit = parts.add(n ? 'train-basket' : 'train-kettle', n ? BASKETS[n - 1] : 'e', UNIT.x, UNIT.y, RAIL, turn);
    unit.hang = n ? HANG.basket : HANG.engine;
    unit.far = n ? 'train-basket-far' : 'train-kettle-far';
    axles(parts, line, at.far, UNIT, n, on);
    if (n) continue;
    rods(parts, UNIT, at.far, on);
    lid(parts, UNIT, turn, seconds, soon, calm, on);
    place(UNIT, 0, TRAIN.driver[0], PIN);
    const driver = parts.add('train-driver', 'e', PIN.x, PIN.y, RAIL + TRAIN.driver[1], turn);
    driver.far = '';
    driver.on = on;
  }
}

/** Ticks left of the whistle before a crossing at tick t, or -1. `times`: the passes of each crossing. */
export function whistling(times, t) {
  for (const list of times) {
    for (const [enter] of list) if (t >= enter - WHISTLE && t < enter) return enter - t;
  }
  return -1;
}

/** When the train is on each crossing of its rails, for the whole day. */
export const crossingTimes = (rails, day) => rails.crossings.map((crossing) => passes(rails, day, crossing));

/** Where seat `seat` of a train is: [x, y, height, turn], and the unit it is in. */
export function seatOf(rails, head, seat, out) {
  const car = (seat >> 2) % 3;
  const [across, ahead] = BENCH[seat & 3];
  unitAt(rails.line, head, car + 1, UNIT);
  place(UNIT, across, ahead, PIN);
  out[0] = PIN.x;
  out[1] = PIN.y;
  out[2] = RAIL + TRAIN.basket.bench;
  out[3] = turnOf(UNIT.dx, UNIT.dy);
  out[4] = car + 1;
  return out;
}
