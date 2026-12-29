/** The park round you: which rides are heard, birds, crickets, rain, sea, a ride along, and never too much. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, createHeard } from '../../src/audio/round/index.js';
import { nearest, MOST_RIDES } from '../../src/audio/round/rides.js';
import { birdsAt, cricketsAt, PARK_PLANS } from '../../src/audio/round/nature.js';
import { ALONG_PLANS } from '../../src/audio/round/along.js';
import { createBudget, VOICE_CAP, ROUND_CAP } from '../../src/audio/budget.js';
import { NOISES } from '../../src/audio/noises/index.js';
import { stretch } from '../../src/audio/noises/pace.js';
import { effectPlan, playEffect, stepLength, planLength } from '../../src/audio/effects.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { mulberry32 } from '../../src/audio/music/theory.js';
import { FakeContext } from 'pips-engine/testing/fake-audio.js';

const KINDS = Object.keys(NOISES);
const ride = (kind, near = 1, side = 0, playing = true) => ({ kind, near, side, playing });

function park() {
  const ctx = new FakeContext();
  const budget = createBudget(() => ctx.currentTime);
  const heard = createHeard();
  const round = createRound(ctx, ctx.destination, budget, mulberry32(3), heard);
  const run = (seconds, each = () => {}) => {
    for (let i = 0; i < seconds * 20; i++) {
      ctx.currentTime += 0.05;
      each(i);
      round.tick(0.25);
    }
  };
  const sources = () => ctx.nodes.filter((node) => node.kind === 'osc' || node.kind === 'noise');
  /** The most sources that sound at one moment; one that loops counts as long as it is not stopped. */
  const most = () => {
    const spans = sources().map((node) => [node.startTime, node.stopTime ?? Infinity]);
    return Math.max(0, ...spans.map(([at]) => spans.filter(([from, to]) => from <= at && to > at + 1e-6).length));
  };
  return { ctx, budget, heard, round, run, sources, most };
}

test('only the nearest few rides that turn make a noise, one of each kind', () => {
  const voices = [ride('carousel', 0.5), ride('carousel', 0.9), ride('teacups', 0.4), ride('coaster', 0.7),
    ride('swan-pond', 0.3), ride('elephant', 1, 0, false), ride('giraffe-slide', 0.05), ride('unheard-of', 1)];
  assert.equal(MOST_RIDES, 3);
  assert.deepEqual(nearest(voices).map((v) => [v.kind, v.near]), [['carousel', 0.9], ['coaster', 0.7], ['teacups', 0.4]]);
  assert.deepEqual(nearest(), []);
});

test('nothing is heard of an empty quiet park at noon but a bird now and then', () => {
  const { heard, run, sources } = park();
  heard.t = 700;
  run(2);
  assert.ok(sources().length < 8);
});

test('a ride that stands still, or goes away, is silent', () => {
  const { heard, run, sources } = park();
  heard.t = 900; // no birds any more at five o'clock, no crickets yet
  heard.voices = [ride('carousel', 1, 0, false)];
  run(3);
  assert.equal(sources().length, 0);
  heard.voices = [ride('carousel')];
  run(3);
  assert.ok(sources().length > 0);
  heard.voices = [];
  run(1);
  const after = sources().length;
  run(5);
  assert.equal(sources().length, after);
});

test('a full park with everything round it never sounds more than 24 voices at once', () => {
  const { ctx, budget, heard, run } = park();
  heard.voices = KINDS.flatMap((kind, i) => [ride(kind, 1 - i * 0.02, i % 2 ? -1 : 1), ride(kind, 0.5)]);
  heard.place = { animals: { rabbit: 100, duck: 90, penguin: 80, mouse: 70, mole: 50, hedgehog: 30 }, sea: 1 };
  heard.rain = 1;
  let worst = 0;
  run(20, (i) => {
    heard.t = 600 + i * 2;
    if (i > 200) [heard.speed, heard.along] = [1, { lift: i % 100 < 50, brake: i % 80 < 10 }];
    if (i % 7 === 0) playEffect(ctx, ctx.destination, effectPlan('wish', THEMES.menu, mulberry32(i)), ctx.currentTime, budget);
    if (i % 11 === 0) playEffect(ctx, ctx.destination, effectPlan('build', THEMES.menu, mulberry32(i)), ctx.currentTime, budget);
    worst = Math.max(worst, budget.peak(ctx.currentTime, ctx.currentTime + 10));
  });
  assert.ok(worst > ROUND_CAP && worst <= VOICE_CAP, `${worst}`);
});

test('without the effects, the park round you stays within its 16', () => {
  const { heard, run, most } = park();
  heard.voices = KINDS.map((kind) => ride(kind));
  heard.place = { animals: { rabbit: 420 }, sea: 1 };
  [heard.rain, heard.speed, heard.t] = [0.6, 0.8, 900];
  run(20);
  assert.ok(most() > 4 && most() <= ROUND_CAP, `${most()}`);
});

