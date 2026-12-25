// Riding along from a seat: how fast the picture turns, what comes near the eyes, the moth, the seats that are chosen
// and what Pip and the animal of the hour do. What stands and moves is what the ride draws (tools/ride-room/park.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planDay } from '../../../src/core/day/index.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { createCarried } from '../../../src/render/along/carried.js';
import { GAZES } from '../../../src/render/along/gazes.js';
import { createLookBack } from '../../../src/render/along/look-back.js';
import { mateOf, pickRound, pickSeat } from '../../../src/render/along/places.js';
import { seatedRide } from '../../../src/render/along/seated-ride.js';
import { createTrainPip, planRide } from '../../../src/render/along/train-pip.js';
import { trainRide } from '../../../src/render/along/train-ride.js';
import { SHOWS } from '../../../src/render/rides/index.js';
import { flowerAt, SHOW } from '../../../src/render/rides/moonflower-time.js';
import { SEATS as LEAVES } from '../../../src/render/rides/moonflower-walk.js';
import { OUT, outFrom } from '../../../src/render/rides/sun-clock-hours.js';
import { AREAS, RIDES, specOf, turnDir } from '../../../src/shared/catalog/index.js';
import { createScenery, shapes, trianglesOf } from '../../../tools/ride-room/park.mjs';
import { shareOf } from '../../../tools/ride-room.mjs';
import { away } from '../../../tools/ride-room/space.mjs';
import { strokeOf } from '../../core/train/strokes.js';

/** Degrees a second that the picture turns at most, and nothing of the park comes nearer to the eyes than this. */
const TURN = 45;
const EYE = 0.14;
/** Trunks and signs are thinned away where they come to the eyes (who.js), and Pip has a test of his own. */
const PASSED = /^(train-stop|tree|tree2|pink|spruce|stonepine|willow|pip|cloud|train-puff)$/;

/** A park with the three seats: the two wonders and a railway with two stops. */
function threeSeats() {
  const state = newState('home');
  state.open = ['meadow', 'garden'].filter((name) => AREAS.some((area) => area.name === name));
  state.cart = 40;
  state.known = Object.values(RIDES).filter((spec) => !spec.giant).map((spec) => spec.kind);
  state.day = 9;
  const park = createPark(state);
  for (const [kind, x, y] of [['moonflower', 30, 44], ['sun-clock', 40, 46], ['carousel', 28, 52], ['swan-pond', 41, 41]]) {
    for (let n = 0; n < 200 && !park.ask({ do: 'ride', kind, x: x + (n % 14) - 7, y: y + Math.floor(n / 14) - 7 }, 0).ok; n++);
  }
  for (const [kind, x, y] of [['icecream', 28, 60], ['lamp', 30, 55], ['tree', 27, 46], ['bench', 35, 50]]) park.ask({ do: 'thing', kind, x, y }, 0);
  for (let k = 0; k < 60 && !park.state.trains?.length; k++) park.ask({ do: 'train', line: strokeOf(k) }, 0);
  return { park, plan: planDay(park.dayInput()).result() };
}

const { park, plan } = threeSeats();
const scenery = await createScenery(park, plan);
Object.assign(globalThis.window, { innerWidth: 4000, innerHeight: 4000 });
const world = /** @type {any} */ ({ recorder: scenery.recorder, shapes });
const rideOf = (kind) => park.state.rides.find((ride) => ride.kind === kind);
const vehicle = (kind) => (kind === 'train' ? trainRide({ park, plan, world }, park.state.trains[0].id)
  : seatedRide({ park, plan, world }, rideOf(kind).id));

/** The rides of the test: what, the tick the child gets on at, calm. */
const RIDDEN = [['moonflower', 1000, false], ['moonflower', 300, false], ['sun-clock', 900, false], ['train', 300, false], ['train', 300, true]];

test('the picture never turns faster than 45 degrees a second', () => {
  for (const [kind, t, calm] of RIDDEN) {
    const ride = vehicle(kind);
    ride.enter(t, calm);
    for (const tall of kind === 'train' ? [0, 1] : [0]) {
      const look = /** @type {any} */ ({});
      let last = null;
      let most = 0;
      for (let sec = 0; sec <= ride.seconds; sec += 1 / 30) {
        const { yaw, pitch } = ride.eye(sec, look, tall);
        const now = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)];
        if (last) {
          const dot = Math.min(1, now[0] * last[0] + now[1] * last[1] + now[2] * last[2]);
          most = Math.max(most, (Math.acos(dot) * 180 * 30) / Math.PI);
        }
        last = now;
      }
      assert.ok(most <= TURN, `${kind} from ${t}: ${most.toFixed(1)} degrees a second`);
    }
  }
});

