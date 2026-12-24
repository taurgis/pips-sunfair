/**
 * @file Nobody and nothing goes through anything on the Moonflower (docs/rides/moonflower.md), at 60 moments a second
 * of a whole round, in the evening and by day.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import show from '../../../src/render/rides/moonflower.js';
import { flowerAt } from '../../../src/render/rides/moonflower-time.js';
import { PETALS, PIECES, petalPose, pieceShape } from '../../../src/render/rides/moonflower-petals.js';
import spec from '../../../src/shared/catalog/rides/moonflower.js';
import { TICKS_PER_SECOND } from '../../../src/shared/clock.js';
import { partOnly } from '../../helpers/part.mjs';
import { apart, bridgeShape, near, petalShape, pierces, placed, placer, through } from './moonflower-bodies.js';

/** As thick as a visitor, and how tall one stands and sits. */
const THICK = 0.19;
const TALL = { walking: 0.71, sitting: 0.61 };
/** Two who walk or sit beside each other are this far apart at least. */
const ROOM = 0.32;
const RIDERS = spec.seats;
/** Moments a second that are looked at: all sixty, but in the quick check when nothing of hers changed. */
const LOOKS = partOnly(import.meta.url) ? 8 : 60;
const roundFrom = (from) => ({ from, to: from + 2 * RIDERS + spec.round, seats: Int16Array.from({ length: RIDERS }, (_, i) => i) });

/** Somebody on the ride as the line through the middle of their post. */
function body(rider) {
  const [x, y, height, turn, walking, pitch = 0, roll = 0] = rider;
  const tall = walking ? TALL.walking : TALL.sitting;
  const at = placer({ x, y, height, turn: walking ? 0 : turn, pitch: walking ? 0 : pitch, roll: walking ? 0 : roll });
  return { walking, line: [at(0, THICK, 0), at(0, tall - THICK, 0)] };
}

/** The petals at this moment; what goes through what is remembered, because they often stand still. */
const petalsSeen = new Map();
function petalsOf(parts) {
  const list = parts.filter((p) => p.model === 'moonflower-petal');
  const key = list.map((p) => `${p.frame}${p.x.toFixed(3)}${p.y.toFixed(3)}${p.height.toFixed(3)}${p.pitch.toFixed(4)}`).join();
  let found = petalsSeen.get(key);
  if (!found) {
    const pieces = list.map((part, i) => ({ petal: Math.floor(i / PIECES), ...placed(petalShape(part.frame), part) }));
    const cuts = [];
    for (let a = 0; a < pieces.length; a++) {
      for (let b = a + 1; b < pieces.length; b++) {
        if (pieces[a].petal !== pieces[b].petal && through(pieces[a], pieces[b])) cuts.push(`${pieces[a].petal}x${pieces[b].petal}`);
      }
    }
    petalsSeen.set(key, (found = { pieces, cuts, bridges: new Map() }));
  }
  return found;
}

/** What goes through what at tick t of this round. */
function troubles(round, t) {
  const k = t < round.to ? show.time(round, t) : -1;
  const parts = show.parts(k, 0, false, t).map((p) => ({ ...p }));
  const { pieces, cuts, bridges } = petalsOf(parts);
  const found = cuts.map((pair) => `petal through petal ${pair}`);
  for (const { petal, low, high } of pieces) {
    if (Math.max(-low[0], high[0]) > spec.w / 2 || Math.max(-low[2], high[2]) > spec.h / 2) found.push(`petal ${petal} past the lot`);
    if (high[2] > spec.door[1] - spec.cy && low[1] < TALL.walking) found.push(`petal ${petal} low over the yard`);
  }
  const leaf = parts.find((p) => p.model === 'moonflower-bridge');
  const where = `${leaf.x.toFixed(3)} ${leaf.y.toFixed(3)} ${leaf.pitch.toFixed(4)}`;
  if (!bridges.has(where)) {
    const bridge = placed(bridgeShape(), leaf);
    bridges.set(where, pieces.filter((p) => through(p, bridge)).map((p) => `bridge through petal ${p.petal}`));
  }
  found.push(...bridges.get(where));

  const bodies = [];
  for (let n = 0; n < RIDERS; n++) {
    if (t >= round.from + 2 * n + 1 && t <= round.to + n) bodies.push({ n, ...body(show.rider(n, round, t)) });
  }
  for (const one of bodies) {
    for (const p of pieces) if (near(one.line, THICK, p)) found.push(`petal ${p.petal} through visitor ${one.n}`);
  }
  for (let a = 0; a < bodies.length; a++) {
    for (let b = a + 1; b < bodies.length; b++) {
      if (apart(bodies[a].line, bodies[b].line) < ROOM) found.push(`visitors ${bodies[a].n} and ${bodies[b].n} touch`);
    }
  }
  for (const moth of parts.filter((p) => p.model === 'moth')) {
    const at = placer(moth);
    const lines = moth.frame === 'rest'
      ? [{ line: [at(0, 0, -0.3), at(0, 0.3, 0)], r: 0.12 }]
      : [{ line: [at(0, 0, 0.4), at(0, 0, -0.5)], r: 0.14 }, { line: [at(-1, 0.02, -0.1), at(1, 0.02, -0.1)], r: 0.08 }];
    for (const { line, r } of lines) {
      for (const p of pieces) if (near(line, r, p)) found.push(`moth through petal ${p.petal}`);
      for (const one of bodies) if (apart(line, one.line) < r + THICK - 0.02) found.push(`moth through visitor ${one.n}`);
    }
  }
  return found;
}

for (const [name, from] of [['in the evening', 1100], ['as the dark comes', 994], ['by day', 400]]) {
  test(`nothing goes through anything ${name}, at 60 moments a second`, () => {
    const round = roundFrom(from);
    const step = TICKS_PER_SECOND / LOOKS;
    for (let t = round.from; t < round.to + RIDERS; t += step) {
      const found = troubles(round, t);
      assert.deepEqual(found, [], `${(t - round.from).toFixed(2)} ticks into the round`);
    }
  });
}

test('the shut bud has no hole but the way in, from any side', () => {
  const all = [];
  const poses = Array.from({ length: PIECES }, () => ({ x: 0, y: 0, height: 0, turn: 0, pitch: 0 }));
  const shut = flowerAt(9.5, 1100, true, false);
  assert.ok(shut.open.every((o) => o < 0.01), 'she is shut');
  for (let i = 0; i < PETALS; i++) {
    petalPose(i, 0, poses, 0).forEach((pose, k) => all.push(...placed(petalShape(pieceShape(i, k, 0)), pose).tris));
  }
  const holes = [];
  for (let up = 0; up < 45; up++) {
    for (let round = 0; round < 180; round++) {
      const high = ((up + 0.5) / 45) * (Math.PI / 2);
      const way = ((round + 0.5) / 180) * Math.PI * 2;
      const from = [0, 1.05, 0];
      const to = [Math.sin(way) * Math.cos(high) * 6, 1.05 + Math.sin(high) * 6, Math.cos(way) * Math.cos(high) * 6];
      if (!all.some((tri) => pierces(from, to, tri))) holes.push([(way * 180) / Math.PI, (high * 180) / Math.PI]);
    }
  }
  // The slot of the way in, which the leaf that was the bridge stands before.
  assert.ok(holes.every(([way, high]) => way > 20 && way < 40 && high < 33), JSON.stringify(holes.slice(0, 12)));
});
