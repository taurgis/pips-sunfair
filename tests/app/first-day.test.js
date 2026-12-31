/**
 * The first day told again (docs/explaining.md section 4): the start and how it is skipped, the first turn back that
 * is seen, what a child that was quicker than Pip does not hear, an old save, and one balloon at every speed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_TICKS } from '../../src/shared/clock.js';
import { FIRST_ROLL, GOES_OUT } from '../../src/app/coach-story.js';
import { sizeOf } from '../../src/app/building-find.js';
import { partOnly } from '../helpers/part.mjs';
import { openGame, settle } from './fake-game.js';

/** Fifty parks at each speed, or a tenth of them when the quick check asks for a part. */
const PARKS = partOnly(import.meta.url) ? 5 : 50;

const numbers = (seed) => {
  let value = seed;
  return (below) => {
    value = (value * 48_271) % 2_147_483_647;
    return value % below;
  };
};
const peek = (park) => park.game.peek();
const said = (park) => park.calls.ui.filter(([name, line]) => name === 'say' && line).map(([, line]) => line.key);
const balloons = (park) => park.last('ui', 'balloons')?.[0] ?? [];
const tap = (park) => park.browser.window.dispatch('pointerdown', { target: { id: 'scene' } });

/** Frames of half a second until this holds, or so many seconds went by, or the evening. */
function until(park, holds, seconds = 900) {
  for (let i = 0; i < seconds * 2 && !holds(); i++) {
    park.game.update(0.5);
    if (peek(park).t >= DAY_TICKS) return;
  }
}

/** The ride at place `n` of the strip, somewhere near the gate. */
async function ride(park, n, random) {
  const before = peek(park).rides;
  for (let attempt = 0; attempt < 60 && peek(park).rides === before; attempt++) {
    park.hooks.ui.onTab('rides');
    const [, items] = park.calls.ui.findLast((call) => call[0] === 'strip').slice(1);
    const { kind } = items[n % items.length];
    park.hooks.ui.onItem(kind);
    park.hooks.fingers.onPlace(...park.green(kind, 18 + random(28), 36 + random(22)));
    await settle();
  }
  assert.equal(peek(park).rides, before + 1);
}

/** The ice cream stall where Pip's hand shows it. */
async function stall(park) {
  park.hooks.ui.onTab('stalls');
  park.hooks.ui.onItem('icecream');
  park.run(1);
  const lit = park.calls.view.findLast((call) => call[0] === 'ghost' && call[1]?.kind === 'icecream')?.[1];
  const [w, h] = sizeOf('icecream', lit.face);
  park.hooks.fingers.onPlace(lit.x + w / 2, lit.y + h / 2);
  await settle();
}

test('the start: who Pip is, who waits, then the first choice, while the sun stands', async () => {
  const park = openGame();
  await park.open();
  park.run(1);
  assert.deepEqual(said(park), ['coach.hello']);
  assert.deepEqual(park.last('view', 'pipGreet'), [true], 'Pip waves from the start');
  park.run(4);
  assert.deepEqual(said(park), ['coach.hello', 'coach.gate']);
  park.run(5);
  assert.deepEqual(said(park), ['coach.hello', 'coach.gate', 'coach.welcome']);
  assert.equal(peek(park).t, 0);
  assert.deepEqual(park.last('view', 'pipGreet'), [false]);
  park.run(60);
  assert.equal(said(park).filter((key) => key === 'coach.welcome').length, 1);
});

test('a tap skips all of the start, and it does not come again', async () => {
  const park = openGame();
  await park.open();
  park.run(1);
  tap(park);
  park.run(15);
  assert.ok(!said(park).includes('coach.gate'), said(park).join(' '));
  assert.equal(said(park).filter((key) => key === 'coach.welcome').length, 1, 'the first ride is still asked');
  park.game.close();
  park.calls.ui.length = 0;
  await park.open();
  park.run(15);
  assert.ok(!said(park).includes('coach.hello') && !said(park).includes('coach.gate'), said(park).join(' '));
});

test('after the first ride the view goes along with who comes, and within ten seconds the arrows are shown', async () => {
  const park = openGame();
  await park.open();
  park.run(1);
  tap(park);
  park.browser.window.dispatch('pointerup', { target: { id: 'scene' } });
  // The view is back where the child had it before anything is put down.
  park.run(5);
  await ride(park, 0, numbers(2));
  const view = () => {
    park.game.draw(0);
    return park.calls.view.findLast((call) => call[0] === 'draw')[2];
  };
  const { x, y } = view();
  let coming = 0;
  let faster = 0;
  let went = 0;
  for (let i = 1; i <= 300 && !faster; i++) {
    park.run(0.1);
    went = Math.max(went, Math.hypot(view().x - x, view().y - y));
    if (!coming && said(park).includes('coach.coming')) coming = i / 10;
    if (said(park).includes('coach.faster')) faster = i / 10;
  }
  assert.ok(coming && faster && faster - coming <= 10, `coming ${coming} s, the arrows ${faster} s`);
  assert.ok(went > 3, `the view went ${went.toFixed(1)} tiles`);
});

test('the arrows are not asked for a day that stands still', async () => {
  const park = openGame();
  await park.open();
  park.run(1);
  tap(park);
  await ride(park, 0, numbers(2));
  // Pip lets the day run first; the child stops it.
  park.run(1);
  park.hooks.ui.onRun(false);
  park.run(30);
  assert.ok(!said(park).includes('coach.faster'), said(park).join(' '));
  park.hooks.ui.onRun(true);
  park.run(10);
  assert.ok(said(park).includes('coach.faster'), said(park).join(' '));
});

