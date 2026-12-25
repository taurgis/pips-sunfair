/** What a child sees when help comes: the balloon flies there, the first get a heart, it bursts; and a hop when nothing helps. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHanging, hangs } from '../../src/app/hanging.js';

/** One hungry balloon, and what the day says about a stall that is put down at tick 520 (id 7). */
const HUNGRY = { need: 'hungry', x: 30, y: 40, count: 4, first: 500, lead: 470, visitors: [1, 2, 3, 4] };
const HELP = { thing: 7, x: 34, y: 41, from: 520, until: 540, who: [2, 3, 4, 1] };
const planOf = (balloons, things = [], extra = {}) => ({
  count: 6,
  input: { things },
  balloons: () => balloons,
  answer: () => null,
  visitor: (n) => ({ legs: n === 2 ? [{ kind: 'stall', at: 7, from: 528, to: 540 }] : [] }),
  where: (n, t, out) => Object.assign(out, { x: n, y: 40, height: 0, mood: n === 2 && t >= 540 && t < 548 ? 'glad' : 'hungry' }),
  ...extra,
});
const STALL = { id: 7, kind: 'icecream', tile: 41 * 64 + 34, opens: 520 };

function hanging({ calm = false, running = true } = {}) {
  const seen = { balloons: [], hearts: [], sounds: [], nudges: 0 };
  Object.assign(globalThis, {
    window: { innerWidth: 1000, innerHeight: 800 },
    document: { documentElement: { classList: { contains: () => calm } } },
  });
  const desk = {
    t: 510, plan: planOf([HUNGRY]), park: { state: { rides: [] } }, island: { free: false }, state: () => ({ save: {} }),
    painter: { toScreen: (x, y, up = 0) => [x * 10, y * 10 - up * 20] },
    sun: { running, dragging: false }, audio: { sfx: (name) => seen.sounds.push(name) },
    ui: {
      balloons: (list) => { seen.balloons = list; }, hearts: (list) => { seen.hearts = list; }, nudge: () => { seen.nudges += 1; },
    },
  };
  let hand = null;
  const made = createHanging(/** @type {any} */ (desk), { quiet: () => false, inHand: () => hand, pick: (list) => list });
  const run = (seconds) => { for (let s = 0; s < seconds - 1e-9; s += 0.05) made.draw(0.05); };
  run(0.1);
  return { made, desk, seen, run, take: (kind) => { hand = kind; }, helped: () => { desk.t = 521; desk.plan = planOf([{ ...HUNGRY, help: HELP }], [STALL]); } };
}
const looks = (seen) => seen.balloons.map((one) => one.look ?? 'white');

test('within a second the balloon has flown to the stall and is pink, also while the sun stands still', () => {
  const { seen, run, helped } = hanging({ running: false });
  assert.deepEqual(looks(seen), ['white']);
  const from = seen.balloons[0].at;
  helped();
  run(0.3);
  const [halfway] = seen.balloons[0].at;
  assert.ok(halfway > from[0] && halfway < HELP.x * 10, `on its way: ${halfway}`);
  run(0.7);
  assert.deepEqual(looks(seen), ['glad']);
  assert.equal(seen.balloons[0].at[0], HELP.x * 10);
  assert.equal(seen.nudges, 1, 'the button that lets the sun go shows itself, once');
  run(0.8);
  assert.deepEqual(seen.hearts.map((heart) => heart.x), [20, 30, 40], 'the first three who will come');
  run(3);
  assert.deepEqual([seen.hearts.length, looks(seen)], [0, ['glad']]);
});

test('when the first has it the balloon bursts, and a heart is over who has it', () => {
  const { desk, seen, run, helped } = hanging();
  helped();
  run(4);
  desk.t = 541;
  run(0.1);
  assert.deepEqual(seen.balloons, []);
  assert.equal(seen.hearts.length, 6, 'five of the balloon and one over the head');
  assert.ok(seen.sounds.includes('heart'));
  desk.t = 549;
  run(2.5);
  assert.equal(seen.hearts.length, 0);
});

test('two balloons at one stall become one, and burst once', () => {
  const { desk, seen, run } = hanging();
  const other = { ...HUNGRY, x: 45, first: 505 };
  desk.plan = planOf([HUNGRY, other]);
  run(0.1);
  assert.equal(seen.balloons.length, 2);
  desk.plan = planOf([{ ...HUNGRY, help: HELP }, { ...other, help: { ...HELP, until: 560 } }], [STALL]);
  desk.t = 521;
  run(1.2);
  assert.equal(seen.balloons.length, 1);
  desk.t = 541;
  run(0.2);
  assert.deepEqual([seen.balloons.length, seen.sounds.filter((name) => name === 'heart').length], [0, 1]);
});

test('turning the sun back over the moment bursts nothing', () => {
  const { desk, seen, run, helped } = hanging();
  helped();
  run(4);
  desk.t = 400;
  run(0.1);
  assert.deepEqual([seen.balloons.length, seen.hearts.length], [0, 0]);
});

test('a stall that helps nobody makes the balloon hop, white, without a heart', () => {
  const { desk, seen, run } = hanging();
  desk.plan = planOf([HUNGRY], [STALL]);
  desk.t = 521;
  run(0.1);
  assert.deepEqual(looks(seen), ['here']);
  run(1.5);
  assert.deepEqual([looks(seen), seen.hearts.length, seen.nudges], [['white'], 0, 0]);
});

test('with a stall in the hand only the balloons that it is for are there, and sway', () => {
  const { desk, seen, run, take } = hanging();
  desk.plan = planOf([HUNGRY, { ...HUNGRY, need: 'toilet', x: 60 }]);
  take('icecream');
  run(0.1);
  assert.deepEqual(seen.balloons.map((one) => [one.balloon.need, one.look]), [['hungry', 'wanted']]);
  take('carousel');
  run(0.1);
  assert.deepEqual(seen.balloons, []);
});

test('a balloon that was tapped hangs on before its moment, and what is put down there answers it', () => {
  const { made, desk, seen, run } = hanging({ running: false });
  made.ask(/** @type {any} */ (HUNGRY));
  desk.t = HUNGRY.lead;
  run(0.1);
  assert.deepEqual(looks(seen), ['white']);
  desk.plan = planOf([], [{ ...STALL, opens: HUNGRY.lead }], { answer: () => ({ ...HELP, from: HUNGRY.lead }) });
  run(1);
  assert.deepEqual(looks(seen), ['glad']);
  desk.t = 541;
  run(0.1);
  assert.equal(seen.balloons.length, 0);
});

test('calm: the balloon is there without flying, and the hearts stand still', () => {
  const { seen, run, helped } = hanging({ calm: true });
  helped();
  run(0.1);
  assert.equal(seen.balloons[0].at[0], HELP.x * 10);
  run(1.2);
  const before = seen.hearts.map(({ x, y }) => [x, y]);
  run(0.3);
  assert.deepEqual(seen.hearts.slice(0, before.length).map(({ x, y }) => [x, y]), before);
});

test('late in the day no balloon asks for what no stall can do any more; one that is helped stays until it is', () => {
  const open = { need: 'hungry', x: 1, y: 1, count: 4, first: 900, lead: 870, visitors: [1, 2, 3, 4] };
  const helped = { ...open, help: { thing: 7, x: 1, y: 1, from: 1090, until: 1120, who: [1] } };
  assert.deepEqual([899, 900, 1099, 1100].map((t) => hangs(open, t)), [false, true, true, false]);
  assert.deepEqual([1099, 1100, 1119, 1120].map((t) => hangs(helped, t)), [true, true, true, false]);
});
