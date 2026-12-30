/**
 * `node tools/ride-room.mjs [count] [theme|mixed] [--ferry]`: draws that many tracks of the coaster's own test strokes on full parks, rides each
 * as the ride along does, and looks for what comes into the eyes of the child, into their car or into Pip beside them,
 * and for how much of the picture Pip takes. What stands and moves is what the ride draws (ride-room/park.mjs), and the
 * eyes, the car and Pip are placed by the ride's own numbers. With a theme the parks wear it (`mixed`: one after the
 * other), and the hats, strings and pieces of the feast are looked for too, as the ride leaves them.
 * `--ferry`: the tracks are those of the Moon ferry, ridden in its boat.
 * Exit 1 when something touches or Pip takes too much.
 */
import { pathToFileURL } from 'node:url';
import { readTrack } from '../src/core/coaster/index.js';
import { sortOf } from '../src/core/coaster/sorts.js';
import { planDay } from '../src/core/day/index.js';
import { createPark } from '../src/core/park/index.js';
import { between, matrixOf, seatFov } from '../src/render/along/camera.js';
import { coasterRoom, isWorn } from '../src/render/along/feast-room.js';
import { treeRoom } from '../src/render/along/coaster-trees.js';
import { boxesOf, createFigure, PIECES } from '../src/render/along/figure.js';
import { createPipMoves, moment } from '../src/render/along/pip.js';
import { createSeat, inCar, seatsOf } from '../src/render/along/seat.js';
import { sightsOf } from '../src/render/along/world.js';
import { movingOf } from '../src/render/rides/form.js';
import { THEMES } from '../src/shared/themes/index.js';
import { FILLS, makePark, openTiles } from './coaster/parks.mjs';
import { KINDS, stroke } from './coaster/strokes.mjs';
import { createScenery, shapes, trianglesOf } from './ride-room/park.mjs';
import { away, cellsAround, createSpace, meets } from './ride-room/space.mjs';

/** Seconds of the ride between two looks at the room, and between two looks at what moves and at the picture. */
const STEP = 0.05;
const SNAP = 0.5;
/** Nothing comes nearer to the eyes than this, in tiles. */
const EYE = 0.12;
/** The underside of the car is left out: there are its own rails. */
const UNDER = 0.1;
const FLOOR = 0.08;
/** Pip may take this share of the picture. */
export const SHARE = 0.25;
/** Screens: a phone upright, the same lying, a tablet. */
const SCREENS = [[375, 667], [667, 375], [1024, 768]];
const TAU = Math.PI * 2;
/** Not in the way: the train itself, who sits in it, and the soft clouds far off. */
const PASSED = /^(coaster-car|moon-boat|pip|pip-low|cloud)/;
/** Who may sit in the front car of the park: their seats are Pip's and the child's now. */
const SITTING = new Set(['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck']);

/** The sort of the tracks that are drawn, none for a coaster. */
const SORT = process.argv.includes('--ferry') ? { sort: /** @type {const} */ ('ferry') } : {};

/** A full park with the coaster of stroke `n`, or null where it is refused. */
function ridden(base, n) {
  const park = createPark(structuredClone(base.state));
  const answer = park.ask({ do: 'track', line: stroke(n, openTiles(park), KINDS[n % KINDS.length]), ...SORT }, 0);
  return answer.ok ? park : null;
}

/** The rows that turn the car's own space into the park, and back. */
function carFrame(car) {
  const x = inCar(car, 1, 0, 0, {});
  const h = inCar(car, 0, 1, 0, {});
  const y = inCar(car, 0, 0, 1, {});
  const c = inCar(car, 0, 0, 0, {});
  const axes = [x, h, y].map((p) => [p.x - c.x, p.h - c.h, p.y - c.y]);
  return {
    axes,
    /** A place of the park as the car sees it. */
    into(px, ph, py) {
      const d = [px - c.x, ph - c.h, py - c.y];
      return axes.map((a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]);
    },
    /** The park box round a box of the car. */
    around(low, high) {
      const out = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        const p = inCar(car, i & 1 ? high[0] : low[0], i & 2 ? high[1] : low[1], i & 4 ? high[2] : low[2], {});
        [p.x, p.h, p.y].forEach((v, k) => {
          out[k] = Math.min(out[k], v);
          out[k + 3] = Math.max(out[k + 3], v);
        });
      }
      return out;
    },
  };
}

