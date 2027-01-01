/** The first days (docs/onboarding.md): what belongs to which day, and program children on day one. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { needsOn } from '../../src/core/day/needs.js';
import { buttonsOn, itemsOn, NEEDS_FROM } from '../../src/shared/first-days.js';
import { DAY_TICKS } from '../../src/shared/clock.js';
import { sizeOf } from '../../src/app/building-find.js';
import { openGame, settle } from './fake-game.js';
import { newState, packPark } from '../../src/core/park/index.js';

/** A steady row of numbers, so that every run builds the same parks. */
const numbers = (seed) => {
  let value = seed;
  return (below) => {
    value = (value * 48_271) % 2_147_483_647;
    return value % below;
  };
};

/**
 * A child on day one, with what it saw: every line with the tick at which it came, and every animal that had a
 * balloon. `lose` forgets the calls now and then, so that fifty days stay small.
 */
async function child() {
  const park = openGame();
  const lines = [];
  const balloons = new Set();
  let most = 0;
  let shown = null;
  const look = () => {
    for (const [name, line] of park.calls.ui) {
      if (name === 'say' && line) lines.push({ key: line.key, t: park.game.peek().t });
      if (name === 'balloons') shown = line;
      if (name === 'balloons') {
        most = Math.max(most, line.length);
        for (const one of line) balloons.add(one.balloon.visitors[0]);
      }
    }
    park.calls.ui.length = 0;
  };
  await park.open(1);
  look();

  /** Frames of half a second, until `done` or the evening. */
  async function play(seconds, done = () => false) {
    for (let i = 0; i < seconds * 2 && !done() && park.game.peek().t < DAY_TICKS; i++) {
      park.game.update(0.5);
      look();
    }
    // In the evening the card comes a moment later, when the view is at the lit park.
    for (let i = 0; i < 4 && park.game.peek().t >= DAY_TICKS; i++) {
      park.game.update(0.5);
      look();
    }
    await settle();
  }

  async function ride(n, x, y) {
    park.hooks.ui.onTab('rides');
    const [, items] = park.calls.ui.findLast((call) => call[0] === 'strip').slice(1);
    park.hooks.ui.onItem(items[n % items.length].kind);
    park.hooks.fingers.onPlace(...park.green(items[n % items.length].kind, x, y));
    await settle();
    look();
  }

  async function threeRides(random) {
    for (let n = 0; n < 3; n++) {
      for (let attempt = 0; attempt < 40 && park.game.peek().rides === n; attempt++) {
        await ride(n, 18 + random(28), 36 + random(22));
      }
      await play(3 + random(20));
    }
  }

  return {
    park, lines, balloons, play, ride, threeRides, look,
    get most() { return most; },
    get hanging() { return shown ?? []; },
    said: (key) => lines.filter((line) => line.key === key).length,
    order: () => lines.map((line) => line.key).filter((key) => key.startsWith('coach.') && !key.startsWith('coach.refuse')),
  };
}

/** The ice cream stall where Pip's hand shows it: its ghost comes on the next frame. */
async function putStall(kid) {
  await kid.play(1);
  const lit = kid.park.calls.view.findLast((call) => call[0] === 'ghost' && call[1]?.kind === 'icecream')?.[1];
  assert.ok(lit, 'the place is lit');
  // On the middle of what is lit, where the hand points.
  const [w, h] = sizeOf('icecream', lit.face);
  kid.park.hooks.fingers.onPlace(lit.x + w / 2, lit.y + h / 2);
  await settle();
}

test('the needs of each day are those of the rules of the day', () => {
  for (let day = 1; day <= 9; day++) {
    const mine = Object.keys(NEEDS_FROM).filter((need) => NEEDS_FROM[need] <= day);
    assert.deepEqual(mine.sort(), [...needsOn(day, 'home')].sort(), `day ${day}`);
  }
});

