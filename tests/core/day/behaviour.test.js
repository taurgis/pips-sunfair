import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay, unpack, pack } from '../../../src/core/day/index.js';
import { BROOM } from '../../../src/core/day/rules.js';
import { makePark } from '../../../tools/clip/parks.mjs';

/** A park without a bin, so that there is paper, and with a Sun Clock to look at. */
const park = (seed = 0) => {
  const input = makePark({ rides: 5, things: { icecream: 3, drinks: 1, toilet: 1 }, seed, day: 8 });
  input.rides[0] = { ...input.rides[0], kind: 'sun-clock' };
  return input;
};
const plan = planDay(park()).result();
const spot = () => /** @type {any} */ ({});

/** The ticks at which somebody does this, over all bodies of a kind. */
function doing(at, count, what) {
  const out = spot();
  let found = 0;
  for (let n = 0; n < count; n++) for (let t = 0; t <= 1200; t += 2) if (at(n, t, out) && out.doing === what) found++;
  return found;
}

test('every walk has its one why', () => {
  for (const body of [...Array.from({ length: plan.count }, (_, n) => plan.visitor(n)), ...plan.friends]) {
    for (const leg of body.legs) if (leg.kind === 'walk') assert.ok(leg.why, `a walk from ${leg.from} without a why`);
  }
});

test('a friend with a broom sweeps, and on the hour somebody stops to look', () => {
  assert.ok(doing(plan.friendAt, plan.friends.length, 'sweep') > 0, 'nobody swept');
  assert.ok(doing(plan.where, plan.count, 'look') > 0, 'nobody looked');
});

test('the little book of who came holds rides of the park, also after it went to the page', () => {
  const ids = new Set(park().rides.map((ride) => ride.id));
  const sent = unpack(structuredClone(pack(plan)));
  let filled = 0;
  for (let n = 0; n < plan.count; n++) {
    const { book } = sent.visitor(n);
    assert.ok(book.every((id) => ids.has(id)));
    if (book.length) filled++;
  }
  assert.ok(filled > plan.count * 0.8, `${filled} of ${plan.count}`);
});

test('a friend with a broom changes the happy visitors by chance only', () => {
  const share = () => [1, 2, 3].reduce((sum, seed) => {
    const score = planDay(park(seed)).result().score();
    return sum + score.happy / score.visitors;
  }, 0) / 3;
  const most = BROOM.most;
  const with_ = share();
  BROOM.most = 0;
  const without = share();
  BROOM.most = most;
  assert.ok(Math.abs(with_ - without) < 0.06, `${with_.toFixed(3)} with, ${without.toFixed(3)} without`);
});