/** The matrix of the car, three rows of four, for Pip's figure (as render/along/index.js). */
function matrixOfCar(car, at) {
  const [turn, pitch, roll] = [car[3] * TAU, car[4] * TAU, car[5] * TAU];
  const ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  return new Float32Array([ct * cr + st * sp * sr, -ct * sr + st * sp * cr, st * cp, at.x, cp * sr, cp * cr, -sp, at.h,
    -st * cr + ct * sp * sr, st * sr + ct * sp * cr, ct * cp, at.y]);
}

/** Pip's points and triangles, of his finest size. */
function pipShape() {
  const entry = shapes.find('pip', 'friend');
  const [at, count, cornersAt, used] = entry.lods[0];
  const view = new DataView(entry.data.buffer, entry.data.byteOffset);
  const points = Array.from({ length: count }, (_, i) => ({
    p: [0, 1, 2].map((k) => view.getInt16(at + i * 12 + k * 2, true) / 2000),
    part: view.getUint8(at + i * 12 + 6),
  }));
  const corners = Array.from({ length: used }, (_, i) => view.getUint16(cornersAt + i * 2, true));
  return { entry, points, corners };
}

/** The box of the front car's shape, in its own space. */
function carBox() {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  const own = SORT.sort ? shapes.find('moon-boat', 'front') : shapes.find('coaster-car', '0');
  trianglesOf({ entry: own, x: 0, h: 0, y: 0, turn: 0, pitch: 0, roll: 0, low: 1 }, 0, (t) => {
    for (let i = 0; i < 9; i++) {
      low[i % 3] = Math.min(low[i % 3], t[i]);
      high[i % 3] = Math.max(high[i % 3], t[i]);
    }
  });
  // Its wheels hug the rails from below: what is under this height in the car is rails, ties and chain.
  low[1] = Math.max(low[1] + UNDER, FLOOR);
  return { name: 'car', low, high };
}

/** The pieces of Pip in the park at this moment, and a box of each as the car sees it. */
function posePip(pip, poses, frame) {
  const places = pip.points.map(({ p, part }) => {
    const at = (part < PIECES ? part : 0) * 12;
    return [0, 1, 2].map((r) => poses[at + r * 4] * p[0] + poses[at + r * 4 + 1] * p[1] + poses[at + r * 4 + 2] * p[2] + poses[at + r * 4 + 3]);
  });
  const boxes = new Map();
  for (let i = 0; i < places.length; i++) {
    const { part } = pip.points[i];
    // His shut mouth and open eyes hide the pieces that are only there now and then.
    if (part > 5) continue;
    let box = boxes.get(part);
    if (!box) boxes.set(part, (box = { name: `Pip ${['body', 'head', 'ear', 'ear', 'arm', 'arm'][part]}`, low: [9e9, 9e9, 9e9], high: [-9e9, -9e9, -9e9] }));
    const own = frame.into(...places[i]);
    for (let k = 0; k < 3; k++) {
      box.low[k] = Math.min(box.low[k], own[k]);
      box.high[k] = Math.max(box.high[k], own[k]);
    }
  }
  const body = boxes.get(0);
  if (body) body.low[1] += UNDER;
  return { places, boxes: [...boxes.values()] };
}

/** The share of a picture `wide` to `high` that the triangles cover, counted on a coarse grid. */
export function shareOf(pip, places, eye, wide, high) {
  const cols = 64;
  const rows = Math.round((cols * high) / wide);
  const m = new Float32Array(16);
  matrixOf(between(1, { x: 0, y: 0 }, 1, eye, seatFov(wide, high)), wide / high, m);
  const on = places.map(([x, h, y]) => {
    const q = m[3] * x + m[7] * h + m[11] * y + m[15];
    return q > 0.02 && [((m[0] * x + m[4] * h + m[8] * y + m[12]) / q + 1) * cols / 2, (1 - (m[1] * x + m[5] * h + m[9] * y + m[13]) / q) * rows / 2];
  });
  const taken = new Uint8Array(cols * rows);
  for (let t = 0; t < pip.corners.length; t += 3) {
    const [a, b, c] = [on[pip.corners[t]], on[pip.corners[t + 1]], on[pip.corners[t + 2]]];
    if (!a || !b || !c) continue;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (!area) continue;
    for (let j = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); j < Math.min(rows, Math.max(a[1], b[1], c[1])); j++) {
      for (let i = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); i < Math.min(cols, Math.max(a[0], b[0], c[0])); i++) {
        const [x, y] = [i + 0.5, j + 0.5];
        const side = (p, r) => ((r[0] - p[0]) * (y - p[1]) - (r[1] - p[1]) * (x - p[0])) / area >= 0;
        if (side(a, b) && side(b, c) && side(c, a)) taken[j * cols + i] = 1;
      }
    }
  }
  return taken.reduce((sum, v) => sum + v, 0) / taken.length;
}

