/**
 * A faster day and a sun that is seen to go back (docs/explaining.md section 3): when the day goes by itself again,
 * that the rules are back at once while only the picture rolls, and that the evening is the same at every speed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readPark } from '../../src/core/park/index.js';
import { createNoises } from '../../src/app/noises.js';
import { DAY_TICKS, TICKS_PER_SECOND, UNHURRIED } from '../../src/shared/clock.js';
import { openGame, settle } from './fake-game.js';

const peek = (park) => park.game.peek();
/** Tap the button until the day goes this many times as fast. */
function go(park, times) {
  for (let i = 0; i < 4 && peek(park).pace !== times; i++) park.hooks.ui.onSpeed();
  assert.equal(peek(park).pace, times);
}
/** Frames until this holds; fails after so many seconds. */
function until(park, holds, seconds = 900) {
  for (let i = 0; i < seconds * 10; i++) {
    if (holds()) return;
    park.run(0.1);
  }
  assert.fail('it did not come to that');
}
const balloons = (park) => park.last('ui', 'balloons')?.[0] ?? [];
/** The park as it is kept now. */
const kept = (park) => readPark(park.state.save.islands[0].park);
const said = (park) => park.calls.ui.filter((call) => call[0] === 'say' && call[1]).length;

/** A first day with one ride and the sun running. */
async function day(how) {
  const park = openGame(how);
  await park.open();
  await park.putRide();
  until(park, () => peek(park).t > 0, 5);
  return park;
}

/** The first balloon hangs. */
async function hungry(times = 1) {
  const park = await day();
  if (times > 1) go(park, times);
  until(park, () => balloons(park).length > 0);
  return park;
}

test('the button: a standing sun sets off at three times, a running one takes the next, and pause keeps the speed', async () => {
  const park = await day();
  park.hooks.ui.onRun(false);
  park.hooks.ui.onSpeed();
  assert.equal(peek(park).pace, 3);
  assert.deepEqual(park.last('ui', 'running'), [true]);
  park.hooks.ui.onSpeed();
  assert.equal(peek(park).pace, 6);
  park.hooks.ui.onRun(false);
  park.hooks.ui.onRun(true);
  assert.equal(peek(park).pace, 6);
  const before = peek(park).t;
  park.run(2);
  assert.ok(Math.abs(peek(park).t - before - 2 * 1.7 * 6) < 1.5, `${peek(park).t - before} ticks in two seconds`);
  park.hooks.ui.onSpeed();
  assert.equal(peek(park).pace, 1);
  assert.deepEqual(park.last('ui', 'speed'), [1]);
});

test('the first balloon counts ticks, not seconds, and the day goes by itself when it comes', async () => {
  const at = [];
  for (const times of [1, 3, 6]) {
    const park = await day();
    const first = peek(park).t;
    if (times > 1) go(park, times);
    until(park, () => balloons(park).length > 0);
    at.push(peek(park).t - first);
    assert.equal(peek(park).pace, 1);
  }
  for (const ticks of at) assert.ok(ticks >= 95 && ticks <= 130, `after ${at.join(', ')} ticks`);
});

test('a tap on a balloon: the day is back at once, the picture rolls back to it, and the day goes by itself', async () => {
  const park = await hungry();
  go(park, 6);
  park.run(1);
  const [{ balloon, at }] = balloons(park);
  const from = peek(park).t;
  const words = said(park);

  park.hooks.ui.onBalloon(balloon);
  assert.equal(peek(park).t, balloon.lead, 'the rules are back from the first frame');
  assert.equal(peek(park).pace, 1);
  assert.equal(peek(park).shown, from, 'nothing jumps on the screen');
  // The balloon of the first day: the view goes out first, and the picture waits for it.
  park.run(1);
  assert.equal(peek(park).shown, from);

  let last = peek(park).shown;
  for (let i = 0; i < 8; i++) {
    park.run(0.1);
    assert.ok(peek(park).shown <= last && peek(park).shown >= balloon.lead);
    assert.equal(peek(park).t, balloon.lead);
    last = peek(park).shown;
  }
  assert.ok(last < from && last > balloon.lead, 'half way');
  assert.equal(park.last('ui', 'sun')[0], last, 'the bar shows the same moment as the park');
  assert.deepEqual(balloons(park)[0].at, at, 'the balloon waits where it was');
  assert.equal(said(park), words, 'Pip waits with his next line');

  until(park, () => peek(park).shown === balloon.lead, 3);
  park.run(1);
  assert.ok(said(park) > words, 'and then he says it');
});

test('a stall put down while the picture rolls opens at the tick of the wish', async () => {
  const park = await hungry();
  park.run(10);
  const [{ balloon }] = balloons(park);
  park.hooks.ui.onBalloon(balloon);
  park.run(0.2);
  assert.notEqual(peek(park).shown, balloon.lead);
  const [{ can }] = park.last('view', 'setPark');
  const { lot } = can({ do: 'thing', kind: 'icecream', x: balloon.x, y: balloon.y });
  park.hooks.ui.onTab('stalls');
  park.hooks.ui.onItem('icecream');
  park.hooks.fingers.onPlace(lot.x + lot.w / 2, lot.y + lot.h / 2);
  await settle();

  assert.notEqual(peek(park).shown, balloon.lead, 'the picture is still on its way');
  assert.equal(kept(park).things.find((thing) => thing.kind === 'icecream')?.opens, balloon.lead);
});

