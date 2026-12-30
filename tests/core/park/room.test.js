// Nothing through anything: nothing is put down or moved into the rails of a coaster, and a coaster is laid clear of
// what stands. The heights that both go by are held against the baked models.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { readTrack } from '../../../src/core/coaster/index.js';
import { BELOW } from '../../../src/core/coaster/rules.js';
import { deepOf, tallOf } from '../../../src/core/coaster/tall.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { rowsOf } from '../../../src/core/park/stays.js';
import { AREAS, RIDES, THINGS, WILD } from '../../../src/shared/catalog/index.js';
import { N } from '../../../src/shared/iso.js';
import { SHAPES } from '../coaster/shapes.mjs';

const BAKED = new URL('../../../art/baked/', import.meta.url);
const models = new Map();
for (const set of readdirSync(BAKED)) {
  for (const file of readdirSync(new URL(`${set}/`, BAKED)).filter((name) => name.endsWith('.json'))) {
    const facts = JSON.parse(readFileSync(new URL(`${set}/${file}`, BAKED), 'utf8'));
    if (typeof facts.tall === 'number') models.set(file.slice(0, -5), facts);
  }
}
/** What a track leaves free above the height of a thing before its spine would touch. */
const SPARE = BELOW - 0.13;
/** How high the star of a feast stands on the highest point of a ride. */
const STAR = 0.27;

test('every height that a track goes by covers its model', () => {
  for (const kind of new Set([...Object.keys(THINGS), ...Object.keys(WILD)])) {
    const facts = models.get(kind);
    if (facts) assert.ok(tallOf(kind) >= facts.tall - 0.001, `${kind} is ${facts.tall} high, counted as ${tallOf(kind)}`);
  }
  for (const kind of Object.keys(RIDES)) {
    const facts = models.get(kind);
    // The station of a coaster goes by its roof: only its flags are higher. A ride on a track stands in that house.
    if (!facts || kind === 'coaster') continue;
    if (RIDES[kind].track) {
      assert.ok(facts.tall <= models.get('coaster').tall + 0.005, `${kind} is ${facts.tall} high, more than the coaster's house`);
      continue;
    }
    const star = Math.max(0, ...(facts.hang?.top ?? []).map((point) => point[2] + STAR));
    const high = Math.max(facts.tall, star);
    assert.ok(tallOf(kind) + SPARE >= high - 0.005, `${kind} is ${high} high, counted as ${tallOf(kind)}`);
  }
});

function open() {
  const state = newState('home');
  state.open = AREAS.map((area) => area.name).filter((name) => name === 'meadow' || name === 'garden');
  state.cart = 40;
  state.known = [...Object.keys(RIDES)];
  return createPark(state);
}

function withCoaster() {
  const park = open();
  assert.equal(park.ask({ do: 'track', line: SHAPES.eight(32, 40) }, 0).ok, true);
  return park;
}

const trackIn = (park) => readTrack(park.state.rides.find((ride) => ride.kind === 'coaster').track.points);

/** The lowest rail over these tiles: a whole tile, without the room beside the rails. */
function lowest(track, tiles) {
  const inside = new Set(tiles);
  let low = Infinity;
  for (let i = 0; i < track.n; i++) {
    if (inside.has(Math.floor(track.y[i]) * N + Math.floor(track.x[i]))) low = Math.min(low, track.h[i]);
  }
  return low;
}

function tilesOfRide(ride) {
  return rowsOf(ride, 0, deepOf(ride.kind));
}

/** Nothing that stands there reaches into the rails of the coaster. */
function assertClear(park, what) {
  const track = trackIn(park);
  for (const ride of park.state.rides.filter((one) => one.kind !== 'coaster')) {
    const low = lowest(track, tilesOfRide(ride));
    assert.ok(low >= tallOf(ride.kind) + SPARE, `${what}: a ${ride.kind} at ${ride.x},${ride.y} under a rail at ${low}`);
  }
  for (const thing of park.state.things) {
    const low = lowest(track, [thing.tile]);
    assert.ok(low >= tallOf(thing.kind) + SPARE, `${what}: a ${thing.kind} on tile ${thing.tile} under a rail at ${low}`);
  }
}