/** The ride as the child has it: where the eyes, the car and Pip are at each moment. */
function rideOf(park, plan, ride) {
  const seat = createSeat(readTrack(ride.track));
  const moves = createPipMoves(seat, sightsOf(park, ride), false);
  const round = plan.rounds(ride.id).map((one) => movingOf(one))[0];
  const tick = (sec) => (round ? Math.round(round[0] + ((round[1] - round[0]) * sec) / seat.seconds) : 300);
  return { seat, moves, tick };
}

/** Every thing but the train as triangles in the space, those near the way only. */
function fill(space, things, seats, feast, trees) {
  for (const thing of things) {
    if (PASSED.test(thing.model) || feast?.hides(thing.model, thing.x, thing.h, thing.y) || trees(thing.model, thing.x, thing.h, thing.y)) continue;
    const worn = isWorn(thing.model);
    if ((worn || SITTING.has(thing.model))
      && seats.some((at) => Math.hypot(thing.x - at.x, thing.y - at.y) < 0.24 && thing.h - at.h > -0.35 && thing.h - at.h < (worn ? 0.9 : 0.35))) continue;
    const { centre, radius } = thing.entry;
    if (!seats.near(thing.x, thing.h + centre[1], thing.y, radius + Math.hypot(centre[0], centre[2]))) continue;
    trianglesOf(thing, 1, (t) => space.add(t, thing.model));
  }
}

/** The places the ride comes by, and whether a ball reaches to one of them. */
function wayOf(seat) {
  const places = [];
  const car = [0, 0, 0, 0, 0, 0];
  for (let sec = 0; sec <= seat.seconds; sec += 0.2) {
    seat.car(sec, car);
    places.push([car[0], car[2] + 0.4, car[1]]);
  }
  places.near = (x, h, y, radius) => places.some((p) => Math.hypot(p[0] - x, p[1] - h, p[2] - y) < radius + 2);
  return places;
}

