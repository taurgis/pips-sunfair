import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, packPark, readPark, standingWild, themeOf, MOST_RIDES } from '../../../src/core/park/index.js';
import { RIDES } from '../../../src/shared/catalog/index.js';
import { N, tileOf } from '../../../src/shared/iso.js';
import { LOW, lowTrackState, newState, richState, sketchPark } from './parks.js';

const carousel = { do: /** @type {const} */ ('ride'), kind: 'carousel', x: 28, y: 52 };
const things = (park, kind) => park.state.things.filter((thing) => thing.kind === kind);
/** A park with a carousel, put there this morning. */
function withCarousel(start) {
  const park = createPark(start);
  const { made } = /** @type {any} */ (park.ask(carousel, 0));
  return { park, id: made[0] };
}

test('a ride comes where the finger points, with a path under it that grows to the avenue', () => {
  const park = createPark();
  const seen = park.can(carousel);
  assert.equal(park.state.rides.length, 0, 'can changes nothing');
  const answer = park.ask(carousel, 0);
  assert.deepEqual(answer, seen);
  assert.ok(answer.ok);
  const [ride] = park.state.rides;
  assert.deepEqual(answer.ok && answer.lot, { x: ride.x, y: ride.y, w: 3, h: 4 });
  assert.equal(ride.gate, tileOf(ride.x + 2, ride.y + 4));
  assert.equal(ride.out, tileOf(ride.x, ride.y + 4));
  assert.equal(ride.since, 1);
  assert.equal(park.state.cart, 2);
});

test('a finger never has to aim: on a taken place the nearest free one is found', () => {
  const { park } = withCarousel();
  assert.ok(park.ask(carousel, 0).ok);
  const [a, b] = park.state.rides;
  assert.ok(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 6);
});

test('every reason for no', () => {
  const why = (park, what) => {
    const answer = park.ask(what, 0);
    return answer.ok ? 'ok' : answer.why;
  };
  const park = createPark();
  assert.equal(why(park, { ...carousel, x: 0, y: 0 }), 'sea');
  assert.equal(why(park, { ...carousel, x: 9, y: 12 }), 'clouds', 'under clouds');
  assert.equal(why(park, { ...carousel, kind: 'swan-pond' }), 'clouds', 'a ride of the garden');
  assert.equal(why(park, { ...carousel, kind: 'elephant' }), 'no-room', 'a giant is not put down');
  assert.equal(why(park, { do: 'track', line: [[28, 50], [29, 50]] }), 'clouds', 'no rails on the first day');
  assert.equal(why(park, { do: 'thing', kind: 'icecream', x: 36, y: 52 }), 'no-friend');
  assert.equal(why(park, { do: 'unpath', tiles: [tileOf(32, 50)] }), 'last-road', 'the avenue');
  assert.equal(why(park, { do: 'open', area: 'garden' }), 'clouds', 'not enough hearts');
  for (let i = 0; i < 3; i++) park.ask(carousel, 0);
  assert.equal(why(park, carousel), 'cart-empty');
  // No path within reach of a finger far out on the grass.
  assert.equal(why(createPark(), { do: 'thing', kind: 'bin', x: 23, y: 40 }), 'not-beside-path');
  const rich = createPark(richState());
  assert.equal(why(rich, { do: 'track', line: [[28, 50], [29, 50]] }), 'too-short');
});

test('a path under a ride cannot be taken away, another one can, and what leads nowhere goes with it', () => {
  const { park } = withCarousel();
  const [ride] = park.state.rides;
  assert.deepEqual(park.ask({ do: 'unpath', tiles: [ride.gate] }, 0), { ok: false, why: 'last-road' });
  const stub = [tileOf(34, 50), tileOf(35, 50), tileOf(36, 50)];
  assert.ok(park.ask({ do: 'path', tiles: stub }, 0).ok);
  assert.ok(park.ask({ do: 'unpath', tiles: [stub[0]] }, 0).ok);
  assert.ok(stub.every((tile) => !park.state.paths.has(tile)));
});

test('a line that touches nothing grows the last bit', () => {
  const park = createPark();
  const line = [tileOf(27, 50), tileOf(26, 50)];
  const answer = park.ask({ do: 'path', tiles: line }, 0);
  assert.ok(answer.ok && answer.ways.length > 0);
  assert.ok(line.every((tile) => park.state.paths.has(tile)));
});