test('nothing of the park comes to the eyes, not a petal, a rope or a neighbour', async () => {
  for (const [kind, t] of RIDDEN.slice(0, 4)) {
    const ride = vehicle(kind);
    ride.enter(t, false);
    const { from, to } = ride.course;
    for (let sec = 0; sec <= ride.seconds; sec += 0.5) {
      ride.frame(sec);
      const eye = ride.eye(sec, /** @type {any} */ ({}), 0);
      // The park view draws as soon as it is asked; what the ride adds of its own comes before the things are taken.
      const taken = scenery.at(from + (sec / ride.seconds) * (to - from), sec);
      ride.add(/** @type {any} */ ({ moving: { next: () => ({}) } }), sec, 0);
      const { still, moving } = await taken;
      for (const thing of [...still, ...moving]) {
        if (Math.hypot(thing.x - eye.x, thing.y - eye.y) > 4 || PASSED.test(thing.model) || ride.hidden(thing.model, thing.x, thing.h, thing.y)) continue;
        if (ride.sitsIn?.(thing.model, thing.x, thing.y)) continue;
        trianglesOf(thing, 0, (triangle) => {
          const far = away([eye.x, eye.h, eye.y], triangle);
          assert.ok(far >= EYE, `${kind} at ${sec} s: ${thing.model} ${far.toFixed(3)} from the eyes`);
        });
      }
    }
  }
});

test('the moth passes over the head, never through the picture', () => {
  const ride = vehicle('moonflower');
  ride.enter(1000, false);
  const flower = rideOf('moonflower');
  const spec = specOf(flower);
  const { from, to } = ride.course;
  let seen = 0;
  for (let sec = 0; sec <= ride.seconds; sec += 0.1) {
    const tick = from + (sec / ride.seconds) * (to - from);
    const round = plan.rounds(flower.id).find((one) => tick >= one.from && tick < one.to);
    const u = SHOWS.moonflower.time(round, tick) * SHOW;
    const { moth } = flowerAt(u, tick, true, false);
    if (!moth) continue;
    seen++;
    const [x, y] = turnDir([moth.x, moth.y], flower.face ?? 0);
    const eye = ride.eye(sec, /** @type {any} */ ({}), 0);
    const near = Math.hypot(flower.x + spec.cx + x - eye.x, flower.y + spec.cy + y - eye.y);
    assert.ok(near > 0.6 || moth.height > eye.h + 0.15, `at ${sec.toFixed(1)} s the moth is at the eyes`);
  }
  assert.ok(seen > 50, 'the moth comes in the evening');
});

test('the seat of the child: the next round, the best cabin of the clock, and somebody beside them to look at', () => {
  const rounds = plan.rounds(rideOf('moonflower').id);
  const next = rounds[pickRound(rounds, SHOWS.moonflower, 300).nth];
  assert.ok(next.from < 500, 'by day the flower is ridden by day, without waiting for the evening');
  const full = Array.from({ length: 18 }, (_, n) => n);
  for (const seats of [[-1, -1, -1, -1, -1, -1], [1, 2, 3, 4, 5, 6], [-1, -1, -1, -1, 7, -1]]) assert.equal(pickSeat('sun-clock', seats), 4);
  const some = full.map((n) => (n % 5 === 0 ? n : -1));
  const seat = pickSeat('moonflower', some);
  assert.ok(some[seat] < 0);
  const mate = mateOf('moonflower', some, seat);
  assert.ok(mate < 0 || LEAVES[mate].leaf === LEAVES[seat].leaf);
  assert.equal(mateOf('sun-clock', [1, 2, 3, 4, 5, 6], 4), -1);
});

test('the animal of the hour turns its head to the child while it shows itself, and no other part', () => {
  const look = createLookBack({ middle: [40, 46], face: 0 });
  const child = { x: 38.3, y: 46.5 };
  look.frame(outFrom(12) + OUT / 2, child);
  const owl = look.turn('hour-owl', 'head');
  assert.ok(Math.abs(owl) > 0.2, 'round to the side');
  assert.equal(look.turn('hour-owl', 'lids'), owl);
  assert.equal(look.turn('hour-owl', 'body'), 0);
  assert.equal(look.turn('carousel', 'head'), 0);
  assert.ok(Math.abs(look.turn('hour-duck', 'head')) <= 1.3 / (Math.PI * 2) + 1e-9, 'a duck turns its neck less far');
  for (const tick of [outFrom(12), outFrom(12) + OUT, outFrom(12) - 30]) {
    look.frame(tick, child);
    assert.ok(Math.abs(look.turn('hour-owl', 'head')) < 1e-6, 'and looks ahead as it walks');
  }
});

