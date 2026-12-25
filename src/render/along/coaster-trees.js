/**
 * @file What was planted beside the rails of a coaster, in the ride along: a tree whose crown would come into the car,
 * or into who sits in it, is left out of the ride, as the train ride leaves it out. In the park it stays.
 */
import { inCar } from './seat.js';
import { CROWNS } from './who.js';

/** The room of the car in its own space, as places aside, up and ahead: the car and the heads over it. */
const ROOM = [-0.4, 0, 0.4].flatMap((aside) => [0.1, 0.45, 0.8].flatMap((up) => [-0.3, 0.05, 0.39].map((ahead) => [aside, up, ahead])));
/** Seconds between two places of the way that are looked at, and so much is kept clear round a crown. */
const STEP = 0.05;
const SPARE = 0.1;
/** A crown is measured in slices of this height. */
const SLICE = 0.1;

/** How far a model reaches from its trunk at each height, a slice at a time, and the furthest of all. */
function crownOf(entry) {
  const [at, count] = entry.lods[0];
  const view = new DataView(entry.data.buffer, entry.data.byteOffset + at, count * 12);
  const slices = [];
  let far = 0;
  for (let i = 0; i < count; i++) {
    const [x, h, y] = [0, 2, 4].map((k) => view.getInt16(i * 12 + k, true) / 2000);
    const slice = Math.max(0, Math.floor(h / SLICE));
    const out = Math.hypot(x, y);
    slices[slice] = Math.max(slices[slice] ?? 0, out);
    far = Math.max(far, out);
  }
  return { slices, far };
}

/**
 * Whether the tree of `model` that stands at x, h, y is in the way of the ride of `seat` (seat.js).
 * @param {any} shapes
 * @param {{ seconds: number, car(sec: number, out: number[]): number[] }} seat
 */
export function treeRoom(shapes, seat) {
  const crowns = new Map();
  const found = new Map();
  /** The places the car comes by, each with its room round it: worked out once, when the first tree is asked about. */
  let way = null;
  const pass = () => {
    const car = [0, 0, 0, 0, 0, 0];
    const places = [];
    for (let sec = 0; sec <= seat.seconds; sec += STEP) {
      seat.car(sec, car);
      const room = new Float64Array(ROOM.length * 3);
      ROOM.forEach(([aside, up, ahead], i) => {
        const p = inCar(car, aside, up, ahead, { x: 0, h: 0, y: 0 });
        room.set([p.x, p.h, p.y], i * 3);
      });
      places.push({ x: car[0], y: car[1], room });
    }
    return places;
  };
  const meets = (crown, x, h, y) => {
    for (const place of way ??= pass()) {
      if (Math.hypot(place.x - x, place.y - y) > crown.far + 1.2) continue;
      for (let i = 0; i < place.room.length; i += 3) {
        const slice = Math.floor((place.room[i + 1] - h) / SLICE);
        const out = Math.max(crown.slices[slice - 1] ?? 0, crown.slices[slice] ?? 0, crown.slices[slice + 1] ?? 0);
        if (out && Math.hypot(place.room[i] - x, place.room[i + 2] - y) < out + SPARE) return true;
      }
    }
    return false;
  };
  /** @param {string} model @param {number} x @param {number} h @param {number} y */
  return (model, x, h, y) => {
    if (!CROWNS.test(model)) return false;
    const key = `${model} ${x} ${h} ${y}`;
    let answer = found.get(key);
    if (answer !== undefined) return answer;
    let crown = crowns.get(model);
    if (crown === undefined) {
      const entry = shapes.find(model, 'e');
      crowns.set(model, (crown = entry ? crownOf(entry) : null));
    }
    // A shape that has not come yet is asked about again.
    if (!crown) {
      crowns.delete(model);
      return false;
    }
    found.set(key, (answer = meets(crown, x, h, y)));
    return answer;
  };
}
