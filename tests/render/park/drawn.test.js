/**
 * What is drawn against the plan, for a thousand moments of the day in the park of `#look`: everybody at their
 * place, everybody who rides in a seat, walking that follows the ground.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lookPark } from '../../../src/app/look.js';
import { planDay } from '../../../src/core/day/index.js';
import { WALK } from '../../../src/render/crowd/looks.js';
import { STAND_BACK } from '../../../src/render/crowd/friends.js';
import { createCrowd } from '../../../src/render/crowd/index.js';
import { createRideDrawing } from '../../../src/render/park/rides.js';
import { createStalls } from '../../../src/render/park/stalls.js';
import { SHOWS } from '../../../src/render/rides/index.js';
import { ANIMALS } from '../../../src/shared/animals.js';
import { RIDES, specOf, turnDir } from '../../../src/shared/catalog/index.js';
import { MODELS, fakePainter } from './fake.js';

const park = lookPark();
const plan = planDay(park.dayInput()).result();
const painter = fakePainter();
const rides = createRideDrawing(/** @type {any} */ (painter), /** @type {any} */ ({ of: (name) => MODELS.get(name) }));
rides.show(park, plan);
const crowd = createCrowd(/** @type {any} */ (painter));
crowd.show(plan);

/** A thousand moments, between ticks, forwards and then anywhere, as a dragged sun goes. */
const MOMENTS = Array.from({ length: 1000 }, (_, i) => (i < 600 ? i * 2 + 0.37 : ((i * 733) % 1200) + 0.61));

/** The animals that were drawn, with the pictures and with the rides. */
function animals() {
  return painter.puts.filter((put) => ANIMALS.includes(put.model));
}

/** Who is where at t: every visitor who is in the park. */
function expected(t) {
  const out = [];
  const where = /** @type {any} */ ({});
  for (let n = 0; n < plan.count; n++) if (plan.where(n, t, where)) out.push({ ...where, n });
  return out;
}

/** Puts everybody at t, in calm motion when `calm`, and returns what was drawn of them. */
function drawn(t, calm) {
  painter.clear();
  rides.put(t, calm);
  crowd.put(t, (where, at, who) => rides.rider(where, at, calm, who), false, calm);
  rides.flush();
  return animals();
}

/** The places of the seats of a ride, in every picture of it. */
const seatsOf = (kind) => Object.values(MODELS.get(kind)?.seats ?? {}).flat();

/** Where somebody on a ride has to be drawn: for a ride with its own show just where that show says. */
function onRide(who, t) {
  const ride = park.state.rides.find((other) => other.id === who.ride);
  // As it lies there: what a ride says of its seats is for one that looks south, and is turned with it.
  const spec = specOf(ride);
  const [mx, my] = [ride.x + spec.cx, ride.y + spec.cy];
  const own = SHOWS[ride.kind];
  if (own) {
    const [sx, sy, height, , walking] = own.rider(who.seat, plan.rounds(ride.id)[who.round], t, who.round, true);
    const [x, y] = turnDir([sx, sy], ride.face);
    return { seated: !walking, is: (put) => Math.hypot(put.x - mx - x, put.y - my - y) < 1e-6 && Math.abs(put.height - height) < 1e-6 };
  }
  const seats = seatsOf(ride.kind).map(([sx, sy, sh]) => [...turnDir([sx, sy], ride.face), sh]);
  return {
    seated: null,
    is(put) {
      const [x, y] = [put.x - mx, put.y - my];
      if (/\.(sit|straddle|slide|hold|up)\b/.test(put.frame)) {
        // Beside the baked seat when two share one picture of a seat.
        return seats.some((seat) => Math.hypot(seat[0] - x, seat[1] - y) < 0.2 && Math.abs(seat[2] - put.height) < 1e-6);
      }
      return x > -spec.cx - 0.5 && x < spec.w - spec.cx + 0.5 && y > -spec.cy - 0.5 && y < spec.h - spec.cy + 0.5;
    },
  };
}

