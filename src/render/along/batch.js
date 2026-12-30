/**
 * @file Which things are drawn, at which of their three sizes, and as what: one instance for each block of triangles.
 * All shapes of a frame go in one drawing, and their shadows in a second. What stands still keeps its poses; what moves
 * has its poses written after them in every frame.
 */
import { poseOf } from '../gl/live-poses.js';
import { BLOCK } from '../gl/shapes.js';
import { HOW } from '../gl/sprite-shaders.js';
import { seen } from './camera.js';
import { POSE, POSE_WIDTH } from './shaders.js';
import { FACES, TALL, VISITORS } from './who.js';

const FLOATS = POSE * 4;
/** A thing is that large on the picture, in pixels across, before it gets the fine or the middle size. */
const FINE = 130;
const MIDDLE = 40;
/** While the picture is that of the pixel park, things are as fine as there: so many times sooner. */
const AS_PARK = 0.4;
/** Beds lose their flowers at the coarsest size: they keep the middle one from this many pixels across. */
const BEDS = /^(tulip|daisies|rose|lavender|sun|pink|hydrangea|foxglove)$/;
const BED = 34;
/** Under so many pixels a thing is left out. */
const SPECK = 3;
/** An animal nearer to the eyes than this many tiles is drawn at its finest, however many there are. */
const PASSED = 2;
/** A tree wider than this many pixels keeps its limbs. */
const STEM = 60;
/** Somebody wider than this many pixels keeps their legs and the roundness of their head, in which the eyes lie. */
const FACE = 34;
/** So far a thing reaches from its middle, in tiles, that its finest size counts for thousands of triangles. */
const LARGE = 1.2;
/** Triangles of shapes and shadows in a frame of the ride. */
const AIM = 43000;
/** How much sooner the sizes are asked when a frame would be too much: the first that fits is taken. */
const TIGHT = [1, 1.3, 1.7, 2.2, 2.9, 3.8, 5, 6.5, 8.5, 11, 14, 18];
/** Shadows fall of what stands this many tiles from the point looked at, and so many more while the picture is the park's. */
const SHADOWS = 8;
const PARK_SHADOWS = 40;
/** Most things in one frame. */
const MOST = 6000;

/** A list of floats that grows. */
function createFloats(size = 1 << 12) {
  let data = new Float32Array(size);
  return {
    get data() { return data; },
    length: 0,
    /** Room for so many more; gives where they begin. */
    take(more) {
      const at = this.length;
      if (at + more > data.length) {
        let next = data.length * 2;
        while (next < at + more) next *= 2;
        const grown = new Float32Array(next);
        grown.set(data);
        data = grown;
      }
      this.length = at + more;
      return at;
    },
  };
}

/** Models that are round and soft. */
const SOFT = /^(cloud|train-puff)/;
const spot = { turn: 0, pitch: 0, roll: 0, x: 0, height: 0, y: 0 };

/** Writes the poses of a thing from pose number `at`: its body and, for a walker, its two feet. */
function write(into, at, one) {
  const { data } = into;
  if (one.matrices) {
    for (let p = 0; p < one.poses; p++) {
      const from = (at + p) * FLOATS;
      data.set(one.matrices.subarray(p * 12, p * 12 + 12), from);
      data[from + 12] = one.paint;
      data[from + 13] = one.how;
      data[from + 14] = one.id;
      data[from + 15] = 0;
    }
    return;
  }
  spot.turn = one.turn;
  spot.pitch = one.pitch;
  spot.roll = one.roll;
  spot.x = one.x;
  spot.height = one.h;
  spot.y = one.y;
  for (let p = 0; p < one.poses; p++) {
    const from = (at + p) * FLOATS;
    if (p > 0) {
      const way = one.turn * Math.PI * 2;
      const foot = p - 1;
      spot.pitch = spot.roll = 0;
      spot.x = one.x + Math.sin(way) * one.gait.ahead[foot];
      spot.y = one.y + Math.cos(way) * one.gait.ahead[foot];
      spot.height = one.h - one.gait.lift + one.gait.up[foot];
    }
    poseOf(data, from, spot);
    if (one.low !== 1) for (let k = 0; k < 3; k++) data[from + 4 + k] *= one.low;
    data[from + 12] = one.paint;
    data[from + 13] = one.how;
    data[from + 14] = one.id;
    data[from + 15] = one.own;
  }
}

