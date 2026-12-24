import test from 'node:test';
import assert from 'node:assert/strict';
import { createFollow, STEP } from '../../src/app/follow.js';
import { planDay } from '../../src/core/day/index.js';
import { createPark } from '../../src/core/park/index.js';
import { COLOURS, colourOf, roleOf } from '../../src/ui/play/pictures/follow.js';
import { chance, randomAsk, sketchPark } from '../core/park/parks.js';

const dayOf = (input) => planDay(input).result();

/** As much of the desk as walking along needs; what it writes down is in `said`. */
function fakeDesk() {
  const said = { card: /** @type {any} */ (null), view: /** @type {(number|null)[]} */ ([]), centred: /** @type {number[]} */ ([]) };
  const desk = /** @type {any} */ ({
    t: 0,
    plan: null,
    view: {
      follow: (n) => said.view.push(n),
      spotOf: (n, t) => {
        const found = desk.plan.where(n, t, /** @type {any} */ ({}));
        return found ? [found.x, found.y] : null;
      },
    },
    ui: { guest: (card) => { said.card = card; } },
    camera: { centre: (x, y) => { said.centred = [x, y]; } },
    buttons() {},
  });
  return { desk, said };
}

test('following survives a change of the plan: the same animal, one step at most', () => {
  const start = sketchPark().state;
  let changed = 0;
  for (let seed = 0; seed < 25; seed++) {
    const pick = chance(seed);
    const park = createPark(start);
    const plan = dayOf(park.dayInput());
    const t = 150 + pick(700) + pick(8) / 8;
    const here = Array.from({ length: plan.count }, (_, n) => n).filter((n) => plan.where(n, t, /** @type {any} */ ({})));
    assert.ok(here.length, `seed ${seed}: somebody is there`);
    const n = here[pick(here.length)];
    const { desk, said } = fakeDesk();
    Object.assign(desk, { t, plan });
    const follow = createFollow(desk);
    follow.follow(n);
    follow.step();
    const before = { ...plan.visitor(n), spot: desk.view.spotOf(n, t) };

    // Much of the park changes at this very moment, and the day is worked out anew.
    for (let i = 0; i < 10; i++) park.ask(/** @type {any} */ (randomAsk(park, pick)), t);
    const next = dayOf(park.dayInput());
    if (JSON.stringify(next.input) !== JSON.stringify(plan.input)) changed++;
    desk.plan = next;
    follow.step();
    assert.notEqual(follow.who, null, `seed ${seed}: still walking along`);
    const now = next.visitor(/** @type {number} */ (follow.who));
    assert.deepEqual([now.animal, now.look % 3], [before.animal, before.look % 3], `seed ${seed}`);
    const spot = desk.view.spotOf(follow.who, t);
    assert.ok(Math.hypot(spot[0] - before.spot[0], spot[1] - before.spot[1]) <= STEP, `seed ${seed}: one step at most`);
    assert.deepEqual(said.centred, spot);
    assert.equal(said.card.animal, before.animal);
    assert.equal(said.view.at(-1), follow.who);
  }
  assert.ok(changed > 20, `${changed} days changed`);
});

test('whoever no longer is there is let go of', () => {
  const park = createPark(sketchPark().state);
  const plan = dayOf(park.dayInput());
  const { desk, said } = fakeDesk();
  Object.assign(desk, { t: 400, plan });
  const follow = createFollow(desk);
  follow.follow(0);
  desk.plan = dayOf(createPark().dayInput());
  desk.plan = { ...desk.plan, count: 0, where: () => null };
  follow.step();
  assert.equal(follow.who, null);
  assert.equal(said.card, null);
});

test('every colour that a visitor wears has its word', () => {
  for (const animal of ['rabbit', 'duck', 'hedgehog', 'penguin', 'mouse', 'mole']) {
    for (let look = 0; look < 3; look++) {
      for (let paint = 0; paint < 16; paint++) {
        const colour = colourOf(roleOf(animal, look), paint);
        assert.ok(COLOURS[colour], `${animal} ${look} paint ${paint}: ${colour}`);
      }
    }
  }
});
