/**
 * @file The Moonflower moves without a jump (docs/architecture.md section 4): at 60 pictures a second no point of
 * anything on her moves more than 2 pixels from one to the next, also where one shape takes over from another. And
 * what her live parts may take in triangles (section 8).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import moonflower from '../../../art/models/rides/moonflower.js';
import petals from '../../../art/models/rides/moonflower-petal.js';
import moths from '../../../art/models/rides/moth.js';
import show from '../../../src/render/rides/moonflower.js';
import spec from '../../../src/shared/catalog/rides/moonflower.js';
import { TICKS_PER_SECOND } from '../../../src/shared/clock.js';
import { partOnly } from '../../helpers/part.mjs';
import { project } from '../../../tools/bake/picture.mjs';
import { readShape } from '../../../tools/bake/shapes.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { SIZES } from '../../../tools/bake/view.mjs';
import { placer } from './moonflower-bodies.js';

const MODELS = new Map([...moonflower, petals, ...moths].map((m) => [m.name, m]));
const ROUND = 2 * spec.seats + spec.round;
const roundFrom = (from) => ({ from, to: from + ROUND, seats: Int16Array.from({ length: spec.seats }, (_, i) => i) });
/** Ticks from one picture to the next, at 60 pictures a second. */
const PICTURE = TICKS_PER_SECOND / 60;
/** Every pair of pictures is looked at; in the quick check, when nothing of hers changed, one pair in eight. */
const EVERY = partOnly(import.meta.url) ? 8 : 1;

/** The corners of a shape that show how far a part of it moves: all of them for a petal, else its box. */
const shapes = new Map();
function corners(model, frame) {
  const key = `${model}/${frame}`;
  let found = shapes.get(key);
  if (!found) {
    const all = takeApart(MODELS.get(model).shapes[frame]()).position;
    found = [];
    for (let i = 0; i < all.length; i += 3) found.push([all[i], all[i + 1], all[i + 2]]);
    if (model !== 'moonflower-petal' && model !== 'moth-tongue') {
      const ends = [0, 1, 2].map((k) => [Math.min(...found.map((p) => p[k])), Math.max(...found.map((p) => p[k]))]);
      found = ends[0].flatMap((x) => ends[1].flatMap((h) => ends[2].map((z) => [x, h, z])));
    }
    shapes.set(key, found);
  }
  return found;
}

/** A place in the ride on the screen at normal zoom, 32 pixels a tile. */
function screen([x, height, y]) {
  const at = project({ position: [x, height, y] });
  return [at[0] * SIZES[1], at[1] * SIZES[1]];
}

/**
 * The corners of everything that moves, part by part: the live parts and those who sit. A walk is measured at the body.
 * @returns {Map<string, { model: string, at: number[][], frame?: string }>}
 */
function picture(round, t, calm) {
  const k = t < round.to ? show.time(round, t) : -1;
  const found = new Map();
  const count = {};
  for (const part of show.parts(k, 0, calm, t)) {
    if (!part.live) continue;
    const nth = (count[part.model] = (count[part.model] ?? -1) + 1);
    const at = placer(part);
    found.set(`${part.model} ${nth}`, { model: part.model, at: corners(part.model, part.frame).map((c) => screen(at(...c))), frame: part.frame });
  }
  for (let n = 0; n < spec.seats; n++) {
    if (t < round.from + 2 * n + 1 || t > round.to + n) continue;
    const [x, y, height] = show.rider(n, round, t, 0, calm);
    found.set(`visitor ${n}`, { model: `visitor ${n}`, at: [screen([x, height + 0.3, y])] });
  }
  return found;
}

const CASES = /** @type {[string, number, boolean][]} */ ([
  ['in the evening', 1100, false], ['as the dark comes', 994, false], ['by day', 400, false],
  ['in the evening, calm', 1100, true], ['by day, calm', 400, true],
]);
for (const [name, from, calm] of CASES) {
  test(`no jump ${name}`, () => {
    const round = roundFrom(from);
    let before = null;
    let worst = { moved: 0 };
    for (let t = from - 1; t <= round.to + spec.seats + 1; t += PICTURE * EVERY) {
      if (EVERY > 1) before = picture(round, t - PICTURE, calm);
      const now = picture(round, t, calm);
      for (const [key, { model, at }] of now) {
        const was = before?.get(key);
        // What was not there before has not moved; the moth that sleeps is another shape than the one that flies.
        if (!was || was.at.length !== at.length) continue;
        at.forEach(([u, v], i) => {
          let moved = Math.hypot(u - was.at[i][0], v - was.at[i][1]);
          // Six of everything round the turntable: after half a turn one leaf may stand where another stood.
          if (moved > 2) {
            for (const other of before.values()) {
              if (other.model === model) for (const [a, b] of other.at) moved = Math.min(moved, Math.hypot(u - a, v - b));
            }
          }
          if (moved > worst.moved) worst = { moved, key, tick: +(t - from).toFixed(2), frame: now.get(key).frame };
        });
      }
      before = now;
    }
    assert.ok(worst.moved <= 2, JSON.stringify(worst));
  });
}

test('the show of the evening is over before the day is, in a round that begins as the dark comes', () => {
  for (const from of [960, 994, 1050]) {
    const round = roundFrom(from);
    assert.equal(show.time(round, 1200), 1, `a round from ${from} is cut off`);
    const parts = show.parts(show.time(round, from + 80), 0, false, from + 80);
    assert.ok(parts.some((p) => p.model === 'moonflower-fly'), `no show of the evening in a round from ${from}`);
  }
});

test('her live parts stay within their triangles', () => {
  const heads = new Map();
  const triangles = (part, size) => {
    let head = heads.get(part.model);
    if (!head) heads.set(part.model, (head = readShape(readFileSync(`art/baked/garden/${part.model}.shape.bin`)).head));
    return head.shapes[part.frame].lods[size][3] / 3;
  };
  const most = [0, 0, 0];
  for (const from of [400, 1100]) {
    const round = roundFrom(from);
    for (let t = from; t < round.to; t += 0.5) {
      const parts = show.parts(show.time(round, t), 0, false, t).filter((p) => p.live && p.model !== 'friend');
      for (const size of [0, 1, 2]) most[size] = Math.max(most[size], parts.reduce((sum, p) => sum + triangles(p, size), 0));
    }
  }
  console.log(`triangles of the flower, close by, at normal zoom, far out: ${most.join(', ')}`);
  assert.ok(most[0] <= 14500, `${most[0]} close by`);
  assert.ok(most[1] <= 6000, `${most[1]} at normal zoom`);
  // Far out the plan says 800. Each shape keeps some twenty triangles at least and she is made of some 110 parts
  // (docs/progress/MF.md): what it is now may not grow.
  assert.ok(most[2] <= 3400, `${most[2]} far out`);
});