/** Rides one park, and gives what touched and the largest share of the picture that Pip took. */
export async function rideRoom(park, pip, box, dressed = false) {
  const maker = planDay(park.dayInput());
  while (!maker.step()) { /* to the end of the day */ }
  const plan = maker.result();
  const ride = park.state.rides.find((one) => one.track);
  const { seat, moves, tick } = rideOf(park, plan, ride);
  const track = readTrack(ride.track);
  const SEATS = seatsOf(track);
  const scenery = await createScenery(park, plan, dressed);
  scenery.feast?.keepOut(coasterRoom(seat));
  const way = wayOf(seat);
  const near = cellsAround(way, 1.5);
  const stands = createSpace(near);
  // A feast goes over the island one block a frame.
  for (let i = 0; i < (dressed ? 40 : 6); i++) await scenery.at(tick(0), i / 30);
  const first = await scenery.at(tick(0), 0);
  const trees = treeRoom(shapes, seat);
  fill(stands, first.still, way, scenery.feast, trees);
  // The rails, the spine and the supports are triangles of their own.
  for (const [name, data] of scenery.recorder.lines) {
    for (let i = 0; i + 35 < data.length; i += 36) {
      stands.add([0, 12, 24].flatMap((c) => [data[i + c], data[i + c + 1], data[i + c + 2]]), `rails ${name}`);
    }
  }
  const figure = createFigure(boxesOf(pip.entry));
  const poses = new Float32Array(PIECES * 12);
  const now = moment();
  const car = [0, 0, 0, 0, 0, 0];
  const behind = [0, 0, 0, 0, 0, 0];
  const found = new Map();
  let share = 0;
  let moving = null;
  let snapped = -Infinity;
  const hit = (what, name, sec) => {
    const id = `${name} in the ${what}`;
    if (!found.has(id)) found.set(id, sec);
  };
  for (let sec = 0; sec <= seat.seconds; sec += STEP) {
    seat.car(sec, car);
    seat.car(sec, behind, 1);
    const look = sec - snapped >= SNAP - 1e-9;
    if (look) {
      snapped = sec;
      const rows = sortOf(track).ahead;
      const seats = [car, behind].flatMap((c) => rows.flatMap((ahead) => [SEATS.pip, SEATS.child].map((aside) => inCar(c, aside, SEATS.up, ahead, {}))));
      seats.near = way.near;
      moving = createSpace(near);
      fill(moving, (await scenery.at(tick(sec), sec)).moving, seats, scenery.feast, trees);
    }
    const frame = carFrame(car);
    figure.pose(moves.at(sec, now), matrixOfCar(car, inCar(car, SEATS.pip, SEATS.up, SEATS.ahead, {})), sec, poses);
    const posed = posePip(pip, poses, frame);
    for (const space of [stands, moving]) {
      for (const tall of [0, 1]) {
        const eye = seat.eye(sec, {}, tall, 0.5);
        const at = [eye.x, eye.h, eye.y];
        for (const one of space.in([...at.map((v) => v - EYE), ...at.map((v) => v + EYE)])) {
          if (away(at, one.t) < EYE) hit('eyes', one.name, sec);
        }
      }
      for (const { name, low, high } of [box, ...posed.boxes]) {
        const half = low.map((v, k) => (high[k] - v) / 2);
        const mid = low.map((v, k) => (high[k] + v) / 2);
        for (const one of space.in(frame.around(low, high))) {
          const corners = [0, 3, 6].map((c) => frame.into(one.t[c], one.t[c + 1], one.t[c + 2]).map((v, k) => v - mid[k]));
          if (meets(corners, half)) hit(name, one.name, sec);
        }
      }
    }
    if (look) {
      for (const [wide, high] of SCREENS) {
        const open = (Math.tan(seatFov(wide, high) / 2) * wide) / high;
        const eye = seat.eye(sec, {}, Math.max(0, Math.min(1, (high / wide - 1) / 0.6)), open);
        share = Math.max(share, shareOf(pip, posed.places, eye, wide, high));
      }
    }
  }
  scenery.dispose();
  return { found, share, seconds: seat.seconds };
}

/** The park in the feast that the arguments name, `mixed` one after the other by `i`. */
function dress(park, theme, i) {
  const name = theme === 'mixed' ? Object.keys(THEMES)[i % Object.keys(THEMES).length] : theme;
  if (name && !park.ask({ do: 'theme', theme: name }, 0).ok) throw new Error(`no feast ${name}`);
}

async function main(count, theme) {
  const full = FILLS.find((fill_) => fill_.name === 'full');
  const bases = [1, 2, 3, 4, 5].map((seed) => makePark(seed, full.rides, full.things));
  const pip = pipShape();
  const box = carBox();
  const all = new Map();
  let ridden_ = 0;
  let touched = 0;
  let largest = 0;
  for (let n = 0; ridden_ < count && n < count * 20; n++) {
    const park = ridden(bases[n % bases.length], n);
    if (!park) continue;
    const i = ridden_++;
    dress(park, theme, i);
    const { found, share, seconds } = await rideRoom(park, pip, box, Boolean(theme));
    largest = Math.max(largest, share);
    if (found.size) touched++;
    for (const id of found.keys()) all.set(id, (all.get(id) ?? 0) + 1);
    const list = [...found].map(([id, sec]) => `${id} at ${sec.toFixed(1)} s`).join('; ');
    console.log(`track ${i + 1} (stroke ${n}, ${seconds.toFixed(0)} s): Pip ${(share * 100).toFixed(0)}%${list ? `; ${list}` : ''}`);
  }
  console.log(`${ridden_} tracks: ${touched} with something in the way; Pip takes at most ${(largest * 100).toFixed(1)}% of the picture`);
  for (const [id, times] of [...all].sort((a, b) => b[1] - a[1])) console.log(`  ${id}: ${times} tracks`);
  process.exitCode = touched || largest > SHARE || ridden_ < count ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [count, theme] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  await main(Number(count ?? 100), theme);
}