test('a ride, a stall or a tree that is put down never reaches into the rails', () => {
  const kinds = [
    ['ride', 'sunflower-wheel'], ['ride', 'carousel'], ['ride', 'giraffe-slide'], ['ride', 'teacups'],
    ['thing', 'chips'], ['thing', 'tree2'], ['thing', 'stonepine'], ['thing', 'lamp'],
  ];
  const base = withCoaster();
  const { x, y } = trackIn(base).hills[0];
  let asked = 0;
  for (const [what, kind] of kinds) {
    for (let dx = -8; dx <= 8; dx += 2) {
      for (let dy = -6; dy <= 8; dy += 2) {
        const park = withCoaster();
        if (!park.ask({ do: what, kind, x: x + dx, y: y + dy }, 0).ok) continue;
        asked++;
        assertClear(park, kind);
      }
    }
  }
  assert.ok(asked > 200, `only ${asked} places were taken`);
});

test('where nothing fits and a rail is in the way, the answer says where it hangs', () => {
  const park = withCoaster();
  const track = trackIn(park);
  const i = track.h.findIndex((h, k) => h < 3 && h > 1.5 && k * track.step > track.lift.to);
  const [x, y] = [track.x[i], track.y[i]];
  // Rocks all round, so that there is no other place within reach of the finger.
  for (let u = -9; u <= 9; u++) for (let v = -9; v <= 9; v++) park.ask({ do: 'thing', kind: 'rock', x: x + u, y: y + v }, 0);
  const answer = park.can({ do: 'ride', kind: 'sunflower-wheel', x, y });
  assert.equal(answer.ok, false);
  assert.ok(answer.where, 'no spot to show');
  const [wx, wy, high] = answer.where;
  assert.ok(high < tallOf('sunflower-wheel') + BELOW, `the rail at ${high} is no hindrance`);
  assert.ok(Math.hypot(wx - x, wy - y) < 6, `the spot at ${wx},${wy} is far from the finger`);
});

test('a coaster is laid clear of what stands, also of tall trees and stalls', () => {
  const park = open();
  for (let x = 20; x <= 44; x += 3) {
    park.ask({ do: 'thing', kind: x % 2 ? 'chips' : 'stonepine', x, y: 36 }, 0);
    park.ask({ do: 'thing', kind: x % 2 ? 'spruce' : 'drinks', x, y: 45 }, 0);
  }
  if (park.ask({ do: 'track', line: SHAPES.oval(32, 40) }, 0).ok) assertClear(park, 'a new coaster');
});

test('what already stands under low rails stays, and the park goes on', () => {
  const park = withCoaster();
  const track = trackIn(park);
  const i = track.h.findIndex((h) => h < 2);
  const tile = Math.floor(track.y[i]) * N + Math.floor(track.x[i]);
  park.state.things.push({ id: 900, kind: 'stonepine', tile, opens: 0, since: 0 });
  const answer = park.ask({ do: 'thing', kind: 'bin', x: 24, y: 54 }, 0);
  assert.equal(answer.ok, true);
  assert.ok(park.state.things.some((thing) => thing.id === 900), 'the old tree is gone');
});

test('a coaster that is moved takes its rails nowhere they do not fit', () => {
  let moved = 0;
  for (const [dx, dy] of [[0, 3], [2, 0], [-3, 1], [0, -2], [4, 4]]) {
    const park = withCoaster();
    const coaster = park.state.rides[0];
    for (let x = 18; x <= 46; x += 4) {
      park.ask({ do: 'thing', kind: 'stonepine', x, y: 34 }, 0);
      park.ask({ do: 'thing', kind: 'chips', x, y: 47 }, 0);
    }
    const answer = park.ask({ do: 'move', id: coaster.id, x: coaster.x + 2 + dx, y: coaster.y + 1.5 + dy }, 0);
    if (!answer.ok) continue;
    moved++;
    assertClear(park, 'a moved coaster');
  }
  assert.ok(moved > 0, 'it moved nowhere');
});