test('moving: in place for what was put down just now, else the old one stays until that tick', () => {
  const { park, id } = withCarousel();
  park.ask({ do: 'paint', id, paint: 3 }, 0);
  park.ask({ do: 'theme', id, theme: 'winter' }, 0);
  park.ask({ do: 'move', id, x: 22, y: 50 }, 0);
  assert.equal(park.state.rides.length, 1);
  assert.equal(park.state.rides[0].id, id);
  const moved = park.ask({ do: 'move', id, x: 40, y: 50 }, 500);
  assert.ok(moved.ok);
  const [old, fresh] = park.state.rides;
  assert.equal(old.until, 500);
  assert.deepEqual([fresh.opens, fresh.until, fresh.paint, fresh.theme, fresh.since], [500, undefined, 3, 'winter', 1]);
  assert.equal(park.state.cart, 2, 'moving costs nothing');
  assert.ok(park.undo());
  assert.equal(park.state.rides.length, 1);
});

test('taking away gives the ride back to the cart', () => {
  const { park, id } = withCarousel();
  assert.ok(park.ask({ do: 'remove', id }, 700).ok);
  assert.equal(park.state.rides[0].until, 700);
  assert.equal(park.state.cart, 3);
  assert.deepEqual(park.ask({ do: 'remove', id }, 700), { ok: false, why: 'no-room' });
});

test('things come along with the sun: what came is there earlier, what went is gone earlier', () => {
  const { park, id } = withCarousel();
  park.ask({ do: 'thing', kind: 'tree', x: 36, y: 50 }, 600);
  park.ask({ do: 'remove', id }, 800);
  assert.equal(park.turnedTo(900), false);
  assert.equal(park.turnedTo(300), true);
  assert.equal(things(park, 'tree')[0].opens, 300);
  assert.equal(park.state.rides[0].until, 300);
  assert.ok([...park.state.paths.values()].every((stay) => stay.opens === 0 && stay.until === undefined));
  // What came and went again after the sun was never there.
  assert.equal(park.turnedTo(0), true);
  assert.equal(park.state.rides.length, 0);
});

test('undo gives back the step before, also after the sun was let go', () => {
  const park = createPark();
  park.ask(carousel, 800);
  park.ask({ do: 'thing', kind: 'tree', x: 36, y: 50 }, 900);
  park.turnedTo(200);
  park.undo();
  assert.equal(park.state.rides[0].opens, 200);
  assert.equal(things(park, 'tree').length, 0);
  park.undo();
  assert.equal(park.state.rides.length, 0);
  assert.equal(park.state.cart, 3);
  assert.equal(park.canUndo, false);
});

test('the evening counts the best version of a day, and the garden opens with its elephant', () => {
  const { park } = withCarousel();
  const score = (hearts) => ({ visitors: 0, rode: 0, happy: 0, hearts, wishes: [] });
  assert.deepEqual(park.evening(score(150)), { hearts: 150, opens: null });
  assert.deepEqual(park.evening(score(120)), { hearts: 0, opens: null });
  assert.deepEqual(park.evening(score(210)), { hearts: 60, opens: 'garden' });
  const opened = park.ask({ do: 'open', area: 'garden' }, 1200);
  assert.ok(opened.ok && opened.made.length === 1);
  assert.ok(park.state.rides.some((ride) => ride.kind === 'elephant'));
  assert.ok(park.state.known.includes('swan-pond'));
  assert.equal(park.friends().all, 4);
  // Opening is not undone: what is undone is the carousel.
  assert.ok(park.undo());
  assert.deepEqual(park.state.rides.map((ride) => ride.kind), ['elephant']);
  assert.equal(park.state.hearts, 210);
  assert.deepEqual(park.ask({ do: 'remove', id: park.state.rides[0].id }, 1200), { ok: false, why: 'no-room' });
});