test('the strip and the buttons hold what belongs to the day, and the free island everything', () => {
  const items = ['icecream', 'chips', 'drinks', 'bin', 'parasol', 'toilet', 'tree'].map((kind) => ({ kind }));
  const kinds = (day, island) => itemsOn(items, day, island).map((item) => item.kind);
  assert.deepEqual(kinds(1), ['icecream', 'tree']);
  assert.deepEqual(kinds(3), ['icecream', 'chips', 'drinks', 'tree']);
  assert.equal(kinds(6).length, items.length);
  assert.equal(kinds(1, 'free').length, items.length);

  const all = ['help', 'photo', 'round', 'tab-green', 'tab-path', 'tab-track', 'along', 'feast'];
  const now = (day, more = {}) => buttonsOn(all, { day, island: 'home', t: 0, stall: false, ...more });
  assert.deepEqual(now(1), ['help']);
  assert.ok(now(1, { turned: true }).includes('round'), 'two fingers turned it: the way back is there');
  assert.ok(!now(1, { turned: true }).includes('photo'));
  assert.deepEqual(now(1, { stall: true }), ['help', 'photo', 'round', 'tab-green']);
  assert.deepEqual(now(1, { t: 700 }), ['help', 'photo', 'round', 'tab-green']);
  assert.deepEqual(now(2), ['help', 'photo', 'round', 'tab-green', 'tab-path', 'tab-track', 'along']);
  assert.ok(now(7).includes('feast'));
  assert.ok(now(1, { island: 'free' }).includes('feast'));
});

test('a child that never touches the balloon sees one, hears nothing twice and reaches the evening', async () => {
  const kid = await child();
  await kid.threeRides(numbers(3));
  await kid.play(900);

  assert.equal(kid.park.game.peek().t, DAY_TICKS);
  assert.equal(kid.balloons.size, 1);
  assert.equal(kid.most, 1);
  for (const key of kid.order()) assert.equal(kid.said(key), 1, key);
  // It chose a ride before Pip said who they are: no start, and no welcome.
  assert.equal(kid.said('coach.hello') + kid.said('coach.welcome'), 0);
  assert.deepEqual(kid.order().slice(0, 3), ['coach.coming', 'coach.faster', 'coach.all']);
  assert.equal(kid.said('coach.balloon'), 1);
  assert.equal(kid.said('coach.hungry'), 0, 'not before the balloon is tapped');
  assert.equal(kid.said('coach.stall'), 0);
  assert.equal(kid.said('coach.evening'), 1);
});

test('a child that taps the balloon and puts the ice cream there: the same animal eats, then the balloon goes', async () => {
  const kid = await child();
  await kid.threeRides(numbers(11));
  await kid.play(900, () => kid.hanging.length === 1);
  const [{ balloon }] = kid.hanging;
  kid.park.hooks.ui.onBalloon(balloon);
  await kid.play(12);
  assert.equal(kid.park.game.peek().t, balloon.lead, 'the sun waits for the child');
  assert.equal(kid.said('coach.back'), 1);
  assert.equal(kid.said('coach.hungry'), 1);

  kid.park.hooks.ui.onTab('stalls');
  kid.park.hooks.ui.onItem('icecream');
  await putStall(kid);
  assert.equal(kid.park.game.peek().things, 1);

  await kid.play(900, () => kid.said('coach.stall') > 0 && kid.hanging.length === 0);
  assert.equal(kid.said('coach.stall'), 1);
  assert.equal(kid.hanging.length, 0);
  await kid.play(900);
  assert.equal(kid.park.game.peek().t, DAY_TICKS);
  assert.equal(kid.balloons.size, 1);
  for (const key of kid.order()) assert.equal(kid.said(key), 1, key);
  const order = kid.order();
  const at = ['coach.balloon', 'coach.back', 'coach.hungry', 'coach.stall'].map((key) => order.indexOf(key));
  assert.deepEqual(at, [...at].sort((a, b) => a - b), order.join(' '));
});

test('a child that drags the sun at once is back in the morning, then plays the day as any other', async () => {
  const kid = await child();
  kid.park.hooks.ui.onSun(DAY_TICKS, 'end');
  await kid.play(1);
  assert.equal(kid.park.game.peek().t, 0);
  assert.equal(kid.park.last('ui', 'evening')?.[0] ?? null, null);

  await kid.threeRides(numbers(5));
  await kid.play(900);
  assert.equal(kid.park.game.peek().t, DAY_TICKS);
  assert.equal(kid.balloons.size, 1);
});

test('on day one exactly one balloon comes, in fifty different first parks', { timeout: 600_000 }, async () => {
  const random = numbers(7);
  const wrong = [];
  for (let k = 0; k < 50; k++) {
    const kid = await child();
    await kid.threeRides(random);
    await kid.play(900);
    if (kid.balloons.size !== 1 || kid.most !== 1) wrong.push([k, kid.balloons.size, kid.most]);
  }
  assert.deepEqual(wrong, []);
});

