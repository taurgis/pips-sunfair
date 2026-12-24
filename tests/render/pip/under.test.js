/**
 * Pip slips under a coaster: the real figure and the real flag against the real rails, at every moment of walks along
 * the paths that a coaster crosses. Nothing of him or of the flag comes into the rails or the room above them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DUCK, POLE as MODEL_POLE } from '../../../art/models/pip.js';
import { makeField, readTrack, trackOf } from '../../../src/core/coaster/index.js';
import { BELOW, RAIL_WIDE } from '../../../src/core/coaster/rules.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { poseOf } from '../../../src/render/gl/live-poses.js';
import { createFlag, POLE, TOP } from '../../../src/render/pip/flag.js';
import { COUNTS, PIVOT, TALL, nameOf, pose } from '../../../src/render/pip/frames.js';
import { createPip } from '../../../src/render/pip/index.js';
import { createUnder } from '../../../src/render/pip/under.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { SHAPES, placesOn } from '../../core/coaster/shapes.mjs';

const models = await loadModels();
const pip = models.get('pip');
const low = models.get('pip-low');

/** The corners of a made model, in tiles: x, height, y. */
function cornersOf(object) {
  object.updateMatrixWorld(true);
  const out = [];
  const spot = new THREE.Vector3();
  object.traverse((mesh) => {
    if (!mesh.isMesh) return;
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      mesh.getVertexPosition(i, spot).applyMatrix4(mesh.matrixWorld);
      out.push([spot.x, spot.y, spot.z]);
    }
  });
  return out;
}

const made = new Map();
/** Of a picture or a shape, the highest first. */
function corners(kind, name) {
  const key = `${kind} ${name}`;
  if (!made.has(key)) made.set(key, cornersOf((pip[kind][name] ?? low[kind][name])()).sort((a, b) => b[1] - a[1]));
  return made.get(key);
}

/** Parks with a coaster over their paths, and the points of each track that are over a path. */
function crossings() {
  const park = makePark(1, 6, 30);
  const field = makeField(siteOf(park));
  const places = placesOn(openTiles(makePark(1)));
  const out = [];
  for (const [n, draw] of [SHAPES.circle, SHAPES.eight, SHAPES.heart, SHAPES.zigzag].entries()) {
    const [x, y] = places[1 + (n % 3)];
    const answer = trackOf(draw(x, y), park);
    if (!answer.ok) continue;
    const track = readTrack(answer.points);
    const over = [];
    for (let i = 0; i < track.n; i++) if (field.walk(track.x[i], track.y[i])) over.push(i);
    out.push({ track, field, over, points: answer.points });
  }
  return out;
}

/** A straight way along paths through one point, along x or y, a quarter tile beside the middle, one way or back. */
function runThrough(field, x, y, axis, side, back) {
  const middle = [Math.floor(x) + 0.5, Math.floor(y) + 0.5];
  const at = (s) => (axis ? [middle[0] + side, y + s] : [x + s, middle[1] + side]);
  let from = 0;
  let to = 0;
  while (from > -3 && field.walk(...at(from - 0.25))) from -= 0.25;
  while (to < 3 && field.walk(...at(to + 0.25))) to += 0.25;
  if (!field.walk(...at(0)) || to - from < 1) return null;
  const way = (axis ? 1 : 0) + (back ? 2 : 0);
  return { at: (far) => at(back ? to - far : from + far), long: to - from, way };
}

/** A day in which Pip walks that way at his pace, stands a while half way, and walks on. */
function walkOf(run, ride, doing) {
  const pace = 0.5;
  const half = run.long / 2 / pace;
  return {
    input: { rides: [ride] },
    pip(t, out) {
      const walked = Math.max(0, Math.min(t, half)) + Math.max(0, Math.min(t - half - 4, half));
      const [x, y] = run.at(walked * pace);
      const stands = t > half && t < half + 4;
      return Object.assign(out, { x, y, turn: run.way / 4, far: walked * pace, doing: stands ? doing : 'walk' });
    },
    ticks: 2 * half + 4,
  };
}

const matrix = new Float32Array(12);

/**
 * Where every corner of him and of his flag is at one moment, without those lower than `above`.
 * @yields {[number, number, number, string]} x, height, y and what it belongs to
 */
