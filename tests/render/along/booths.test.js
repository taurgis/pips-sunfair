// Who works a ride or a stall stands clear of it, seen from close by: nothing of them goes through the counter, a post,
// a rail or the roof, at rest and in every step of waving, and their own arm stays out of their face.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planDay } from '../../../src/core/day/index.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { ARM, createKeepers, HEAD, KEEPERS } from '../../../src/render/along/keeper.js';
import { roundRods } from '../../../src/render/along/rods.js';
import { STEP_UP } from '../../../src/render/crowd/friends.js';
import { AREAS, RIDES, THINGS } from '../../../src/shared/catalog/index.js';
import { SIDES } from '../../../art/models/friends/friends.js';
import { openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';
import { createScenery, shapes, trianglesOf } from '../../../tools/ride-room/park.mjs';
import { apart, boxOf, crossing } from '../../../tools/ride-room/through.mjs';

const STALLS = ['icecream', 'chips', 'drinks', 'toilet'];
const ANIMALS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
/** Laid as a track, or on water that a child draws first; the boats have the booth of all others. */
const SPECIAL = new Set(['coaster', 'lily-boats']);
const BOOTHS = Object.keys(RIDES).filter((kind) => !RIDES[kind].giant && !SPECIAL.has(kind));
/** What stands round who works there. The nub in a counter that carries its evening light is hidden in the counter. */
const BUILT = new Set([...BOOTHS, ...STALLS, 'moonflower-booth', 'coaster', 'coaster-gate', 'moon-ferry', 'moon-ferry-gate']);
/** They stand on something: what touches them under this height of theirs is the floor. */
const FLOOR = 0.02;
/** The arm begins at the cheek. Further than this from the shoulder it stays out of the head: no hand in a face. */
const CHEEK = 0.095;

function emptyPark() {
  const state = newState();
  Object.assign(state, { day: 9, cart: 90, open: AREAS.map((area) => area.name), known: [...Object.keys(RIDES), ...Object.keys(THINGS)] });
  return createPark(state);
}

/** A park with these rides and stalls, or null when one finds no room. */
function filled(rides, things) {
  const park = emptyPark();
  const tiles = openTiles(park);
  for (const [what, kinds] of [['ride', rides], ['thing', things]]) {
    for (const kind of kinds) {
      const found = tiles.some((_, i) => {
        const [x, y] = tiles[(i * 37 + 11) % tiles.length];
        return park.ask(/** @type {any} */ ({ do: what, kind, x: x + 0.5, y: y + 0.5 }), 0).ok;
      });
      assert.ok(found, `${kind} finds a place`);
    }
  }
  return park;
}

/** A park with a coaster, or the Moon ferry, whose trains leave to `dir`. */
function tracked(sort, dir) {
  for (let n = 0; n < 60; n++) {
    const park = emptyPark();
    park.ask(/** @type {any} */ ({ do: 'track', line: stroke(n, openTiles(park), KINDS[n % KINDS.length]), sort }), 0);
    const ride = park.state.rides.find((one) => one.track);
    if (ride && Math.sign(ride.track.points[3] - ride.track.points[0]) === dir) return park;
  }
  throw new Error(`no ${sort ?? 'coaster'} that leaves to ${dir}`);
}

/** Everything that the ride draws of a park, once its pictures are there. */
async function seenIn(park) {
  const scenery = await createScenery(park, planDay(park.dayInput()).result());
  Object.assign(globalThis.window, { innerWidth: 1024, innerHeight: 768 });
  for (let i = 0; i < 30; i++) await scenery.at(300, 1);
  const { still, moving } = await scenery.at(300, 1);
  const all = [...still, ...moving].map((one) => ({ ...one }));
  // Rails, rods and lamps of a track.
  const rods = [];
  for (const data of scenery.recorder.lines.values()) {
    const made = roundRods(data);
    for (let i = 0; i + 36 <= made.length; i += 36) {
      const t = [0, 12, 24].flatMap((c) => [made[i + c], made[i + c + 1], made[i + c + 2]]);
      rods.push({ t, box: boxOf(t), model: 'the track' });
    }
  }
  return { all, rods };
}

/** The triangles of what is built within reach of `who`. */
function round(who, { all, rods }) {
  const reach = [who.x - 0.5, who.x + 0.5, who.h - 0.2, who.h + 1.2, who.y - 0.5, who.y + 0.5];
  const near = rods.filter((one) => !apart(one.box, reach));
  for (const one of all) {
    if (!BUILT.has(one.model)) continue;
    if (Math.hypot(one.x - who.x, one.y - who.y) > one.entry.radius + Math.hypot(...one.entry.centre) + 0.6) continue;
    trianglesOf(one, 0, (t) => {
      const box = boxOf(t);
      if (!apart(box, reach)) near.push({ t: [...t], box, model: one.model });
    });
  }
  return near;
}

/** What `who` goes through, each with where, from their feet. */
function through(who, near) {
  const met = new Map();
  trianglesOf(who, 0, (t, part) => {
    const box = boxOf(t);
    for (const one of near) {
      if (apart(box, one.box)) continue;
      for (const [x, h, y] of crossing(t, one.t)) {
        if (h > who.h + FLOOR) met.set(`${one.model} (part ${part})`, [x - who.x, h - who.h, y - who.y].map((v) => v.toFixed(2)).join(' '));
      }
    }
  });
  return [...met].map(([model, at]) => `${model} at ${at}`);
}

/**
 * How they stand from before the wave until after it, with somebody riding by on this side.
 * @yields {Float32Array} the poses of the pieces
 */
function* waving(who, aside, above) {
  const keepers = createKeepers();
  const { turn } = KEEPERS[who.model];
  const way = (who.turn + turn) * Math.PI * 2 + aside;
  const eye = { x: who.x + 2 * Math.sin(way), h: who.h + above, y: who.y + 2 * Math.cos(way) };
  for (let i = 0; i < 150; i++) {
    const matrices = keepers.pose(who.model, who, i > 40 && i < 110, eye, i / 30, false);
    // Every step while the arm goes up or down, and some of the rest and of the wave itself.
    if (i > 30 && ((i > 40 && i < 58) || i > 109 || i % 5 === 0) && i < 128) yield Float32Array.from(matrices);
  }
}
const EYES = [[0, 0.4], [1.5, 0.2], [-1.5, 0.9]];

function checkWorker(who, scene, eyes = EYES) {
  const near = round(who, scene);
  assert.ok(near.length > 20, `${who.model} stands at something`);
  const entry = shapes.find(`${who.model}-near`, 'stand');
  for (const [aside, above] of eyes) {
    for (const matrices of waving(who, aside, above)) assert.deepEqual(through({ ...who, entry, matrices }, near), []);
  }
}

test('who works a ride goes through nothing of its booth, waving too', async () => {
  const scene = await seenIn(filled(BOOTHS, []));
  const workers = scene.all.filter((one) => one.model === 'booth-friend');
  assert.ok(workers.length >= BOOTHS.length - 2, `${workers.length} booths`);
  // The booths are alike: one side to look to for each.
  for (const [i, who] of workers.entries()) checkWorker(who, scene, [EYES[i % EYES.length]]);
});

for (const [sort, dir] of /** @type {const} */ ([[undefined, 1], [undefined, -1], ['ferry', 1], ['ferry', -1]])) {
  test(`at the station of the ${sort ?? 'coaster'} that leaves to ${dir} nobody stands in the counter or a rail`, async () => {
    const scene = await seenIn(tracked(sort, dir));
    const workers = scene.all.filter((one) => one.model in KEEPERS);
    assert.deepEqual(workers.map((one) => one.model).sort(), sort ? ['booth-friend', 'ferry-mole'] : ['booth-friend']);
    for (const who of workers) checkWorker(who, scene);
  });
}

test('every friend fits behind the counter of every stall, to whichever side they turn', async () => {
  const scene = await seenIn(filled(['carousel', 'teacups', 'swing-boat', 'chair-swing'], STALLS));
  for (const kind of STALLS) {
    const stall = scene.all.find((one) => one.model === kind);
    const far = (one) => Math.hypot(one.x - stall.x, one.y - stall.y);
    const who = scene.all.filter((one) => one.model.startsWith('friend-')).sort((a, b) => far(a) - far(b))[0];
    assert.ok(far(who) < 1.2, `somebody is at the ${kind}`);
    const near = round(who, scene);
    const up = (animal) => (kind === 'toilet' ? 0 : STEP_UP[animal]);
    const floor = who.h - up(who.model.replace('friend-', ''));
    assert.ok(Math.abs(floor) < 1e-6, `${who.model} stands at the counter of the ${kind}`);
    for (const animal of ANIMALS) {
      const entry = shapes.find(`friend-${animal}-near`, 'stand');
      for (const side of Object.values(SIDES)) {
        assert.deepEqual(through({ ...who, h: floor + up(animal), entry, turn: who.turn + side, matrices: null }, near), [], `${animal} at the ${kind}`);
      }
    }
  }
});

test('the arm that waves goes round the face, not through it', () => {
  for (const model of Object.keys(KEEPERS)) {
    const { shoulder, scale } = KEEPERS[model];
    const who = { model, x: 5, y: 5, h: 0, turn: 0, entry: shapes.find(`${model}-near`, 'stand') };
    for (const [aside, above] of EYES) {
      for (const matrices of waving(who, aside, above)) {
        const pieces = { [ARM]: [], [HEAD]: [] };
        trianglesOf({ ...who, matrices }, 0, (t, part) => pieces[part]?.push({ t: [...t], box: boxOf(t) }));
        const joint = [0, 4, 8].map((r) => matrices[r] * shoulder[0] + matrices[r + 1] * shoulder[1] + matrices[r + 2] * shoulder[2] + matrices[r + 3]);
        for (const arm of pieces[ARM]) {
          for (const head of pieces[HEAD]) {
            if (apart(arm.box, head.box)) continue;
            for (const at of crossing(arm.t, head.t)) {
              const far = Math.hypot(...at.map((v, i) => v - joint[i])) / scale;
              assert.ok(far < CHEEK, `${model}: ${far.toFixed(3)} from the shoulder`);
            }
          }
        }
      }
    }
  }
});