test('the morning: a day more, two rides on the cart, the rails on day two, and nothing left to undo', () => {
  const { park, id } = withCarousel();
  park.ask({ do: 'thing', kind: 'tree', x: 36, y: 50 }, 600);
  park.ask({ do: 'remove', id }, 800);
  park.morning('rain', 'trip');
  assert.deepEqual([park.state.day, park.state.kind, park.state.crowd, park.state.cart], [2, 'rain', 'trip', 5]);
  assert.equal(park.state.rides.length, 0);
  assert.equal(things(park, 'tree')[0].opens, 0);
  assert.ok(park.state.known.includes('coaster'));
  assert.equal(park.canUndo, false);
  park.morning('plain');
  assert.equal(park.state.crowd, undefined);
});

test('a ride that stands there once does not come a second time', () => {
  // The carousel stands in for one here: the rules hold for any ride (gifts.test.js has the gifts).
  RIDES.carousel.once = true;
  try {
    const { park, id } = withCarousel();
    assert.deepEqual(park.ask(carousel, 0), { ok: false, why: 'no-room' });
    assert.ok(park.ask({ do: 'move', id, x: 40, y: 50 }, 0).ok);
    assert.ok(park.ask({ do: 'remove', id }, 0).ok);
    assert.ok(park.ask(carousel, 0).ok);
  } finally {
    delete RIDES.carousel.once;
  }
});

test('the cart brings no more than forty rides in all', () => {
  const { park } = withCarousel();
  for (let day = 0; day < 30; day++) park.morning('plain');
  assert.equal(park.state.cart, MOST_RIDES - 1);
});

test('a drawn coaster is a ride from the cart', () => {
  const park = createPark(richState());
  const line = Array.from({ length: 12 }, (_, i) => /** @type {[number, number]} */ ([25 + i, 45]));
  const answer = park.ask({ do: 'track', line }, 0);
  assert.ok(answer.ok, JSON.stringify(answer));
  const coaster = park.state.rides.find((ride) => ride.kind === 'coaster');
  assert.equal(coaster.track.points.length % 3, 0, 'x, y and height of each point');
  assert.equal(park.state.cart, 59);
  // where there is room beside it depends on the shape of the track, which is the planner's to choose
  const moved = [[2, 0], [-2, 0], [0, 2], [0, -2], [6, 6], [-6, -6], [10, -10]]
    .some(([dx, dy]) => park.ask({ do: 'move', id: coaster.id, x: coaster.x + dx, y: coaster.y + dy }, 0).ok);
  assert.ok(moved);
  const after = park.state.rides.find((ride) => ride.kind === 'coaster');
  assert.equal(after.track.points[0] - coaster.track.points[0], (after.x - coaster.x) * 16);
});

test('no path, ride or thing comes under a low track', () => {
  const park = createPark(lowTrackState());
  park.ask({ do: 'path', tiles: [LOW[0] - 64, LOW[0], LOW[0] + 64] }, 0);
  for (let x = 24; x < 38; x += 2) {
    park.ask({ do: 'thing', kind: 'tree', x, y: 43 }, 0);
    park.ask({ ...carousel, x, y: 41 }, 0);
  }
  assert.ok(LOW.every((tile) => !park.state.paths.has(tile)));
  assert.ok(park.state.things.every((thing) => !LOW.includes(thing.tile) && !LOW.includes(thing.front)));
});

test('the bench: a stall needs a friend, one can move over, and a stall without one is shut', () => {
  const { park } = withCarousel();
  const stall = (kind, more = {}) => park.ask({ do: 'thing', kind, x: 36, y: 50, ...more }, 300);
  assert.ok(stall('icecream').ok);
  assert.ok(stall('drinks').ok);
  assert.deepEqual(park.friends(), { all: 2, free: 0 });
  assert.deepEqual(stall('toilet'), { ok: false, why: 'no-friend' });
  const [icecream] = things(park, 'icecream');
  assert.ok(stall('toilet', { from: icecream.id }).ok);
  assert.deepEqual(things(park, 'icecream').map((t) => [Boolean(t.shut), t.opens]), [[true, 300]]);
  // A new ride brings friends: the shut stall opens again, from that tick.
  park.ask({ ...carousel, x: 40 }, 500);
  assert.deepEqual(things(park, 'icecream').map((t) => [Boolean(t.shut), t.opens, t.until]), [[true, 300, 500], [false, 500, undefined]]);
  park.undo();
  assert.equal(things(park, 'icecream').length, 1);
});