function* everything(here, over, out, flag, above) {
  const name = nameOf(out.kind, out.way, out.n);
  for (const [x, h, y] of corners('frames', name)) {
    if (h <= above) break;
    yield [here.x + x, h, here.y + y, name];
  }
  for (const part of flag.set(out.way, PIVOT[out.kind], over.top)) {
    poseOf(matrix, 0, part);
    for (const [x, h, y] of corners('shapes', part.frame)) {
      const height = matrix[4] * x + matrix[5] * h + matrix[6] * y + matrix[7];
      if (height <= above) continue;
      yield [here.x + matrix[0] * x + matrix[1] * h + matrix[2] * y + matrix[3], height,
        here.y + matrix[8] * x + matrix[9] * h + matrix[10] * y + matrix[11], part.frame];
    }
  }
}

/** The first corner that is in a rail or over one, or null. */
function touches(rails, points) {
  for (const [x, h, y, what] of points) {
    for (const [rx, ry, under] of rails) {
      if (h > under && (x - rx) ** 2 + (y - ry) ** 2 < RAIL_WIDE ** 2) return { what, x, h, y, under };
    }
  }
  return null;
}

/** Walks the whole of one day, and says what touched first; counts what he did there. */
function walk(day, rails, seen) {
  const under = createUnder();
  const flag = createFlag();
  const here = /** @type {any} */ ({});
  const over = /** @type {any} */ ({});
  const out = /** @type {any} */ ({});
  const floor = rails.reduce((least, rail) => Math.min(least, rail[2]), Infinity);
  for (let t = 0; t <= day.ticks; t += 0.2) {
    day.pip(t, here);
    under.over(/** @type {any} */ (day), t, over);
    const moving = here.doing === 'walk';
    pose(here, { t: 500 + t, seconds: t, calm: false, moving, ghost: null, near: over.near, wide: over.wide, beside: over.beside }, out);
    seen.add(out.kind);
    const found = touches(rails, everything(here, over, out, flag, floor));
    if (found) return { t, kind: out.kind, way: out.way, ...found };
  }
  return null;
}

test('the model and the drawing agree about the pole, the low walks and how tall he is', () => {
  assert.equal(POLE, MODEL_POLE);
  for (const [name, { steps }] of Object.entries(DUCK)) assert.equal(COUNTS[name], steps, name);
  for (const kind of /** @type {(keyof typeof TALL)[]} */ (Object.keys(TALL))) {
    let high = 0;
    for (const name of [...Object.keys(pip.frames), ...Object.keys(low.frames)]) {
      if (name.split('.')[0] === kind) high = Math.max(high, corners('frames', name)[0][1]);
    }
    assert.ok(high <= TALL[kind] && high > TALL[kind] - 0.06, `${kind}: ${high}`);
  }
});

test('walking, standing, at a bin and waving under the rails, nothing of him or his flag touches them', () => {
  const seen = new Set();
  let walks = 0;
  for (const { track, field, over, points } of crossings()) {
    const rails = Array.from({ length: track.n }, (_, i) => [track.x[i], track.y[i], track.h[i] - BELOW]);
    const ride = { kind: 'coaster', track: { points }, opens: 0 };
    // Some places of each track where it is low over a path, well apart.
    const under = over.filter((i) => track.h[i] < 2.6);
    const places = under.filter((_, k) => k % Math.ceil(under.length / 5) === 0);
    for (const [k, i] of places.entries()) {
      for (const axis of [0, 1]) {
        const run = runThrough(field, track.x[i], track.y[i], axis, k % 2 ? 0.25 : -0.25, k % 4 > 1);
        if (!run) continue;
        walks++;
        const day = walkOf(run, ride, ['wait', 'bin', 'wave'][walks % 3]);
        assert.deepEqual(walk(day, rails, seen), null, `walk ${walks}`);
      }
    }
  }
  assert.ok(walks >= 12, `${walks} walks under a rail`);
  for (const kind of ['walk', 'half', 'low', 'sit']) assert.ok(seen.has(kind), kind);
});

