/**
 * @file What a train throws up in a splash (docs/loops.md). Where the first car touches the water: a crown of water, much
 * larger than all after it. Then two sheets open beside every car that runs through, broken into long drops, and foam
 * stays behind on the water. Nothing is kept from one picture to the next: where a drop is follows from when the car
 * passed, so it goes back with the sun. Water is thrown over water only: it stops at the bank, the boats and a bridge.
 *
 * Who rides along sits too close to see much of that: there a wall of water stands at each side of the front car as
 * long as it is at the water, and the way ahead stays free.
 *
 * The coaster tells where its train is (rides/coaster.js), the ground where the water is (land/index.js), and the sky
 * draws the drops with its own (sky.js): so they are in the park and beside who rides along.
 */
import { placeAt } from '../../core/coaster/shape.js';
import { sortOf } from '../../core/coaster/sorts.js';
import { N, TILES, inIsland, tileOf } from '../../shared/iso.js';

/** Rails lower than this throw water. */
const TOUCH = 0.45;
const EVERY = 0.22; // tiles from one place where water leaves to the next
const WATER = -0.14; // the surface, under the grass
const FALL = 3.6; // half of how fast a drop falls faster, in tiles a second
const WHITE = [0.96, 0.98, 1];
const PALE = [0.74, 0.88, 0.99];
const BLUE = [0.42, 0.68, 0.95];

const wet = new Uint8Array(TILES);
const trains = [];
/** track → the places along it where its water is thrown */
const found = new WeakMap();
/** Told when the front car of a train that is ridden along comes into the water. */
let onSeat = () => {};
let inIt = false;
/** The picture that is made now is the one of who rides along (along/index.js). */
let seat = false;

/** @param {boolean} on */
export function watching(on) {
  seat = on;
}

/** @param {() => void} call */
export function onSeatSplash(call) {
  onSeat = call;
}

/** The water that is seen now. Drops stay a tile away from every path, bridges too, and from where boats sail. */
export function setWater(water, paths, sailed) {
  for (let i = 0; i < TILES; i++) wet[i] = water[i] && clear(i, paths, sailed) ? 1 : 0;
}

/** Whether neither this tile nor one beside it has a path or a boat. */
function clear(i, paths, sailed) {
  for (let dy = -N; dy <= N; dy += N) {
    for (let dx = -1; dx <= 1; dx++) {
      const j = i + dy + dx;
      if (j >= 0 && j < TILES && (paths[j] || sailed[j])) return false;
    }
  }
  return true;
}

/** The train of this track is at `k`, the share of its round, in this picture, its front car `front` tiles along. */
export function splashing(track, k, front) {
  if (k > 0 && k < 1 && track.pieces?.some((one) => one.kind === 'splash')) trains.push([track, k, front]);
}

const wetAt = (x, y) => inIsland(x, y) && wet[tileOf(x, y)] === 1;
/** The same for a number every time: 0 to 1. */
const rand = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

const at = [0, 0, 0, 0];
const near = [0, 0, 0, 0];

/** For each splash of a track: where its rails come to the water, and every place from there on where they stay at it. */
function placesOf(track) {
  let list = found.get(track);
  if (list) return list;
  list = [];
  for (const one of track.pieces) {
    if (one.kind !== 'splash') continue;
    const places = [];
    for (let s = one.from * track.step - 2.5; s <= one.to * track.step + 2.5; s += EVERY) {
      placeAt(track, s, at);
      if (at[2] >= TOUCH) continue;
      placeAt(track, s + 0.2, near);
      const long = Math.hypot(near[0] - at[0], near[1] - at[1]) || 1;
      places.push({
        s, x: at[0], y: at[1], h: at[2], dx: (near[0] - at[0]) / long, dy: (near[1] - at[1]) / long,
        speed: track.speed[Math.floor(s / track.step) % track.n],
      });
    }
    if (places.length) list.push(places);
  }
  found.set(track, list);
  return list;
}

/** How far to the side water may fly here before it would come down on land. */
function roomBeside(x, y, sx, sy) {
  let d = 0.25;
  while (d < 2.4 && wetAt(x + sx * d, y + sy * d)) d += 0.25;
  return d - 0.25;
}

/** How many seconds ago car `i` was at `s` tiles along the track, when the train is at `k`. */
function since(track, k, i, s) {
  const { cars, gap } = sortOf(track);
  const index = Math.round((s + i * gap - (cars - 1) * gap / 2) / track.step);
  return index < 0 || index >= track.n ? -1 : k * track.seconds - track.time[index];
}

/** Seconds since car `i` last came to the water of a splash, when the train is at `k`, or -1. */
export function drenched(track, k, i) {
  if (!(k > 0 && k < 1) || !track.pieces?.some((one) => one.kind === 'splash')) return -1;
  let age = -1;
  for (const places of placesOf(track)) {
    const first = places.find((from) => wetAt(from.x, from.y));
    const past = first ? since(track, k, i, first.s) : -1;
    if (past >= 0 && (age < 0 || past < age)) age = past;
  }
  return age;
}

