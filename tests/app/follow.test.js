import test from 'node:test';
import assert from 'node:assert/strict';
import { aim, BYE, createFollow, STEP } from '../../src/app/follow.js';
import { planDay } from '../../src/core/day/index.js';
import { createPark } from '../../src/core/park/index.js';
import { COLOURS, colourOf, roleOf } from '../../src/ui/play/pictures/follow.js';
import { toPixel } from '../../src/shared/iso.js';
import { chance, randomAsk, sketchPark } from '../core/park/parks.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const dayOf = (input) => planDay(input).result();

/** As much of the desk as walking along needs; what it writes down is in `said`. */
function fakeDesk() {
  const browser = installBrowser();
  Object.assign(browser.window, { innerWidth: 375, innerHeight: 667 });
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
    camera: { value: { x: 32, y: 50, zoom: 0.7 }, centre: (x, y) => { said.centred = [x, y]; } },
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
    assert.deepEqual(said.centred, aim(desk.camera.value, /** @type {[number, number]} */ (spot)));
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

/** Frames of a tenth of a second. */
const run = (follow, seconds) => {
  for (let i = 0; i < seconds * 10; i++) follow.step(0.1);
};

test('the view comes close to who is followed, and goes back when they are let go of', () => {
  const { desk } = fakeDesk();
  desk.plan = dayOf(createPark(sketchPark().state).dayInput());
  desk.t = 400;
  const follow = createFollow(desk);
  const { value } = desk.camera;
  follow.follow(0);
  follow.step(0.1);
  assert.ok(value.zoom > 0.7 && value.zoom < 1.4, 'on its way, not there at once');
  run(follow, 3);
  assert.equal(value.zoom, 1.4);
  follow.follow(null);
  run(follow, 3);
  assert.equal(value.zoom, 0.7);

  // A pinch is the child's: the view stays as they make it, and closing still goes back to before.
  follow.follow(0);
  follow.step(0.1);
  value.zoom = 0.9;
  run(follow, 3);
  assert.equal(value.zoom, 0.9);
  follow.follow(null);
  run(follow, 3);
  assert.equal(value.zoom, 0.7);

  // For the evening, which takes the view over, it is back at once.
  follow.follow(0);
  run(follow, 3);
  follow.leave();
  assert.equal(value.zoom, 0.7);
  assert.equal(follow.who, null);
});

test('who is followed stands a little above the middle, and beside the card on a phone on its side', () => {
  const { desk } = fakeDesk();
  const camera = desk.camera.value;
  /** Where the spot comes on the screen when the view is aimed at it, from the middle. */
  const at = (spot) => {
    const [x, y] = aim(camera, spot);
    const [px, py] = toPixel(spot[0], spot[1], spot[2]);
    const [cx, cy] = toPixel(x, y);
    return [Math.round((px - cx) * camera.zoom), Math.round((py - cy) * camera.zoom)];
  };
  assert.deepEqual(at([30, 40]), [0, -67]);
  // High up on a wheel as well.
  assert.deepEqual(at([30, 40, 3]), [0, -67]);
  Object.assign(window, { innerWidth: 667, innerHeight: 375 });
  assert.deepEqual(at([30, 40]), [-156, 0]);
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

test('who has gone home is waved off, and the view goes back to where the child stood', () => {
  const park = createPark(sketchPark().state);
  const plan = dayOf(park.dayInput());
  const { desk, said } = fakeDesk();
  desk.camera.centre = (x, y) => Object.assign(desk.camera.value, { x, y });
  const leaves = (n) => plan.visitor(n).legs.at(-1).to;
  const n = Array.from({ length: plan.count }, (_, i) => i).find((i) => leaves(i) < 1200);
  Object.assign(desk, { t: leaves(n) - 20, plan });
  const follow = createFollow(desk);
  follow.follow(n);
  follow.step(0.1);
  assert.notDeepEqual([desk.camera.value.x, desk.camera.value.y], [32, 50], 'the view walked along');
  desk.t = leaves(n) + 1;
  follow.step(0.1);
  assert.equal(follow.who, n, 'the card says goodbye first');
  assert.equal(said.card.now.key, 'play.follow.left');
  for (let s = 0; s < BYE; s += 0.1) follow.step(0.1);
  assert.equal(follow.who, null);
  assert.equal(said.card, null);
  for (let s = 0; s < 4; s += 0.1) follow.step(0.1);
  assert.deepEqual([desk.camera.value.x, desk.camera.value.y], [32, 50]);
});