/** A finger on the park, as a child's that put the rides down: what the view was doing ends, and it is the child's again. */
async function touches(kid) {
  const finger = { target: { id: 'scene' }, pointerId: 1, isPrimary: true };
  kid.park.browser.window.dispatch('pointerdown', finger);
  kid.park.browser.window.dispatch('pointerup', finger);
  await kid.play(5);
}

test('the view comes close to the animal as it gets hungry and as it eats, and keeps the zoom of the child', async () => {
  const kid = await child();
  await kid.threeRides(numbers(11));
  await touches(kid);
  const zoom = () => kid.park.calls.view.findLast((call) => call[0] === 'draw')?.[2].zoom;
  const look = () => {
    kid.park.game.draw(0);
    return zoom();
  };
  const home = look();
  await kid.play(900, () => kid.hanging.length === 1);
  await kid.play(3);
  assert.ok(look() > home, 'closer as it gets hungry');
  await kid.play(20);
  assert.ok(Math.abs(look() - home) < 0.01, 'and out again');

  kid.park.hooks.ui.onBalloon(kid.hanging[0].balloon);
  kid.park.browser.window.dispatch('pointerdown', { target: { id: 'scene' } });
  kid.park.hooks.fingers.onZoom(0.9, 0, 0);
  kid.park.browser.window.dispatch('pointerup', { target: { id: 'scene' } });
  await kid.play(3);
  const pinched = look();
  assert.ok(pinched < home);

  kid.park.hooks.ui.onTab('stalls');
  kid.park.hooks.ui.onItem('icecream');
  await putStall(kid);
  await kid.play(900, () => kid.said('coach.stall') > 0);
  assert.ok(look() > pinched, 'close again as it gets its ice cream');
  await kid.play(30);
  assert.ok(Math.abs(look() - pinched) < 0.01, 'back to what the child chose');
});

test('once all three rides stand, the view goes to the first who ride, and out again', async () => {
  const kid = await child();
  const zoom = () => {
    kid.park.game.draw(0);
    return kid.park.calls.view.findLast((call) => call[0] === 'draw')?.[2].zoom;
  };
  const home = zoom();
  const random = numbers(11);
  for (let n = 0; n < 3; n++) {
    for (let attempt = 0; attempt < 40 && kid.park.game.peek().rides === n; attempt++) await kid.ride(n, 18 + random(28), 36 + random(22));
  }
  await kid.play(60, () => zoom() > home + 0.2);
  assert.ok(zoom() > home + 0.2, 'close to a ride');
  await kid.play(15);
  assert.ok(Math.abs(zoom() - home) < 0.01, 'and out again');
  await kid.play(30);
  assert.ok(Math.abs(zoom() - home) < 0.01, 'only once');
});

test('after the ice cream the view goes to a ride in use, and a finger ends that at once', async () => {
  const kid = await child();
  await kid.threeRides(numbers(11));
  await kid.play(900, () => kid.hanging.length === 1);
  kid.park.hooks.ui.onBalloon(kid.hanging[0].balloon);
  await kid.play(3);
  kid.park.hooks.ui.onTab('stalls');
  kid.park.hooks.ui.onItem('icecream');
  await putStall(kid);
  const camera = () => {
    kid.park.game.draw(0);
    const { x, y, zoom } = kid.park.calls.view.findLast((call) => call[0] === 'draw')[2];
    return { x, y, zoom };
  };
  await kid.play(900, () => kid.said('coach.stall') > 0);
  // Out from the counter first, then in again at a ride.
  const home = 0.7;
  await kid.play(60, () => camera().zoom < home + 0.05);
  await kid.play(30, () => camera().zoom > home + 0.3);
  assert.ok(camera().zoom > home + 0.3 , 'close to a ride');

  const finger = { target: kid.park.browser.document.body, pointerId: 1, isPrimary: true };
  kid.park.browser.window.dispatch('pointerdown', finger);
  kid.park.browser.window.dispatch('pointerup', finger);
  const touched = camera();
  await kid.play(2);
  assert.deepEqual(camera(), touched, 'it ends at once: nothing moves under the finger');
  await kid.play(4);
  assert.ok(Math.abs(camera().zoom - home) < 0.05, 'out again when the child leaves it');
  await kid.play(30);
  assert.ok(Math.abs(camera().zoom - home) < 0.05, 'and it stays out');
});