test('a finger on the park or on the sun ends the rolling at once', async () => {
  for (const finger of ['park', 'sun']) {
    const park = await hungry();
    park.run(10);
    park.hooks.ui.onBalloon(balloons(park)[0].balloon);
    park.run(0.2);
    if (finger === 'park') park.canvas.dispatch('pointerdown', {});
    else park.hooks.ui.onSun(300, 'start');
    assert.equal(peek(park).shown, peek(park).t);
  }
});

test('in calm motion nothing rolls: the picture fades, and the bar says that the sun went back', async () => {
  const park = await hungry();
  park.run(10);
  park.browser.document.documentElement.classList.add('calm');
  const [{ balloon }] = balloons(park);
  park.hooks.ui.onBalloon(balloon);
  assert.equal(peek(park).shown, balloon.lead);
  assert.ok(park.last('ui', 'turnedBack'));
});

test('the day goes by itself after Pip turned the sun, at 19:00, on a new day and on another island', async () => {
  const park = await day();
  // At 19:00.
  park.hooks.ui.onSun(UNHURRIED - 20, 'start');
  park.hooks.ui.onSun(UNHURRIED - 20, 'end');
  go(park, 3);
  until(park, () => peek(park).t >= UNHURRIED, 20);
  assert.equal(peek(park).pace, 1);
  // And the child may go faster again after it.
  go(park, 6);
  until(park, () => peek(park).t >= DAY_TICKS, 30);
  until(park, () => Boolean(park.last('ui', 'evening')?.[0]), 5);
  // A new day.
  park.hooks.ui.onLetter('plain');
  await settle();
  assert.equal(peek(park).pace, 1);
  // Another island.
  go(park, 3);
  park.game.open(1);
  await settle();
  assert.equal(peek(park).pace, 1);
});

test('Pip turning the sun to his balloon ends the faster day', async () => {
  const park = await hungry();
  park.run(20);
  go(park, 6);
  // The third tap on Pip puts the stall down, after the sun went back.
  for (let i = 0; i < 2; i++) park.hooks.ui.onHelp();
  assert.equal(peek(park).pace, 1);
});

test('putting something down and dragging the sun keep the speed', async () => {
  const park = await day();
  go(park, 3);
  await park.putRide(40, 44);
  park.run(2);
  assert.equal(peek(park).rides, 2);
  assert.equal(peek(park).pace, 3);
  park.hooks.ui.onSun(100, 'start');
  park.hooks.ui.onSun(600, 'move');
  park.hooks.ui.onSun(600, 'end');
  assert.equal(peek(park).pace, 3);
});

test('in a faster day the bells and the words of those who get on come once a second at most', () => {
  const heard = [];
  // Six rides close together that set off one after the other, two ticks apart.
  const rides = [1, 2, 3, 4, 5, 6].map((id) => ({ id, kind: 'carousel', x: 0, y: 0 }));
  const rounds = (id) => [0, 1, 2, 3, 4].map((i) => ({ from: 20 + 12 * i + 2 * id, to: 40 + 12 * i + 2 * id, seats: [0] }));
  const desk = {
    plan: { input: { rides }, rounds }, t: 0, sun: { running: true, pace: 1 },
    camera: { value: { x: 2, y: 2 } }, audio: { sfx: (name) => heard.push({ name, t: desk.t }) },
  };
  const noises = createNoises(desk);
  const run = () => {
    for (desk.t = 0, noises.step(); desk.t < 100; noises.step()) desk.t += 0.5;
    const at = heard.filter((sound) => sound.name === 'bell').map((sound) => sound.t);
    heard.length = 0;
    return at.slice(1).map((t, i) => t - at[i]);
  };
  assert.ok(Math.min(...run()) < 3, 'by itself every bell is heard');
  desk.sun.pace = 6;
  // Also after the sun was turned back, to before the bell that was heard last.
  for (const apart of [run(), run()]) {
    assert.ok(apart.length > 2, `${apart.length}`);
    assert.ok(Math.min(...apart) >= 6 * TICKS_PER_SECOND, `${apart}`);
  }
});

test('a day at six times ends in the very same evening as by itself', async () => {
  const evenings = [];
  for (const times of [1, 6]) {
    const park = await day();
    for (let i = 0; i < 9000 && peek(park).t < DAY_TICKS; i++) {
      if (times > 1 && peek(park).pace !== times && peek(park).t < UNHURRIED) go(park, times);
      park.run(0.1);
    }
    until(park, () => Boolean(park.last('ui', 'evening')?.[0]), 10);
    evenings.push({ card: park.last('ui', 'evening')[0], park: park.state.save.islands[0].park });
  }
  assert.deepEqual(evenings[1], evenings[0]);
});
