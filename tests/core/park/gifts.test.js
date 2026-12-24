import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createPark, packPark, readPark } from '../../../src/core/park/index.js';
import { giveGift } from '../../../src/core/park/gifts.js';
import { RIDES } from '../../../src/shared/catalog/index.js';
import { partOnly } from '../../helpers/part.mjs';
import { chance, newState, randomAsk, richState } from './parks.js';

/** `npm run quick` takes fewer parks: half of them new, half rich, as in all of them. */
const PARKS = partOnly(import.meta.url) ? 8 : 50;
const DAYS = 20;
const ASKS = 10;
const GIFT = 'teacups';

const live = (state) => state.rides.filter((ride) => ride.until === undefined);
/** What the cart and the park hold together of rides that came off the cart: only a morning may add to it. */
const tokens = (state) => state.cart + live(state).filter((ride) => !RIDES[ride.kind].once && !RIDES[ride.kind].giant).length;

/** Puts the gift down on the first free lot of the meadow. */
function putGift(park, t = 0) {
  for (let y = 26; y < 60; y += 1) {
    for (let x = 20; x < 52; x += 1) {
      const answer = park.ask({ do: 'ride', kind: GIFT, x, y }, t);
      if (answer.ok) return answer.made[0];
    }
  }
  return null;
}

// The clock is not in the catalog before its pictures are (package SC). Until then the teacups stand in as a gift
// for the rules of putting down, as the carousel does in park.test.js.
before(() => { RIDES.teacups.once = true; });
after(() => { delete RIDES.teacups.once; });

/** What a morning of day `day` adds to what is known, with every gift in the catalog. */
function given(day, open, known = []) {
  const state = { day, known: [...known] };
  giveGift(/** @type {any} */ (state), /** @type {any} */ (open), () => true);
  return state.known.slice(known.length);
}

test('the clock comes on the morning of day three, or on the next morning of an older park, and only once', () => {
  assert.deepEqual(given(2, ['meadow']), []);
  assert.deepEqual(given(3, ['meadow']), ['sun-clock']);
  assert.deepEqual(given(30, ['meadow']), ['sun-clock']);
  assert.deepEqual(given(31, ['meadow'], ['sun-clock']), []);
});

test('the flower comes from day four, once its garden was open in the morning, and never on the morning of the clock', () => {
  assert.deepEqual(given(3, ['meadow', 'garden']), ['sun-clock']);
  assert.deepEqual(given(4, ['meadow'], ['sun-clock']), [], 'the garden is under clouds');
  assert.deepEqual(given(4, ['meadow', 'garden'], ['sun-clock']), ['moonflower']);
  assert.deepEqual(given(9, ['meadow', 'garden']), ['sun-clock'], 'one a morning');
  assert.deepEqual(given(10, ['meadow', 'garden'], ['sun-clock', 'moonflower']), []);
});

test('a gift costs nothing, also from an empty cart, gives nothing back, and stands there once', () => {
  const park = createPark({ ...richState(), cart: 0 });
  const id = putGift(park);
  assert.notEqual(id, null);
  assert.equal(park.state.cart, 0);
  assert.deepEqual(park.can({ do: 'ride', kind: GIFT, x: 40, y: 50 }), { ok: false, why: 'no-room' });
  assert.ok(park.ask({ do: 'remove', id }, 0).ok);
  assert.equal(park.state.cart, 0);
  assert.notEqual(putGift(park), null, 'and it can come back');
  assert.ok(park.undo());
  assert.equal(park.state.cart, 0);
  assert.equal(live(park.state).filter((ride) => ride.kind === GIFT).length, 0);
});

test('a ride brings two friends, a gift too', () => {
  const park = createPark(newState());
  const before = park.friends().all;
  assert.notEqual(putGift(park), null);
  assert.equal(park.friends().all, before + 2);
});

test(`${PARKS * DAYS} days with asks, undos and saving: never two of a gift, the cart never wrong`, () => {
  let put = 0;
  let taken = 0;
  let moved = 0;
  for (let n = 0; n < PARKS; n++) {
    const pick = chance(5000 + n);
    // Some parks are new ones, some rich ones of long ago.
    let park = createPark(n % 2 ? richState() : newState());
    for (let day = 0; day < DAYS; day++) {
      const where = () => `park ${n}, day ${park.state.day}`;
      let held = tokens(park.state);
      const stack = [];
      let t = 0;
      for (let step = 0; step < ASKS; step++) {
        if (!pick(8)) {
          if (!park.undo()) continue;
          assert.equal(packPark(park.state), stack.pop(), `${where()}: undo`);
          continue;
        }
        t = Math.min(1200, t + pick(60));
        const there = live(park.state).find((ride) => ride.kind === GIFT);
        const aim = () => ({ x: 20 + pick(30), y: 26 + pick(34) });
        let what = /** @type {any} */ (randomAsk(park, pick));
        if (!pick(3)) {
          if (!there) what = { do: 'ride', kind: GIFT, ...aim() };
          else what = pick(2) ? { do: 'move', id: there.id, ...aim() } : { do: 'remove', id: there.id };
        }
        const before = packPark(park.state);
        const answer = park.ask(what, t);
        // A move to where it stands already, or a path that is there, is no step to undo.
        if (answer.ok && (packPark(park.state) !== before || (what.do !== 'move' && what.do !== 'path'))) stack.push(before);
        if (answer.ok && what.kind === GIFT) put++;
        if (answer.ok && there && what.id === there.id) {
          if (what.do === 'remove') taken++;
          else moved++;
        }
        for (const kind of Object.keys(RIDES).filter((k) => RIDES[k].once)) {
          assert.ok(live(park.state).filter((ride) => ride.kind === kind).length <= 1, `${where()}: two of ${kind}`);
        }
        assert.ok(park.state.cart >= 0, `${where()}: less than nothing on the cart`);
        assert.equal(tokens(park.state), held, `${where()}: the cart after ${what.do} ${what.kind ?? ''}`);
      }
      park.evening({ visitors: 100, rode: 100, happy: 100, hearts: 40 + pick(100), wishes: [] });
      const saved = packPark(park.state);
      park = createPark(readPark(saved));
      assert.equal(packPark(park.state), saved, `${where()}: saving`);
      held = tokens(park.state);
      const { cart } = park.state;
      park.morning('plain');
      const room = 40 - live(park.state).length;
      assert.ok(park.state.cart >= cart && park.state.cart <= Math.max(cart, Math.min(cart + 2, room)), `${where()}: the morning's cart`);
    }
  }
  assert.ok(put > 4 * PARKS && taken > 2 * PARKS && moved > 0.6 * PARKS, `${put} put down, ${taken} taken away, ${moved} moved`);
});