/**
 * One drop, thrown from a place: `out` to the side, `on` along the track and `up`, in tiles a second. Drawn long, as it
 * flies: a few squares one behind the other. Not at all once it is over land.
 */
function drop(add, from, age, { side, out, on, up, size, colour, much }) {
  if (age < 0) return;
  for (let tail = 0; tail < 3; tail++) {
    const t = age - tail * 0.022;
    if (t < 0) return;
    const h = from.h - 0.1 + up * t - FALL * t * t;
    if (h < WATER) return;
    const aside = side * (0.3 + out * t);
    const ahead = on * t;
    const x = from.x - from.dy * aside + from.dx * ahead;
    const y = from.y + from.dx * aside + from.dy * ahead;
    if (!wetAt(x, y)) return;
    add(x, h, y, size * (1 - tail * 0.22), colour, much * (1 - tail * 0.3));
  }
}

/** Water at the moment that the first car touches it: what a child waits for. */
function crown(add, from, age, seed, room) {
  const much = Math.min(1, (1.5 - age) / 0.7);
  for (let j = 0; j < 150; j++) {
    const n = seed + j * 7;
    const side = j % 2 ? 1 : -1;
    const big = Math.min(1, room[side > 0 ? 1 : 0] / 1.8);
    drop(add, from, age - 0.12 * rand(n + 5), {
      side, out: big * (0.3 + 2 * rand(n)), on: from.speed * (0.15 + 0.6 * rand(n + 1)), up: big * (1.6 + 3 * rand(n + 2)),
      size: 3 + 3.5 * rand(n + 3), colour: rand(n + 4) < 0.55 ? WHITE : PALE, much,
    });
  }
  // the two walls of water that it stands in: broad soft pieces that rise and fall as one
  for (let j = 0; j < 36; j++) {
    const n = seed + j * 13 + 4000;
    const side = j % 2 ? 1 : -1;
    const big = Math.min(1, room[side > 0 ? 1 : 0] / 1.8);
    const t = age * (0.8 + 0.3 * rand(n));
    const h = from.h - 0.1 + big * (1.2 + 2.6 * rand(n + 1)) * t - FALL * t * t;
    const aside = side * (0.35 + big * (0.4 + 0.9 * rand(n + 2)) * t);
    const ahead = from.speed * 0.35 * t + (rand(n + 3) - 0.5) * 1.2;
    const x = from.x - from.dy * aside + from.dx * ahead;
    const y = from.y + from.dx * aside + from.dy * ahead;
    if (h > WATER && wetAt(x, y)) add(x, h, y, -(14 + 16 * rand(n + 4)), j % 3 ? WHITE : PALE, much * 0.9);
  }
}

/** The two sheets beside one car as it passes one place, and the drops that they break into. */
function sheets(add, from, age, seed, front, soft) {
  for (const side of [-1, 1]) {
    const room = roomBeside(from.x, from.y, -from.dy * side, from.dx * side);
    const big = Math.min(1, room / 1.8) * (front ? 1 : 0.65) * soft;
    if (big <= 0) continue;
    const n = seed + (side > 0 ? 31 : 0);
    const h = from.h - 0.1 + big * (1.6 + rand(n)) * age - FALL * age * age;
    const aside = side * (0.38 + big * 0.9 * age);
    const x = from.x - from.dy * aside + from.dx * from.speed * 0.3 * age;
    const y = from.y + from.dx * aside + from.dy * from.speed * 0.3 * age;
    if (age < 0.6 && h > WATER && wetAt(x, y)) add(x, h, y, -(8 + 7 * rand(n + 1)) * (front ? 1.2 : 1), WHITE, 0.85 * (1 - age / 0.6));
    for (let j = 0; j < (front ? 4 : 2); j++) {
      const m = n + j * 5 + 100;
      drop(add, from, age, {
        side, out: big * (0.6 + 1.5 * rand(m)), on: from.speed * (0.1 + 0.4 * rand(m + 1)), up: big * (1.2 + 2.4 * rand(m + 2)),
        size: 2 + 2.6 * rand(m + 3), colour: rand(m + 4) < 0.5 ? WHITE : BLUE, much: Math.min(1, (1 - age) * 2),
      });
    }
  }
}

/** Foam that lies on the water behind the train, or in calm only the rings that it leaves. */
function foam(add, from, age, seed) {
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const n = seed + j * 3 + (side > 0 ? 17 : 0) + 900;
      const aside = side * (0.3 + 0.3 * rand(n) + 0.3 * age);
      const x = from.x - from.dy * aside;
      const y = from.y + from.dx * aside;
      if (wetAt(x, y)) add(x, WATER + 0.02, y, -(7 + 4 * rand(n + 1)), j ? PALE : WHITE, 0.85 * (1 - age / 2.4));
    }
  }
}