test('a thousand moments: everybody is drawn at their place, and riders are in a seat or on their way', () => {
  let people = 0;
  let seated = 0;
  let live = 0;
  for (const t of MOMENTS) {
    const wanted = expected(t);
    const shown = drawn(t, true);
    assert.equal(shown.length, wanted.length, `everybody is drawn at ${t}`);
    // Those on foot come in the order of the plan; those a ride draws come after them.
    const left = shown.slice();
    const take = (fits, what) => {
      const i = left.findIndex(fits);
      assert.ok(i >= 0, `${what} at ${t}`);
      return left.splice(i, 1)[0];
    };
    for (const who of wanted.filter((one) => one.doing !== 'ride')) {
      take((put) => !put.live && Math.abs(put.x - who.x) < 1e-6 && Math.abs(put.y - who.y) < 1e-6,
        `${who.n} stands where the plan says`);
      people++;
    }
    for (const who of wanted.filter((one) => one.doing === 'ride')) {
      const should = onRide(who, t);
      const put = take(should.is, `rider ${who.n} is where their ride has them`);
      if (should.seated === null ? /\.(sit|straddle|slide|hold|up)\b/.test(put.frame) : should.seated) seated++;
      // Who sits on a ride with its own show is drawn from their shape, with the ride.
      if (should.seated !== null) assert.equal(Boolean(put.live), should.seated, `rider ${who.n} at ${t}`);
      if (put.live) live++;
    }
  }
  assert.ok(people > 20000 && seated > 2000 && live > 200, `${people} on foot, ${seated} seated, ${live} of them live`);
});

test('every ride shows a picture that there is, at every moment', () => {
  for (const t of MOMENTS) {
    painter.clear();
    rides.put(t, false);
    for (const put of painter.puts) assert.ok(put.model, `a picture at ${t}`);
    assert.ok(painter.puts.length >= park.state.rides.length, `every ride stands at ${t}`);
  }
});

test('the steps follow the ground, not the clock', () => {
  let steps = 0;
  for (const t of MOMENTS.filter((_, i) => i % 10 === 0)) {
    const walkers = drawn(t, true).filter((put) => put.frame.includes('.walk.'));
    for (const put of walkers) {
      const gait = WALK[put.model];
      const frame = Number(put.frame.split('.').at(-1));
      const near = expected(t).some((who) => Math.hypot(who.x - put.x, who.y - put.y) < 1e-6
        && Math.round((who.far / gait.stride) * gait.frames) % gait.frames === frame);
      // Who walks to a seat is not where the plan has the visitor.
      if (expected(t).some((who) => who.doing !== 'ride' && Math.hypot(who.x - put.x, who.y - put.y) < 1e-6)) {
        assert.ok(near, `the picture of a walker follows the ground at ${t}`);
        steps++;
      }
    }
  }
  assert.ok(steps > 100, `${steps} walkers were looked at`);
});

test('what a walker adds to their place is small, and there is none of it in calm motion', () => {
  for (const t of MOMENTS.filter((_, i) => i % 25 === 0)) {
    const calm = drawn(t, true).map((put) => [put.x, put.y, put.height]);
    drawn(t, false).forEach((put, i) => {
      if (/\.(sit|straddle|slide|hold|up)\b/.test(put.frame)) return;
      assert.ok(Math.hypot(put.x - calm[i][0], put.y - calm[i][1]) <= 0.03, `no further than 0.03 tile aside at ${t}`);
      assert.ok(put.height - calm[i][2] <= 0.1, `no higher than a hop at ${t}`);
    });
  }
});

test('putting something down moves nobody at that moment', () => {
  const at = 400;
  const before = drawn(at, true).map((put) => [put.x, put.y]);
  const other = lookPark();
  assert.ok(other.ask({ do: 'thing', kind: 'bin', x: 33, y: 52 }, at).ok);
  const next = planDay(other.dayInput()).result();
  crowd.show(next);
  rides.show(other, next);
  const after = drawn(at, true).map((put) => [put.x, put.y]);
  crowd.show(plan);
  rides.show(park, plan);
  // Everybody who was there is where they were.
  for (const [x, y] of before) assert.ok(after.some(([u, v]) => Math.hypot(u - x, v - y) < 0.3), `somebody left [${x}, ${y}]`);
});

test('a ride that is about to be put down is drawn whole, with what turns', () => {
  const draws = fakePainter();
  const held = createRideDrawing(/** @type {any} */ (draws), /** @type {any} */ ({ of: (name) => MODELS.get(name) }));
  // A coaster is a line that the child draws, not one thing to put down.
  for (const kind of Object.keys(RIDES).filter((name) => MODELS.has(name))) {
    draws.clear();
    assert.equal(held.hold(kind, 10, 20, 2, false), true, kind);
    assert.ok(draws.puts.length, `${kind} shows nothing`);
    assert.ok(draws.puts.every((put) => put.how === 2), kind);
    const turns = SHOWS[kind]?.parts(-1, -1, false, 0).filter((part) => part.live).length ?? 0;
    assert.equal(draws.puts.filter((put) => put.live).length, turns, `${kind} without what turns`);
  }
  assert.equal(held.hold('pine', 10, 20, 2, false), false, 'what is no ride is left to the park view');
});