test('in calm motion the view cuts to the animal, in one frame', async () => {
  const kid = await child();
  kid.park.state.change({ calm: true });
  await kid.threeRides(numbers(11));
  await touches(kid);
  kid.park.game.draw(0);
  const zoom = () => kid.park.calls.view.findLast((call) => call[0] === 'draw')[2].zoom;
  const home = zoom();
  await kid.play(900, () => kid.hanging.length === 1);
  kid.park.game.update(0.1);
  kid.park.game.draw(0);
  const close = zoom();
  assert.ok(close > home);
  kid.park.game.update(0.1);
  kid.park.game.draw(0);
  assert.equal(zoom(), close, 'no step on the way');
});

test('on the eighth day Pip asks for a round for the little train, says what helps and toots when it runs', async () => {
  const park = openGame();
  const said = [];
  const run = async (seconds) => {
    for (let i = 0; i < seconds * 2; i++) park.game.update(0.5);
    await settle();
    for (const [name, line] of park.calls.ui) if (name === 'say' && line) said.push(line.key);
    park.calls.ui.length = 0;
  };
  const start = newState('home');
  // The chest of rails came on day two, and no coaster was ever drawn.
  park.state.island(0, { park: packPark({ ...start, day: 8, known: [...start.known, 'coaster'] }) });
  await park.open(0);
  await run(10);

  assert.ok(said.includes('coach.train'), said.join());

  park.hooks.ui.onTab('track');
  park.hooks.ui.onItem('train');
  const draw = async (middle, rx, ry) => {
    // The painter of the fake game takes tiles for pixels.
    const points = Array.from({ length: 25 }, (_, i) => [middle[0] + Math.sin((i / 24) * 2 * Math.PI) * rx, middle[1] - Math.cos((i / 24) * 2 * Math.PI) * ry]);
    park.hooks.fingers.onLine(points, false);
    park.hooks.fingers.onLine(points, true);
    // What a line would give is worked out a little in each picture.
    for (let i = 0; i < 400; i++) park.browser.frame();
    await run(3);
  };
  await draw([2, 2], 6, 5);
  // Where another line would fit, Pip speaks of that one (app/rails.js); else of what is in the way.
  assert.ok(said.includes('coach.refuse.train-offer'), said.join());
  await draw([32, 45], 6, 5);
  await run(8);
  assert.equal(said.filter((key) => key === 'coach.toot').length, 1, said.join());
  assert.equal(park.state.save.islands[0].help.train, 9);
  // Rails lie there now, and the train is what is chosen: no asking for a track.
  await run(30);
  assert.ok(!said.includes('coach.track'), said.join());
});

test('a line too short for rails gets an example by the hand', async () => {
  const park = openGame();
  const start = newState('home');
  // Nothing is left to learn about rails, so that no lesson brings the hand.
  park.state.island(0, { park: packPark({ ...start, day: 9, known: [...start.known, 'coaster'] }), help: { track: 9, train: 9, pull: 9 } });
  await park.open(0);
  park.hooks.ui.onTab('track');
  const hand = () => park.drawn.find((node) => String(node.className).includes('coach-hand'));
  for (const kind of ['coaster', 'train']) {
    park.hooks.ui.onItem(kind);
    park.game.update(0.5);
    assert.ok(hand()?.hidden ?? true, `${kind}: no hand before`);
    park.calls.ui.length = 0;
    park.hooks.fingers.onLine([[28, 40], [28.3, 40]], false);
    park.hooks.fingers.onLine([[28, 40], [28.3, 40]], true);
    for (let i = 0; i < 100; i++) park.browser.frame();
    await settle();
    park.game.update(0.5);
    const said = park.calls.ui.filter(([name, line]) => name === 'say' && line).map(([, line]) => line.key);
    assert.ok(said.includes('play.refuse.too-short') || said.includes('coach.refuse.too-short'), said.join());
    // Pip first looks where such a line can be laid, a little on each picture.
    for (let i = 0; i < 400 && hand()?.hidden !== false; i++) park.game.update(0.05);
    assert.equal(hand()?.hidden, false, `${kind}: the hand shows a line`);
    // The finger on the park again: the hand makes way.
    park.browser.window.dispatchEvent?.({ type: 'pointerdown', target: { id: 'scene', closest: () => null } });
    park.game.update(20);
  }
});