test('Pip greets, comes into the wind, points twice and never turns his neck round', () => {
  /* A train that starts slowly and then goes its full speed round a ring. */
  const where = (sec) => {
    const a = sec < 8 ? (sec * sec) / 160 : 0.4 + (sec - 8) / 10;
    return { x: 30 + 8 * Math.sin(a), y: 40 + 8 * Math.cos(a), heading: a + Math.PI / 2 };
  };
  const sights = [{ x: 30, y: 40, rank: 1 }, { x: 41, y: 41, rank: 2 }, { x: 20, y: 40, rank: 1 }];
  const { acts, points } = planRide(70, () => sights[0], where);
  assert.ok(acts.some((act) => act.name === 'greet') && acts.some((act) => act.name === 'wind'));
  assert.ok(points.length <= 2);
  for (let i = 1; i < acts.length; i++) assert.ok(acts[i].from >= acts[i - 1].to, 'one thing at a time');
  for (const side of [1, -1]) {
    for (const calm of [false, true]) {
      const pip = createTrainPip(70, where, sights, side, calm);
      assert.equal(pip.acts.length > 0, !calm);
      const into = /** @type {any} */ ({});
      for (let sec = 0; sec < 70; sec += 0.05) {
        pip.at(sec, into);
        assert.ok(Math.abs(into.turn) <= 1.36 && Math.abs(into.body) <= 0.91, `${sec.toFixed(2)} s: ${into.turn} ${into.body}`);
      }
    }
  }
});

test('any ride that carries its riders can be sat in: the eyes go with the seat', () => {
  /* A wheel that does not exist: a seat going round a ring once in a round. */
  const show = /** @type {any} */ ({
    kind: 'some-wheel',
    time: (round, t) => Math.max(0, Math.min(1, (t - round.from) / (round.to - round.from))),
    carry: (_seat, k) => [Math.sin(k * 6.283), Math.cos(k * 6.283), 1 + k, k],
  });
  const round = /** @type {any} */ ({ from: 100, to: 160, seats: [3, -1, -1, -1] });
  const way = createCarried({ show, middle: [10, 10], face: 0, round, nth: 0, seat: pickSeat('some-wheel', round.seats), calm: false, gaze: GAZES.any });
  assert.equal(pickSeat('some-wheel', round.seats), 1, 'beside who is there');
  const eye = way.eye(way.seconds / 2, /** @type {any} */ ({}));
  assert.ok(Math.abs(eye.x - 10) < 1.2 && eye.h > 1.5 && eye.h < 2.5);
  assert.equal(way.from, 100);
});

test('in the train Pip takes a quarter of the picture at most, on every screen', () => {
  const [at, count, cornersAt, used] = shapes.find('pip', 'friend').lods[0];
  const { data } = shapes.find('pip', 'friend');
  const view = new DataView(data.buffer, data.byteOffset);
  const points = Array.from({ length: count }, (_, i) => ({
    p: [0, 1, 2].map((k) => view.getInt16(at + i * 12 + k * 2, true) / 2000), part: view.getUint8(at + i * 12 + 6),
  }));
  const pip = { corners: Array.from({ length: used }, (_, i) => view.getUint16(cornersAt + i * 2, true)) };
  for (const t of [100, 900]) {
    const ride = vehicle('train');
    ride.enter(t, false);
    for (let sec = 0; sec <= ride.seconds; sec += 0.5) {
      ride.frame(sec);
      let one = /** @type {any} */ (null);
      ride.add(/** @type {any} */ ({ moving: { next: () => (one = {}) } }), sec, 0);
      const places = points.map(({ p, part }) => {
        const m = one.matrices.subarray((part < 8 ? part : 0) * 12);
        return [0, 1, 2].map((r) => m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3]);
      });
      for (const [wide, high] of [[375, 667], [1024, 768], [1366, 768]]) {
        const tall = Math.min(1, Math.max(0, (high / wide - 1) / 0.6));
        const share = shareOf(pip, places, ride.eye(sec, /** @type {any} */ ({}), tall), wide, high);
        assert.ok(share <= 0.25, `${wide}x${high} from ${t} at ${sec} s: Pip takes ${(share * 100).toFixed(1)} %`);
      }
    }
  }
});