test('taking a ride away shuts the newest stall', () => {
  const { park, id } = withCarousel();
  park.ask({ do: 'thing', kind: 'icecream', x: 36, y: 50 }, 0);
  park.ask({ do: 'remove', id }, 400);
  assert.deepEqual(things(park, 'icecream').map((t) => [Boolean(t.shut), t.until]), [[false, 400], [true, undefined]]);
});

test('the free island has everything: no cart, no bench, no clouds over its two areas', () => {
  const park = createPark(newState('free'));
  assert.deepEqual(park.state.open, ['meadow', 'garden']);
  assert.ok(park.state.rides.some((ride) => ride.kind === 'elephant'));
  assert.ok(park.ask({ do: 'ride', kind: 'swan-pond', x: 40, y: 36 }, 0).ok);
  for (const x of [20, 22, 24, 40, 42, 44, 46, 36]) assert.ok(park.ask({ do: 'thing', kind: 'chips', x, y: 50 }, 0).ok);
  assert.equal(park.state.cart, 0);
});

test('paint and themes are not part of the day', () => {
  const plain = sketchPark();
  const dressed = sketchPark();
  for (const stay of [...dressed.state.rides, ...dressed.state.things]) {
    dressed.ask({ do: 'paint', id: stay.id, paint: stay.id % 7 }, 0);
    dressed.ask({ do: 'theme', id: stay.id, theme: 'winter' }, 0);
  }
  dressed.ask({ do: 'theme', theme: 'lantern' }, 0);
  assert.equal(dressed.state.theme, 'lantern');
  assert.equal(JSON.stringify(dressed.dayInput()), JSON.stringify(plain.dayInput()));
  dressed.ask({ do: 'theme', theme: null }, 0);
  assert.equal(dressed.state.theme, undefined);
});

test('a theme for one thing, an area or the park: the smallest counts, a larger ask clears all under it', () => {
  const park = sketchPark();
  const worn = () => [...park.state.rides, ...park.state.things].map((stay) => themeOf(park.world, park.state, stay));
  // A ride of the meadow.
  const first = park.state.rides.find((ride) => ride.kind === 'carousel');
  const count = (name) => worn().filter((theme) => theme === name).length;
  park.ask({ do: 'theme', theme: 'lantern' }, 0);
  park.ask({ do: 'theme', area: 'garden', theme: 'winter' }, 0);
  park.ask({ do: 'theme', id: first.id, theme: 'plain' }, 0);
  assert.equal(themeOf(park.world, park.state, park.state.rides.find((ride) => ride.id === first.id)), null);
  assert.ok(count('winter') > 3 && count('lantern') > 3);
  const before = packPark(park.state);
  assert.equal(packPark(readPark(before)), before);
  park.ask({ do: 'theme', area: 'meadow', theme: 'winter' }, 0);
  assert.equal(park.state.rides.find((ride) => ride.id === first.id).theme, undefined, 'the choice under it is gone');
  park.undo();
  assert.equal(packPark(park.state), before);
  park.ask({ do: 'theme', theme: 'winter' }, 0);
  assert.equal(count('winter'), worn().length);
  assert.equal(park.state.themes, undefined);
  park.undo();
  assert.equal(packPark(park.state), before, 'one undo brings them all back');
  assert.ok(!('theme' in park.dayInput().rides[0]) && !('themes' in park.dayInput()));
});

test('what grows by itself makes way, and keeps off the paths', () => {
  const park = sketchPark();
  const wild = standingWild(park.world, park.state);
  assert.ok(wild.length > 200);
  const lots = park.state.rides.flatMap(({ kind, x, y }) => [...Array(RIDES[kind].w * RIDES[kind].h).keys()]
    .map((i) => tileOf(x + (i % RIDES[kind].w), y + Math.floor(i / RIDES[kind].w))));
  assert.ok(wild.every((w) => !lots.includes(w.tile) && !park.state.paths.has(w.tile)));
  assert.ok(wild.every((w) => Math.floor(w.x) + Math.floor(w.y) * N >= 0));
  // Something built at noon: the tree was there until then.
  const later = createPark(richState());
  later.ask(carousel, 600);
  assert.ok(standingWild(later.world, later.state).some((w) => w.until === 600));
  assert.deepEqual(standingWild(later.world, later.dayInput()), standingWild(later.world, later.state));
  assert.ok(packPark(later.state).length < 600);
});