test('a line goes from the balloon as soon as the child has done what it asks', async () => {
  const park = openGame();
  await park.open();
  park.run(1);
  tap(park);
  await ride(park, 0, numbers(2));
  const words = () => park.calls.ui.findLast(([name]) => name === 'say')[1]?.key ?? null;
  until(park, () => words() === 'coach.faster', 30);
  assert.equal(words(), 'coach.faster', said(park).join(' '));
  park.hooks.ui.onSpeed();
  park.run(0.2);
  assert.equal(words(), null, 'the arrows were tapped: nothing is asked any more');
});

test('the sun is learnt by a long drag, not by a nudge', async () => {
  const park = openGame();
  await park.open();
  park.run(1);
  tap(park);
  await ride(park, 0, numbers(4));
  const drag = (ticks) => {
    const to = peek(park).t + ticks;
    park.hooks.ui.onSun(to, 'start');
    park.hooks.ui.onSun(to, 'end');
  };
  const learnt = () => park.state.save.islands[0]?.help.sun;
  drag(60);
  assert.ok(!learnt());
  drag(120);
  assert.ok(learnt());
});

test('a child that puts down three rides at once hears nothing of the first, the next or the last', async () => {
  const park = openGame();
  await park.open();
  const random = numbers(3);
  for (let n = 0; n < 3; n++) await ride(park, n, random);
  park.calls.ui.length = 0;
  until(park, () => false);
  for (const key of ['coach.welcome', 'coach.another', 'coach.onemore', 'coach.gate']) {
    assert.ok(!said(park).includes(key), `${key}: ${said(park).join(' ')}`);
  }
});

test('a child that drags the sun first and makes it hurry hears nothing of either', async () => {
  const park = openGame();
  await park.open();
  park.run(1);
  park.hooks.ui.onSun(600, 'start');
  park.hooks.ui.onSun(600, 'end');
  park.hooks.ui.onSpeed();
  park.hooks.ui.onSpeed();
  park.hooks.ui.onSpeed();
  await settle();
  const random = numbers(11);
  for (let n = 0; n < 3; n++) await ride(park, n, random);
  until(park, () => balloons(park).length > 0);
  park.hooks.ui.onBalloon(balloons(park)[0].balloon);
  park.run(10);
  await stall(park);
  until(park, () => false);
  assert.ok(said(park).includes('coach.stall'), said(park).join(' '));
  for (const key of ['coach.sun', 'coach.faster']) assert.ok(!said(park).includes(key), `${key}: ${said(park).join(' ')}`);
});

test('a game that was saved in the middle of day one goes on without the start', async () => {
  const park = openGame();
  await park.open();
  await ride(park, 0, numbers(5));
  until(park, () => peek(park).t > 100);
  park.game.close();
  // As it was saved before there was a start: no mark of it.
  park.state.island(0, { help: {} });
  park.calls.ui.length = 0;
  const { t } = peek(park);
  await park.open();
  park.run(20);
  assert.ok(!said(park).includes('coach.hello') && !said(park).includes('coach.gate'), said(park).join(' '));
  assert.ok(peek(park).t > t, 'the day goes on');
});

test('the first time that the sun goes back the view goes out, stands still, and it takes its time', async () => {
  const park = openGame();
  await park.open();
  const random = numbers(11);
  for (let n = 0; n < 3; n++) await ride(park, n, random);
  until(park, () => balloons(park).length > 0);
  park.run(10);
  const [{ balloon }] = balloons(park);
  const from = peek(park).t;
  const look = () => {
    park.game.draw(0);
    const { x, y, zoom } = park.calls.view.findLast((call) => call[0] === 'draw')[2];
    return `${x.toFixed(2)} ${y.toFixed(2)} ${zoom.toFixed(3)}`;
  };
  park.hooks.ui.onBalloon(balloon);
  assert.ok(from - balloon.lead >= 40, `back ${from - balloon.lead} ticks`);
  park.run(GOES_OUT);
  assert.equal(peek(park).shown, from, 'the picture waits for the view');
  const still = look();
  let frames = 0;
  while (peek(park).shown > balloon.lead && frames < 60) {
    park.run(0.1);
    frames += 1;
    if (peek(park).shown > balloon.lead) assert.equal(look(), still, 'the view stands still while the sun rolls');
  }
  assert.ok(Math.abs(frames / 10 - FIRST_ROLL) <= 0.2, `${frames / 10} s`);
});

for (const times of [3, 6]) {
  test(`at ${times} times: one balloon until it is tapped, and the sun turns back at least 40 ticks, in many parks`, {
    timeout: 600_000,
  }, async () => {
    const random = numbers(7);
    const wrong = [];
    for (let k = 0; k < PARKS; k++) {
      const park = openGame();
      await park.open();
      await ride(park, 0, random);
      for (let i = 0; i < 3 && peek(park).pace !== times; i++) park.hooks.ui.onSpeed();
      let most = 0;
      const who = new Set();
      const look = () => {
        const list = balloons(park);
        most = Math.max(most, list.length);
        for (const one of list) who.add(one.balloon.visitors[0]);
        return list;
      };
      for (let n = 1; n < 3; n++) {
        until(park, () => look().length > 0, 1 + random(8));
        await ride(park, n, random);
      }
      until(park, () => look().length > 0);
      const [first] = balloons(park);
      until(park, () => (look(), false), 5);
      const from = peek(park).t;
      if (first) park.hooks.ui.onBalloon(first.balloon);
      const back = from - peek(park).t;
      until(park, () => (look(), false), 30);
      if (!first || most !== 1 || who.size !== 1 || back < 40) wrong.push([k, most, who.size, back]);
      park.game.close();
    }
    assert.deepEqual(wrong, []);
  });
}