test('beside a low rail he neither sits nor waves, and does not duck', () => {
  // A rail at the height of his ears, straight, 0.44 of a tile to the side of his paw and nowhere over him.
  const points = [];
  for (let i = 0; i < 6; i++) points.push((30 + i) * 16, Math.round(54.69 * 16), Math.round(1.63 * 16));
  const rails = Array.from({ length: 41 }, (_, i) => [31 + i / 16, 54.69, 1.63 - BELOW]);
  const under = createUnder();
  const here = /** @type {any} */ ({ x: 32.47, y: 54.25, turn: 0, far: 0, doing: 'wave' });
  const day = { input: { rides: [{ kind: 'coaster', track: { points }, opens: 0 }] }, pip: (_t, out) => Object.assign(out, here) };
  const over = under.over(/** @type {any} */ (day), 500, /** @type {any} */ ({}));
  const out = /** @type {any} */ ({});
  for (let seconds = 0; seconds < 1.6; seconds += 0.1) {
    pose(here, { t: 500, seconds, calm: false, moving: false, ghost: null, near: over.near, wide: over.wide, beside: over.beside }, out);
    assert.equal(out.kind, 'walk');
    assert.equal(touches(rails, everything(here, over, out, createFlag(), 1.1)), null);
  }
});

test('away from rails, and before a coaster stands, he walks upright with his flag high', () => {
  const [{ track, points }] = crossings();
  const day = { input: { rides: [{ kind: 'coaster', track: { points }, opens: 600 }] }, pip: (_t, out) => Object.assign(out, {
    x: track.x[0], y: track.y[0], turn: 0, far: 0, doing: 'walk',
  }) };
  const under = createUnder();
  const over = /** @type {any} */ ({});
  under.over(/** @type {any} */ (day), 500, over);
  assert.ok(over.near === Infinity && over.top >= TOP, `${over.near} ${over.top}`);
  under.over(/** @type {any} */ (day), 700, over);
  assert.ok(over.near < 2 && over.top < 1.5, `${over.near} ${over.top}`);
});

/** A walk under the lowest rail that crosses a path, and its points. */
function underTheLowest() {
  let found = null;
  for (const { track, field, over, points } of crossings()) {
    for (const i of over) {
      if (found && track.h[i] >= found.high) continue;
      const run = runThrough(field, track.x[i], track.y[i], 0, -0.25, false) ?? runThrough(field, track.x[i], track.y[i], 1, -0.25, false);
      if (run) found = { run, points, high: track.h[i] };
    }
  }
  return found;
}

test('the flag comes down and up again without a jump', () => {
  const { run, points } = underTheLowest();
  const day = walkOf(run, { kind: 'coaster', track: { points }, opens: 0 }, 'wait');
  const under = createUnder();
  const found = /** @type {any} */ ({});
  let last = null;
  let lowestTop = TOP;
  for (let t = 0; t <= day.ticks; t += 1 / 30) {
    under.over(/** @type {any} */ (day), t, found);
    const top = Math.min(TOP, found.top);
    // A thirtieth of a tick is a picture at 50 a second: the top moves no more than two or three pixels.
    if (last !== null) assert.ok(Math.abs(top - last) <= 0.15, `at ${t}: ${last} to ${top}`);
    last = top;
    lowestTop = Math.min(lowestTop, top);
  }
  assert.ok(lowestTop < 1.2, `${lowestTop}`);
});

test('his low walks come only when a coaster stands, and then he walks them under it', () => {
  const { run, points } = underTheLowest();
  const names = [''];
  const sets = new Set(['pip']);
  const put = [];
  const drawn = createPip(/** @type {any} */ ({
    put: (id) => put.push(names[id]),
    live: () => {},
    toScreen: (x, y) => [(x - y) * 32, (x + y) * 16],
    has: (set) => sets.has(set),
    load: (set) => Promise.resolve(sets.add(set)),
    id: (_model, frame) => names.push(frame) - 1,
  }));
  const day = walkOf(run, { kind: 'coaster', track: { points }, opens: 0 }, 'wait');
  for (let t = 0; t <= day.ticks; t += 0.2) drawn.put(/** @type {any} */ (day), t, { calm: false, seconds: t });
  assert.ok(sets.has('pip-low'));
  assert.ok(put.some((name) => /^(half|low)\./.test(name)), [...new Set(put)].join(' '));
});
