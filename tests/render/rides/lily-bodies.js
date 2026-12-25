/**
 * @file The lily boats, their riders and drawn waters, for lily-boats.test.js: the real triangles of the models, points
 * over them, and water as a child might draw it.
 */
import { boatWay, quayOf } from '../../../src/core/park/boats.js';
import lily, { SEATS } from '../../../src/render/rides/lily-boats.js';
import { turnDir } from '../../../src/shared/catalog/index.js';
import { N, TILES } from '../../../src/shared/iso.js';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { models, moved, triangles } from './sunflower-wheel-shapes.js';

const TAU = Math.PI * 2;
export const VISITORS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck', 'guest-mole', 'guest-mouse', 'guest-rabbit'];
/** The floor of who sits, over the middle of the hull (render/rides/lily-boats.js). */
export const SEAT_UP = 0.1;

/** Triangles turned round the upright axis as a part is: 0 looks to +y (the third number), a quarter to +x. */
export const spun = (list, turn) => {
  const sin = Math.sin(turn * TAU);
  const cos = Math.cos(turn * TAU);
  return list.map((t) => t.map((v, i) => (i % 3 === 0 ? cos * v + sin * t[i + 2] : i % 3 === 2 ? cos * v - sin * t[i - 2] : v)));
};

/** Points over every triangle, none farther than `cell` from the next, one for each small cube that has one. */
export function points(list, cell = 0.03) {
  const out = new Map();
  for (const t of list) {
    const long = Math.max(...[[0, 3], [3, 6], [6, 0]].map(([a, b]) => Math.hypot(t[a] - t[b], t[a + 1] - t[b + 1], t[a + 2] - t[b + 2])));
    const n = Math.max(1, Math.ceil(long / cell));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; i + j <= n; j++) {
        const [a, b] = [i / n, j / n];
        const p = [0, 1, 2].map((k) => a * t[k] + b * t[3 + k] + (1 - a - b) * t[6 + k]);
        out.set(p.map((v) => Math.round(v / cell)).join(), p);
      }
    }
  }
  return [...out.values()];
}

/** The boat without whoever sits in it. */
export const hull = triangles('lily-boat', 'e');
const bodies = new Map();
/** The shape of a visitor, their floor at 0, looking to +y. */
function body(animal, name) {
  let list = bodies.get(`${animal} ${name}`);
  if (!list) {
    const mesh = takeApart(models.get(animal).shapes[name]());
    bodies.set(`${animal} ${name}`, list = Array.from({ length: mesh.flags.length }, (_, t) => [...mesh.position.subarray(t * 9, t * 9 + 9)]));
  }
  return list;
}
/** A visitor as they sit. */
export const sitter = (animal, look = 0) => body(animal, `${look % 3}.sit`);
/** The same as they walk or stand. */
export const stander = (animal, look = 0) => body(animal, `${look % 3}.stand`);
/** Where seat `n` is on its boat: ahead and aside (the far one of a pair is to the right). */
export const seatAt = (n) => {
  const [ahead, aside] = SEATS[(n >> 1) & 1];
  return [n % 2 === 0 ? -aside : aside, SEAT_UP, ahead];
};
/** A visitor on seat `n` of a boat, in the measures of the boat. */
export const seated = (n, animal, look = 0) => moved(sitter(animal, look), seatAt(n));

/** A boat with the largest of every visitor on every seat, as points: nothing of any rider reaches farther. */
export const laden = points([
  ...hull,
  ...[0, 1, 2, 3].flatMap((n) => VISITORS.flatMap((animal) => seated(n, animal).filter((t) => t[1] > SEAT_UP))),
], 0.05);

/** A repeatable chance: `rnd(n)` is a whole number from 0 up to n. */
export function chance(seed) {
  let state = seed;
  return (n) => {
    state = (state * 16807) % 2147483647;
    return state % n;
  };
}

/** Water as a child draws it: a few rounds and filled patches that may touch. */
function drawn(rnd) {
  const wet = new Uint8Array(TILES);
  for (let k = 1 + rnd(4); k > 0; k--) {
    const [x, y, w, h, ring] = [10 + rnd(20), 10 + rnd(20), 3 + rnd(9), 3 + rnd(8), rnd(2)];
    for (let a = 0; a < w; a++) {
      for (let b = 0; b < h; b++) if (!ring || a === 0 || b === 0 || a === w - 1 || b === h - 1) wet[(y + b) * N + x + a] = 1;
    }
  }
  return wet;
}

/** Whether nothing of the lot of a quay is wet. */
function onGrass(wet, { x, y, face }) {
  const [w, h] = face % 2 ? [2, 4] : [4, 2];
  for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (wet[(y + b) * N + x + a]) return false;
  return true;
}

/**
 * `count` waters, each with a quay beside it whose boats have a way.
 * @returns {{ ride: { kind: string, x: number, y: number, face: number, boats: { way: number[], round: number } }, wet: Uint8Array }[]}
 */
export function waters(count, seed = 7) {
  const rnd = chance(seed);
  const out = [];
  while (out.length < count) {
    const wet = drawn(rnd);
    for (let tries = 0; tries < 400; tries++) {
      const ride = { kind: 'lily-boats', x: 6 + rnd(38), y: 6 + rnd(38), face: rnd(4) };
      const way = onGrass(wet, ride) && boatWay(wet, quayOf(/** @type {any} */ (ride)));
      if (!way) continue;
      out.push({ ride: { ...ride, boats: { way, round: Math.min(150, Math.round(way.length / 0.36)) } }, wet });
      break;
    }
  }
  return out;
}

/** The middle of the lot of a quay, in the park. */
export const middleOf = ({ x, y, face = 0 }) => (face % 2 ? [x + 1, y + 2] : [x + 2, y + 1]);

/** Boat `j` of a quay at `k` of its round, in the park: x, y, the way it looks as a turn, and how high. */
export function boatInPark(ride, j, k, t = 0, calm = true) {
  const boat = lily.of(ride).boat(j, k, t, calm);
  const [mx, my] = middleOf(ride);
  const [x, y] = turnDir([boat[0], boat[1]], ride.face);
  const ahead = turnDir([Math.sin(boat[3] * TAU), Math.cos(boat[3] * TAU)], ride.face);
  return { x: mx + x, y: my + y, turn: Math.atan2(ahead[0], ahead[1]) / TAU, height: boat[2] };
}

export { models, moved, triangles };