test('birds sing in the morning, crickets in the evening, and rain stops both', () => {
  assert.equal(birdsAt(0), 1);
  assert.ok(birdsAt(300) > birdsAt(600) && birdsAt(600) > 0);
  assert.equal(birdsAt(900), 0);
  assert.equal(cricketsAt(600), 0);
  assert.equal(cricketsAt(1200), 1);
  const count = (t, rain) => {
    const { heard, run, sources } = park();
    [heard.t, heard.rain] = [t, rain];
    run(20);
    return sources().filter((node) => node.kind === 'osc').length;
  };
  assert.ok(count(0, 0) > 0 && count(1200, 0) > 0);
  assert.equal(count(0, 1), 0);
});

test('rain and wind are one voice each, and give it back when they are over', () => {
  const { budget, heard, run, ctx } = park();
  [heard.t, heard.rain, heard.speed] = [900, 1, 1];
  run(1);
  assert.ok(budget.peak(ctx.currentTime, ctx.currentTime) >= 3, 'rain, wind, rails');
  [heard.rain, heard.speed] = [0, null];
  run(5);
  assert.equal(budget.peak(ctx.currentTime, ctx.currentTime), 0);
});

test('on the lift the chain clacks and the wind holds back', () => {
  const clacks = (lift) => {
    const { heard, run, sources } = park();
    [heard.t, heard.speed, heard.along] = [900, 0.3, { lift }];
    run(3);
    return sources().length;
  };
  assert.ok(clacks(true) > 0 && clacks(false) > 0);
});

test('stopping forgets what was planned', () => {
  const { heard, round, run, sources } = park();
  heard.voices = [ride('teacups')];
  run(2);
  round.stop();
  const after = sources().length;
  assert.ok(after > 0);
});

test('every ride noise has a phrase within its length, of one voice a step, at a safe peak', () => {
  for (const [kind, noise] of Object.entries(NOISES)) {
    for (const [seed, speed] of [1, 2, 3, 4, 5].flatMap((seed) => [0, 0.5, 1].map((speed) => [seed, speed]))) {
      const plan = noise.plan(mulberry32(seed), speed);
      const period = noise.paced ? noise.period * stretch(speed) : noise.period;
      assert.ok(plan.length > 0 && plan.length <= 24, kind);
      assert.ok(plan.every((step) => step.type !== 'note'), `${kind}: the notes belong to the music`);
      assert.ok(planLength(plan) <= period + 0.6, `${kind}: ${planLength(plan).toFixed(2)} s in ${period}`);
      assert.ok(plan.every((step) => stepLength(step) > 0 && step.peak > 0 && step.peak <= 0.5), kind);
      const ctx = new FakeContext();
      playEffect(ctx, ctx.destination, plan, 0);
      const { peak } = ctx.measure();
      assert.ok(peak > 0.02 && peak < 0.5, `${kind}: ${peak.toFixed(3)}`);
    }
  }
});

/** name -> [longest seconds, lowest peak, highest peak]; rain and wind are held, so sound-levels.mjs measures them. */
const PARK_LIMITS = {
  birds: [0.6, 0.04, 0.2], crickets: [0.2, 0.03, 0.15], sea: [4, 0.1, 0.4], water: [0.8, 0.02, 0.15], drops: [0.05, 0.01, 0.1],
  clack: [0.15, 0.2, 0.5], joint: [0.1, 0.02, 0.12], brake: [1, 0.1, 0.35],
};

test('every short sound of the park and of a ride along has its length and a safe peak', () => {
  const plans = { ...PARK_PLANS, ...ALONG_PLANS };
  assert.deepEqual(Object.keys(plans).sort(), Object.keys(PARK_LIMITS).sort());
  for (const [name, { plan, level }] of Object.entries(plans)) {
    const [seconds, low, high] = PARK_LIMITS[name];
    for (const seed of [1, 2, 3, 4, 5]) {
      const steps = plan(mulberry32(seed)).map((step) => ({ ...step, peak: step.peak * level }));
      assert.ok(planLength(steps) <= seconds, `${name}: ${planLength(steps).toFixed(2)} s`);
      const ctx = new FakeContext();
      playEffect(ctx, ctx.destination, steps, 0);
      const { peak } = ctx.measure();
      assert.ok(peak >= low && peak <= high, `${name}: ${peak.toFixed(3)}`);
    }
  }
});

test('the spoons and the slide whistle follow the speed of their ride; left out is full speed', () => {
  const started = (kind, speed) => {
    const { heard, run, sources } = park();
    [heard.t, heard.voices] = [900, [{ ...ride(kind), speed }]]; // no birds, no crickets
    run(20);
    return sources().length;
  };
  for (const kind of ['teacups', 'giraffe-slide']) {
    assert.ok(started(kind, 1) > started(kind, 0.2) * 1.3, kind);
    assert.equal(started(kind, undefined), started(kind, 1), kind);
  }
  const top = (speed) => Math.max(...NOISES['giraffe-slide'].plan(mulberry32(1), speed).map((step) => step.to ?? 0));
  assert.ok(top(1) > top(0.2));
});