test('every friend who is about is drawn by the stalls, once, near where the plan has them', () => {
  const stalls = createStalls(/** @type {any} */ (painter));
  stalls.show(plan);
  const where = /** @type {any} */ ({});
  let friends = 0;
  for (const t of MOMENTS) {
    painter.clear();
    stalls.put(t, 0, true, false);
    const shown = painter.puts.filter((put) => put.model?.startsWith('friend-'));
    let wanted = 0;
    for (let n = 0; n < plan.friends.length; n++) {
      if (!plan.friendAt(n, t, where)) continue;
      wanted++;
      // At the counter they stand a little back, so that a bent head stays behind it.
      assert.ok(shown.some((put) => Math.hypot(put.x - where.x, put.y - where.y) <= STAND_BACK + 1e-6), `friend ${n} at ${t}`);
    }
    assert.equal(shown.length, wanted, `as many friends as there are at ${t}`);
    friends += wanted;
  }
  assert.ok(friends > 2000, `${friends} friends were looked at`);
});

test('on a ride too no distance is no step, and the steps keep pace with the ground', () => {
  let stood = 0;
  let walked = 0;
  let ground = 0;
  let trod = 0;
  const where = /** @type {any} */ ({ doing: 'ride' });
  for (const ride of park.state.rides) {
    const rounds = plan.rounds(ride.id);
    if (!rounds.length) continue;
    for (const [round, one] of rounds.slice(0, 3).entries()) {
      for (let seat = 0; seat < one.seats.length; seat++) {
        if (one.seats[seat] < 0) continue;
        Object.assign(where, { ride: ride.id, round, seat });
        let was = null;
        for (let t = one.from; t < one.to + 16; t += 0.1) {
          const [x, y, height, , walking, , , , , far, moving] = rides.rider(where, t, true, null) ?? [];
          if (was?.walking && walking) {
            const step = Math.hypot(x - was.x, y - was.y, height - was.height);
            if (step < 1e-9) {
              assert.equal(was.moving, 0, `${ride.kind}, seat ${seat} treads on the spot at ${t}`);
              stood++;
            } else walked++;
            assert.ok(far >= was.far - 1e-4, `${ride.kind}: the feet never go back, at ${t}`);
            ground += step;
            trod += far - was.far;
          }
          was = { x, y, height, walking, far, moving };
        }
      }
    }
  }
  assert.ok(stood > 100 && walked > 1000, `${stood} moments of standing, ${walked} of walking`);
  assert.ok(Math.abs(trod / ground - 1) < 0.05, `the feet went ${trod.toFixed(1)} tiles over ${ground.toFixed(1)}`);
});

test('at the last tick of the day everything still stands', () => {
  const stalls = createStalls(/** @type {any} */ (painter));
  stalls.show(plan);
  const standing = (t) => {
    painter.clear();
    rides.put(t, true);
    rides.flush();
    stalls.put(t, 0, true, false);
    return new Set(painter.puts.map((put) => `${put.model} ${Math.round(put.x * 4)} ${Math.round(put.y * 4)}`)
      .filter((name) => !name.startsWith('friend-')));
  };
  const before = standing(1190);
  const last = standing(1200);
  for (const ride of park.state.rides) assert.ok([...last].some((name) => name.startsWith(`${ride.kind} `)), `${ride.kind} is gone`);
  assert.ok(last.size >= before.size * 0.8, `${last.size} of ${before.size} are left`);
});

test('who has bought something is seen with it, also after a single visit to a stall', () => {
  const bought = new Set(['cone', 'chips', 'cup']);
  let seen = 0;
  for (const t of MOMENTS) {
    const fed = [];
    for (let n = 0; n < plan.count; n++) {
      const legs = plan.visitor(n).legs.filter((leg) => leg.kind === 'stall' && leg.to <= t);
      const last = legs.at(-1);
      const kind = last && park.state.things.find((thing) => thing.id === last.at)?.kind;
      // Who has gone home since is not to be seen any more.
      if (legs.length === 1 && ['icecream', 'chips', 'drinks'].includes(kind) && t < last.to + 20 && plan.where(n, t, {})) fed.push(n);
    }
    if (!fed.length) continue;
    drawn(t, true);
    const held = painter.puts.filter((put) => put.model === 'carried' && bought.has(put.frame)).length;
    assert.ok(held >= fed.length, `${held} of ${fed.length} hold what they bought at ${t}`);
    seen += fed.length;
  }
  assert.ok(seen > 20, `${seen} moments of holding were looked at`);
});
