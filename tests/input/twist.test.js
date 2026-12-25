/** Two fingers that turn round each other turn the view; a pinch or a trembling hand does not (docs/view.md). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera } from '../../src/app/camera.js';
import { createLookRound } from '../../src/app/look-round.js';
import { createFingers } from '../../src/input/index.js';
import { createView } from '../../src/render/gl/view.js';
import { fromPixel } from '../../src/shared/iso.js';
import { fakeGlass } from './fake-glass.js';

globalThis.document ??= /** @type {any} */ ({ querySelector: () => null });

/** Two fingers round the point (200, 200), and what was said of turning. */
function setup() {
  const glass = fakeGlass();
  const turns = [];
  const zooms = [];
  const callbacks = new Proxy(/** @type {any} */ ({
    onTwist: (...args) => turns.push(args),
    onZoom: (factor) => zooms.push(factor),
  }), { get: (mine, name) => mine[name] ?? (() => {}) });
  const fingers = createFingers(/** @type {any} */ (glass.canvas), callbacks, { clock: glass.clock, over: () => true, page: /** @type {any} */ (glass.page) });
  fingers.mode('look');
  const at = (angle, far) => [200 + far * Math.cos(angle), 200 + far * Math.sin(angle)];
  const one = glass.finger(1);
  const two = glass.finger(2);
  one.down(...at(Math.PI, 100));
  two.down(...at(0, 100));
  /** Both fingers so far round, so far from the middle. */
  const to = (angle, far = 100) => {
    one.move(...at(Math.PI + angle, far));
    two.move(...at(angle, far));
  };
  return { to, one, two, turns, zooms };
}

/** The angle on the ground of the line between the fingers, when it stands so on the screen. */
const ground = (angle) => {
  const [x, y] = fromPixel(Math.cos(angle), Math.sin(angle));
  return Math.atan2(y, x);
};

test('a trembling hand and a pinch do not turn the view', () => {
  const trembling = setup();
  for (const angle of [0.05, -0.06, 0.12, -0.02, 0.1]) trembling.to(angle);
  assert.deepEqual(trembling.turns, []);
  const pinch = setup();
  for (let step = 1; step <= 8; step++) pinch.to(step * 0.05, 100 + step * 12);
  assert.deepEqual(pinch.turns, [], 'a twist of 0.4 rad while pinching is not meant');
  assert.ok(pinch.zooms.length > 0);
});

test('a twist turns by what the fingers turn from then on, on the ground, and ends when a finger leaves', () => {
  const { to, one, turns } = setup();
  for (let step = 1; step <= 10; step++) to(step * 0.1);
  const steps = turns.map(([angle]) => angle);
  assert.ok(steps.length >= 6, `${steps.length}`);
  assert.ok(steps.every((angle) => angle > 0 && angle < 0.5), `${steps}`);
  /* What it was turned by is the turn on the ground since the twist was meant, so nothing jumps when it begins. */
  const meant = 10 - steps.length / 2;
  const total = steps.reduce((sum, angle) => sum + angle, 0);
  assert.ok(Math.abs(total - (ground(1) - ground(meant / 10))) < 0.2, `${total}`);
  assert.deepEqual(turns.at(-1).slice(1, 3), [200, 200], 'about the point between them');
  assert.ok(Math.abs(turns.at(-1)[3] - 1) < 1e-9, 'and how far they have turned on the screen since they landed');
  const before = turns.length;
  one.up();
  assert.deepEqual(turns.slice(before), [[null, 0, 0]]);
});

/**
 * Two fingers on a real view: they land at `from` on the screen, turn `twist` degrees round their middle, while the
 * distance grows by `pinch` and the middle moves by `push`, and let go. Gives the side that the park settles on.
 */
function sideAfter(from, twist, { pinch = 1, push = [0, 0] } = {}) {
  const view = createView();
  const painter = { look: (quarters) => view.turn(quarters), seen: view.seen, back: view.back };
  const camera = createCamera(null, painter);
  camera.home(1024, 768);
  const round = createLookRound(painter, camera, { calm: () => false, fade: () => {} });
  const glass = fakeGlass();
  const callbacks = new Proxy(/** @type {any} */ ({ onTwist: (angle, sx, sy, seen) => round.twist(angle, sx, sy, seen) }), {
    get: (mine, name) => mine[name] ?? (() => {}),
  });
  createFingers(/** @type {any} */ (glass.canvas), callbacks, { clock: glass.clock, over: () => true, page: /** @type {any} */ (glass.page) });
  const at = (k, side) => {
    const angle = ((from + twist * k) * Math.PI) / 180 + (side < 0 ? Math.PI : 0);
    const far = 100 * (1 + (pinch - 1) * k);
    return [400 + push[0] * k + far * Math.cos(angle), 300 + push[1] * k + far * Math.sin(angle)];
  };
  const one = glass.finger(1).down(...at(0, -1));
  const two = glass.finger(2).down(...at(0, 1));
  for (let step = 1; step <= 20; step++) {
    one.move(...at(step / 20, -1));
    two.move(...at(step / 20, 1));
  }
  one.up();
  two.up();
  for (let s = 0; s < 2; s += 1 / 60) round.step(1 / 60);
  return view.turned.quarters;
}

test('a twist counts as it looks on the screen, however the fingers stand: from 25 degrees, one side', () => {
  for (let from = 0; from < 180; from += 15) {
    assert.equal(sideAfter(from, 32), 1, `from ${from} degrees`);
    assert.equal(sideAfter(from, -32), 3, `back, from ${from} degrees`);
  }
});

test('a pinch or a push with a natural twist of 10 to 18 degrees does not turn the park', () => {
  for (let from = 0; from < 180; from += 15) {
    for (const twist of [-18, -10, 10, 18]) {
      for (const hand of [{ pinch: 1.8 }, { pinch: 0.55 }, { push: [120, 80] }, {}]) {
        assert.equal(sideAfter(from, twist, hand), 0, `${twist} degrees from ${from}, ${JSON.stringify(hand)}`);
      }
    }
  }
});