/**
 * The walls beside the front car, seen from it: broad soft water low down, long drops that are thrown out of it. They
 * travel with the car, and are higher the deeper it is in and at the moment that it comes in.
 * @returns {boolean} whether the car is at the water
 */
function walls(add, track, k, front, first) {
  placeAt(track, front, at);
  const deep = Math.min(1, (TOUCH - at[2]) / (TOUCH - 0.15));
  if (deep <= 0 || !wetAt(at[0], at[1])) return false;
  placeAt(track, front + 0.2, near);
  const long = Math.hypot(near[0] - at[0], near[1] - at[1]) || 1;
  const [dx, dy] = [(near[0] - at[0]) / long, (near[1] - at[1]) / long];
  const age = first ? since(track, k, 0, first.s) : -1;
  const high = deep * sortOf(track).spray * (age >= 0 && age < 0.9 ? 1.7 - 0.7 * (age / 0.9) : 1);
  const clock = k * track.seconds * 1.5;
  /** `soft` water or a long drop, `aside` of the track and `on` ahead of the car, over the water. */
  const put = (aside, on, h, size, colour, much) => {
    const x = at[0] - dy * aside + dx * on;
    const y = at[1] + dx * aside + dy * on;
    if (wetAt(x, y)) add(x, h, y, size, colour, much);
  };
  // the sheet on each side: soft pieces above one another that boil as the car goes. The eyes are behind it, so it
  // reaches far ahead: what is beside the car is outside the picture.
  for (let j = 0; j < 384; j++) {
    const side = j % 2 ? 1 : -1;
    const along = (j >> 1) % 24, up = Math.floor(j / 48);
    const on = 0.1 + along * 0.11;
    const boil = rand(j + 40) + clock * 2.3;
    const top = high * (0.95 - 0.2 * Math.abs(on - 1.2)) * (0.75 + 0.5 * rand(along + side * 7 + Math.floor(clock * 2)));
    const h = WATER + top * ((up + 0.1 + 0.8 * Math.abs((boil % 2) - 1)) / 8);
    put(side * (0.8 + 0.04 * up + 0.1 * rand(j + 11)), on + 0.08 * rand(j), h, -(17 - up), up % 3 === 2 ? PALE : WHITE, 1 - up * 0.06);
  }
  // and the drops that are thrown out of it, long as they fly
  for (let j = 0; j < 500; j++) {
    const side = j % 2 ? 1 : -1;
    const u = (rand(j * 3 + 1) + clock) % 1;
    const far = rand(j * 3 + 2);
    const on = 2.6 - 2.6 * far;
    const top = high * Math.max(0.35, 0.55 + 0.75 * Math.sin((on + 0.5) * 1.1)) * (0.55 + 0.7 * rand(j * 5 + 9));
    for (let tail = 0; tail < 3; tail++) {
      const t = u - tail * 0.03;
      if (t < 0) break;
      const h = WATER + top * (0.3 + 2.4 * t - 1.7 * t * t);
      const size = (3.5 + 5 * rand(j + 3)) * (1 - tail * 0.2);
      put(side * (0.85 + 0.7 * t * (0.4 + far)), on - 0.5 * t, h, size, rand(j + 7) < 0.55 ? WHITE : BLUE, (1 - u * 0.5) * (1 - tail * 0.25));
    }
  }
  return true;
}

/** @param {(add: any, from: any, age: number, seed: number, front: boolean, soft: number) => void} draw over every car at every place */
function passing(add, track, k, places, long, draw) {
  places.forEach((from, p) => {
    const { cars, spray: soft } = sortOf(track);
    for (let i = 0; i < cars; i++) {
      const age = since(track, k, i, from.s);
      if (age >= 0 && age < long) draw(add, from, age, p * 61 + i * 1009, i === 0, soft);
    }
  });
}

/**
 * The water of every train that was told of since the last picture.
 * @param {(x: number, h: number, y: number, size: number, c: number[], much: number) => void} add
 */
export function spray(add, calm) {
  let now = false;
  for (const [track, k, front] of trains) {
    for (const places of placesOf(track)) {
      // in calm only the foam that the cars leave, one car in two places
      passing(add, track, k, calm ? places.filter((_, p) => p % 2 === 0) : places, 2.4, foam);
      if (calm) continue;
      passing(add, track, k, places, 1, sheets);
      // the first place where the water is wide enough to throw it from
      const first = places.find((from) => wetAt(from.x, from.y));
      if (seat && walls(add, track, k, front, first)) now = true;
      const age = first ? since(track, k, 0, first.s) : -1;
      if (age >= 0 && age < 1.5) {
        const room = [-1, 1].map((side) => roomBeside(first.x, first.y, -first.dy * side, first.dx * side) * sortOf(track).spray);
        crown(add, first, age, 7, room);
      }
    }
  }
  if (now && !inIt) onSeat();
  if (seat) inIt = now;
  trains.length = 0;
}
