/** What is heard where the child looks: how near, what turns, which tune, and no flicker at a border. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAround, DWELL_MS, EVENING_TICK } from '../../src/app/around.js';
import { N, TILES, tileOf } from '../../src/shared/iso.js';

/** A round island: meadow left of x 32, the wood right of it, sea outside a circle of 27 tiles. */
function island() {
  const ground = new Uint8Array(TILES);
  const area = new Uint8Array(TILES);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      ground[tileOf(x, y)] = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) < 27 ? 1 : 0;
      area[tileOf(x, y)] = x < 32 ? 0 : 1;
    }
  }
  return { ground, area, areas: [{ name: 'meadow' }, { name: 'forest' }, { name: 'beach' }], giants: [{ kind: 'elephant', area: 'beach', x: 20, y: 20 }] };
}

function setup({ open = ['meadow', 'forest'], rides = [], things = [], rounds = [{ from: 0, to: 2000 }], visitors = 0, water = new Map() } = {}) {
  const told = [];
  let clock = 0;
  const park = { state: { open, rides, things, water }, world: island() };
  const plan = {
    count: visitors,
    where: (n, t, out) => Object.assign(out, { x: 20 + (n % 3), y: 30 }),
    visitor: (n) => ({ animal: n % 2 ? 'duck' : 'rabbit' }),
    rounds: () => rounds,
  };
  const around = createAround({
    audio: /** @type {any} */ ({ around: (voices, place) => told.push({ at: clock, voices, ...place }) }),
    park: () => /** @type {any} */ (park), plan: () => /** @type {any} */ (plan), now: () => clock,
  });
  /** Frames of 50 ms; `look(i)` gives the camera and the tick. */
  const run = (ms, look) => {
    for (let i = 0; i < ms / 50; i++) {
      clock += 50;
      const [camera, t] = look(i);
      around.update(camera, t);
    }
    return told.at(-1);
  };
  return { told, run, pause: (ms) => { clock += ms; } };
}

const at = (x, y = 30, zoom = 1) => ({ x, y, zoom });
const still = (camera, t = 300) => () => [camera, t];
const ride = (id, x, y, kind = 'carousel') => ({ id, kind, x, y, opens: 0 });

test('a ride is near when the child looks at it, gone far away, and comes from its side', () => {
  const { run } = setup({ rides: [ride(1, 19, 29)] });
  const close = run(300, still(at(20.5, 30.5))).voices[0];
  assert.deepEqual([close.kind, close.near, close.playing], ['carousel', 1, true]);
  const off = run(300, still(at(25.5, 30.5))).voices[0];
  assert.ok(off.near > 0.3 && off.near < 0.8 && off.side < 0, `${off.near} ${off.side}`);
  assert.equal(run(300, still(at(45, 30))).voices.length, 0);
});

test('zoomed out, one hears farther', () => {
  const { run } = setup({ rides: [ride(1, 19, 29)] });
  assert.equal(run(300, still(at(32, 30.5))).voices.length, 0);
  assert.equal(run(300, still(at(32, 30.5, 0.4))).voices.length, 1);
});

test('a ride that stands still is told as still; stalls are there while they are open; a giant only when awake', () => {
  const idle = setup({ rides: [ride(1, 19, 29)], rounds: [{ from: 500, to: 550 }] });
  assert.equal(idle.run(300, still(at(20, 30), 300)).voices[0].playing, false);
  assert.equal(idle.run(300, still(at(20, 30), 520)).voices[0].playing, true);
  const stall = { id: 2, kind: 'icecream', tile: tileOf(20, 30), opens: 400 };
  const stalls = setup({ things: [stall], open: ['meadow'] });
  assert.equal(stalls.run(300, still(at(20, 30), 300)).voices[0].playing, false);
  assert.deepEqual(stalls.run(300, still(at(20, 30), 500)).voices.map((v) => [v.kind, v.playing]), [['icecream', true]]);
  const giant = setup({ open: ['meadow', 'beach'] });
  assert.deepEqual(giant.run(300, still(at(20, 20))).voices.map((v) => v.kind), ['elephant']);
});

test('the tune of another area starts only when it has been in the middle for two seconds', () => {
  const { run, told } = setup();
  assert.equal(run(1000, still(at(25))).area, 'meadow', 'the first is there at once');
  run(DWELL_MS - 200, still(at(40)));
  assert.equal(told.at(-1).area, 'meadow');
  assert.equal(run(600, still(at(40))).area, 'forest');
});

test('walking to and fro over the border does not make the tune flicker', () => {
  const { run, told } = setup();
  // A recorded walk: one minute over the border, a little more on one side each time.
  const walk = (i) => [at(32 + Math.sin(i / 7) * 1.5 + Math.sin(i / 3) * 0.4), 300 + i * 0.085];
  run(60000, walk);
  const changes = told.filter((call, i) => i && call.area !== told[i - 1].area);
  assert.equal(changes.length, 0, `${changes.length} changes`);
});

test('over the sea and under the clouds the last tune goes on', () => {
  const { run } = setup({ open: ['meadow'] });
  run(500, still(at(20)));
  assert.equal(run(4000, still(at(40))).area, 'meadow', 'the wood is under the clouds');
  assert.equal(run(4000, still(at(2, 2))).area, 'meadow');
});

test('the evening has its own tune when the lamps come on, and the morning brings the area back', () => {
  const { run } = setup();
  assert.equal(run(500, still(at(20), EVENING_TICK - 10)).evening, false);
  assert.equal(run(DWELL_MS + 500, still(at(20), EVENING_TICK + 10)).evening, true);
  assert.equal(run(DWELL_MS + 1000, still(at(20), 100)).evening, false);
});

test('the sun that runs by itself is not dragged; a finger on it is, and it passes', () => {
  const { run, told } = setup();
  run(3000, (i) => [at(20), 300 + i * 0.085]);
  assert.ok(told.every((call) => !call.dragged));
  assert.equal(run(500, (i) => [at(20), 300 - i * 20]).dragged, true);
  assert.equal(run(1500, still(at(20), 120)).dragged, false);
});

test('the animals near by and the sea at the edge are counted', () => {
  const { run } = setup({ visitors: 6 });
  const middle = run(1000, still(at(21)));
  assert.deepEqual(middle.animals, { rabbit: 3, duck: 3 });
  assert.equal(middle.sea, 0);
  const edge = run(1000, still(at(6, 32)));
  assert.ok(edge.sea > 0.5);
});

test('water that was drawn is heard by it, not far from it', () => {
  const pond = new Map([-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [tileOf(20 + dx, 30 + dy), { opens: 0 }])));
  const { run } = setup({ water: pond });
  assert.ok(run(1000, still(at(20.5, 30.5))).water > 0.5);
  assert.equal(run(1000, still(at(40, 30))).water, 0);
});

test('after the start screen everything is heard anew, and it is told a few times a second only', () => {
  const { run, told, pause } = setup();
  run(1000, still(at(20)));
  assert.ok(told.length <= 8, `${told.length} calls in a second`);
  pause(30000);
  assert.equal(run(100, still(at(40), 800)).area, 'forest');
  assert.equal(told.at(-1).dragged, false);
});