/** @param {{ size(entry: any, lod: number): { points: number, from: number, blocks: number, triangles: number } }} shapes */
export function createBatch(shapes) {
  const poses = createFloats(FLOATS * 512);
  const blocks = createFloats();
  const casts = createFloats();
  /** Clouds and steam are not drawn from their shapes: each is a round puff facing the eyes, x, height, y, size, how. */
  const puffs = createFloats();
  let stillPoses = 0;
  let stillThings = 0;
  /** At 1 the sizes are as named; larger asks less of the device. */
  let tight = 1;
  let fine = 1;
  const stats = { things: 0, triangles: 0 };

  function place(things, count, at) {
    let next = at;
    for (let i = 0; i < count; i++) {
      const one = things[i];
      one.id = next;
      poses.take(one.poses * FLOATS);
      write(poses, next, one);
      next += one.poses;
    }
    return next;
  }

  function add(into, size, pose, parts) {
    let at = into.take(size.blocks * 4);
    const { data } = into;
    for (let k = 0; k < size.blocks; k++, at += 4) {
      data[at] = size.from + k;
      data[at + 1] = pose;
      data[at + 2] = size.points;
      data[at + 3] = parts;
    }
    stats.triangles += size.blocks * BLOCK;
  }

  /** What can be seen this frame: each thing, how large it is in pixels, and whether its shadow falls. */
  const found = /** @type {any[]} */ ([]);
  const wide = new Float32Array(MOST);
  const casting = new Uint8Array(MOST);
  let count = 0;

  /** @param {number} park 1 while the picture is that of the pixel park, in which everything throws a shadow, down to 0 */
  function look(things, many, view, aspect, high, shade, park) {
    const back = view.p > 1e-4 ? 1 / view.p : 1e6;
    const eye = view.c.map((v, i) => v - view.f[i] * back);
    for (let i = 0; i < many && count < MOST; i++) {
      const one = things[i];
      const { centre, radius } = one.entry;
      const h = one.h + centre[1] * one.low;
      const across = seen(view, aspect, high, one.x, h, one.y, radius + Math.hypot(centre[0], centre[2])) * Math.max(radius, one.whole) * 2;
      const off = Math.hypot(one.x - view.c[0], one.y - view.c[2]);
      // Near by everything that is not tiny throws its shadow, further off only what is large.
      const large = park > 0 || radius > (off < SHADOWS / 2 ? 0.3 : 0.8);
      // Pip sits in the car, whose shadow is his too: his own would cost as many triangles as half the park.
      const throws = shade && !(one.how & HOW.noShadow) && one.model !== 'pip';
      const near = throws && off < SHADOWS + park * PARK_SHADOWS + radius && large;
      if (!near && across < SPECK) continue;
      // Pip and the car the child sits in are half a tile from their eyes. On the way there the camera also passes others
      // closely: coarse, an animal looks broken from there.
      const off_ = Math.hypot(one.x - eye[0], h - eye[1], one.y - eye[2]);
      // Pip's feast hat is as close as he is, and coarse its bent tip was a spike; a hat of who is passed likewise.
      const dressed = one.model.endsWith('-pip') || ((VISITORS.has(one.model) || one.model.endsWith('-hat')) && off_ < PASSED);
      one.near = one.close || one.model === 'pip' || ((one.model === 'coaster-car' || one.model === 'moon-boat') && off_ < 1.3) || dressed;
      found[count] = one;
      wide[count] = across;
      casting[count++] = near ? 1 : 0;
    }
  }

  /** The size of a thing that is `across` pixels wide; -1 when it is left out. What is within reach is always fine. */
  function lodOf(one, across, asked) {
    if (one.near) return 0;
    if (across < SPECK * asked) return -1;
    // What is large is near over thousands of triangles: on a full island the middle size has to do.
    if (across > FINE * fine * asked) return asked > 1 && one.entry.radius > LARGE ? 1 : 0;
    if (across > MIDDLE * fine * asked || (across > BED && BEDS.test(one.model))) return 1;
    // A tree at its coarsest is a pointed stake under a crown that floats: not for one that is large on the screen.
    return (across > STEM && TALL.has(one.model)) || (across > FACE && FACES.has(one.model)) ? 1 : 2;
  }

  function cost(asked) {
    let triangles = 0;
    for (let i = 0; i < count; i++) {
      const lod = SOFT.test(found[i].model) ? -1 : lodOf(found[i], wide[i], asked);
      if (lod >= 0) triangles += shapes.size(found[i].entry, lod).blocks * BLOCK;
      if (casting[i]) triangles += shapes.size(found[i].entry, 2).blocks * BLOCK;
    }
    return triangles;
  }

  /** As fine as fits, but not to and fro between two sizes from one frame to the next. */
  function fit(strict) {
    if (!strict) return 1;
    let at = TIGHT.indexOf(tight);
    if (at < 0) at = 0;
    while (at < TIGHT.length - 1 && cost(TIGHT[at]) > AIM) at++;
    while (at > 0 && cost(TIGHT[at - 1]) < AIM * 0.86) at--;
    return TIGHT[at];
  }

  function choose(strict, park) {
    fine = strict ? 1 : AS_PARK;
    tight = fit(strict);
    for (let i = 0; i < count; i++) {
      const one = found[i];
      const parts = one.poses > 1 ? one.poses : 0;
      if (SOFT.test(one.model)) {
        const at = puffs.take(8);
        const { centre, radius } = one.entry;
        puffs.data.set([one.x, one.h + centre[1], one.y, radius * 0.86, one.how, one.paint, one.model === 'train-puff' ? 1 : 0, 0], at);
        stats.triangles += 2;
        continue;
      }
      if (casting[i]) add(casts, shapes.size(one.entry, park > 0.5 ? 0 : 2), one.id, parts);
      const lod = lodOf(one, wide[i], tight);
      if (lod < 0) continue;
      stats.things++;
      add(blocks, shapes.size(one.entry, lod), one.id, parts);
    }
  }

  return {
    poses,
    blocks,
    casts,
    puffs,
    stats,
    /** How many poses of what stands still lie at the start. */
    get fixed() { return stillPoses; },
    /** What stands still is another list. */
    still(things, many) {
      poses.length = 0;
      stillPoses = place(things, many, 0);
      stillThings = many;
    },
    /**
     * @param {any} gather @param {import('./camera.js').View} view @param {number} aspect @param {number} high pixels
     * @param {boolean} shade whether shadows fall
     * @param {boolean} strict whether the frame keeps to its triangles; not while it is as large as the pixel park
     * @param {number} [park] 1 while the picture is that of the pixel park, down to 0: how far its shadows reach
     * @returns {number} the number of poses in all
     */
    frame(gather, view, aspect, high, shade, strict, park = 0) {
      poses.length = stillPoses * FLOATS;
      const posesInAll = place(gather.moving.list, gather.moving.count, stillPoses);
      blocks.length = casts.length = puffs.length = 0;
      stats.things = stats.triangles = 0;
      count = 0;
      look(gather.still.list, stillThings, view, aspect, high, shade, park);
      look(gather.moving.list, gather.moving.count, view, aspect, high, shade, park);
      choose(strict, park);
      return posesInAll;
    },
  };
}

/** Rows of the texture of poses that so many poses take. */
export const rowsOf = (count) => Math.max(1, Math.ceil((count * POSE) / POSE_WIDTH));
