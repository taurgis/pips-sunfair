/** A park from the first look to the next morning, on the stubs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readPark } from '../../src/core/park/index.js';
import { DAY_TICKS } from '../../src/shared/clock.js';
import { openGame, settle } from './fake-game.js';

test('opening an island shows its park, works out the day and lets Pip say hello', async () => {
  const park = openGame();
  await park.open(1);

  assert.equal(park.game.isOpen, true);
  assert.equal(park.last('view', 'setPark')[0].state.island, 'home');
  assert.equal(park.questions.length, 1);
  assert.equal(park.game.peek().ready, true);
  park.run(0.1);
  assert.equal(park.last('ui', 'say')[0].key, 'coach.hello');
  assert.deepEqual(park.last('audio', 'scene'), ['park']);
  assert.deepEqual(park.last('fingers', 'setEnabled'), [true]);
  assert.equal(park.state.save.last, 1, 'the island is the last one played');
  assert.ok(park.state.save.islands[1].park);
});

test('a ride goes where the finger lets go, is kept, and the day is worked out again', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();

  assert.equal(park.game.peek().rides, 1);
  assert.equal(park.questions.length, 2);
  assert.equal(park.questions[1].input.rides.length, 1);
  assert.ok(park.sounds().includes('build'));
  assert.deepEqual(park.last('fingers', 'mode'), ['look']);
  assert.equal(readPark(park.state.save.islands[0].park).rides.length, 1);
});

test('on a taken place it stays red, nothing jumps away, and beside it where it shows green the ride goes', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  const [taken] = park.last('view', 'setPark')[0].state.rides;
  const [x, y] = [taken.x + 1.5, taken.y + 1.5];
  park.hooks.ui.onTab('rides');
  const items = park.last('ui', 'strip')[1];
  park.hooks.ui.onItem(items[0].kind);
  park.hooks.fingers.onHover(x, y);
  const ghost = park.last('view', 'ghost')[0];
  park.hooks.fingers.onPlace(x, y);
  await settle();

  assert.equal(ghost.fits, false);
  assert.ok(Math.abs(ghost.x + 2 - x) <= 1 && Math.abs(ghost.y + 2 - y) <= 1, `lit under the finger: ${ghost.x}, ${ghost.y}`);
  assert.equal(park.game.peek().rides, 1);
  assert.equal(park.last('view', 'ghost')[0].fits, false, 'it stays red where it is');

  park.hooks.fingers.onPlace(...park.green(items[0].kind, x, y));
  await settle();
  assert.equal(park.game.peek().rides, 2);
});

test('undo takes the ride away again', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  assert.ok(park.last('ui', 'buttons')[0].includes('undo'));
  park.hooks.ui.onStep('undo');
  await settle();

  assert.equal(park.game.peek().rides, 0);
  assert.ok(!park.last('ui', 'buttons')[0].includes('undo'));
  assert.ok(park.sounds().includes('undo'));
});

test('dragging the sun to the end brings the evening, and a letter the next morning', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  park.hooks.ui.onSun(300, 'start');
  park.hooks.ui.onSun(DAY_TICKS, 'move');
  park.hooks.ui.onSun(DAY_TICKS, 'end');
  // The view glides to the lit park first.
  park.run(2);

  const card = park.last('ui', 'evening')[0];
  assert.equal(card.visitors, 25, 'eight, and seventeen for the one ride');
  assert.deepEqual(card.letters, ['plain']);
  assert.ok(park.sounds().includes('evening'));

  park.hooks.ui.onLetter('plain');
  await settle();
  assert.equal(park.game.peek().t, 0);
  assert.equal(park.game.peek().rides, 1, 'what was put down stays');
  assert.equal(park.last('ui', 'evening')[0], null);
  assert.equal(readPark(park.state.save.islands[0].yesterday).day, 1);
  assert.equal(park.questions.at(-1).input.day, 2);
});

test('when the evening begins the strip closes and what was chosen is let go', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  park.hooks.ui.onTab('rides');
  park.hooks.ui.onItem(park.last('ui', 'strip')[1][0].kind);
  assert.equal(park.last('ui', 'strip')[0], 'rides');
  assert.equal(park.last('fingers', 'mode')[0], 'place');
  park.hooks.ui.onSun(DAY_TICKS, 'end');
  park.run(2);

  assert.ok(park.last('ui', 'evening')[0]);
  assert.equal(park.last('ui', 'strip')[0], null);
  assert.equal(park.last('fingers', 'mode')[0], 'look');
});

test('when play time is up, the park closes after the day, never in the middle of one', async () => {
  const park = openGame({ rest: 'limit' });
  await park.open();
  park.hooks.ui.onSun(DAY_TICKS, 'end');
  assert.equal(park.home, 0);
  park.hooks.ui.onLetter('plain');
  assert.equal(park.home, 1);
});

test('the sun runs by itself and stops in the evening', async () => {
  const park = openGame();
  await park.open();
  // On the first day the sun stands still until a ride is there.
  await park.putRide();
  park.hooks.ui.onRun(true);
  park.run(10);
  const early = park.game.peek().t;
  park.run(700);

  assert.ok(early > 0 && early < DAY_TICKS, `${early}`);
  assert.equal(park.game.peek().t, DAY_TICKS);
  assert.deepEqual(park.last('ui', 'running'), [false]);
  assert.ok(park.last('ui', 'evening')[0]);
});

test('a tap on a balloon turns the sun back to before it', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  park.hooks.ui.onSun(900, 'end');
  // With one ride, the first balloon of the first day waits a minute.
  park.run(61);
  const [first] = park.last('ui', 'balloons')[0];
  assert.ok(first, 'somebody is hungry without a stall');
  park.hooks.ui.onBalloon(first.balloon);

  assert.equal(park.game.peek().t, first.balloon.lead);
  assert.ok(park.sounds().includes('balloon'));
});

test('help takes three taps: the balloon, where to look, and then Pip does it', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  park.hooks.ui.onSun(900, 'end');
  const said = () => park.last('ui', 'say')[0].key;

  park.hooks.ui.onHelp();
  assert.equal(said(), 'coach.balloon');
  park.hooks.ui.onHelp();
  assert.equal(said(), 'play.say.point');
  assert.equal(park.last('ui', 'strip')[0], 'stalls');
  park.hooks.ui.onHelp();
  await settle();
  assert.equal(park.game.peek().things, 1);
});

test('somebody who is tapped is followed until the park is pushed', async () => {
  const park = openGame();
  await park.open();
  park.hooks.fingers.onTap(-1, 0);
  park.run(0.1);

  assert.deepEqual(park.last('view', 'follow'), [3]);
  assert.equal(park.last('ui', 'guest')[0].n, 3);
  park.hooks.fingers.onPan(10, 0);
  assert.deepEqual(park.last('view', 'follow'), [null]);
});

test('an answer for an older park is not shown', async () => {
  const park = openGame();
  park.dayMaker.later = true;
  await park.open();
  await park.putRide();
  const [old, current] = park.questions;
  old.answer();
  await settle();
  assert.equal(park.game.peek().ready, false);
  current.answer();
  await settle();
  assert.equal(park.game.peek().ready, true);
});

test('what Pip says is read aloud only when that is switched on', async () => {
  const quiet = openGame({ readAloud: false });
  await quiet.open();
  quiet.run(0.1);
  assert.deepEqual(quiet.spoken, []);
  const reading = openGame({ readAloud: true });
  await reading.open();
  reading.run(0.1);
  assert.equal(reading.spoken.length, 1);
});

test('a closed park takes no fingers and does nothing on a frame', async () => {
  const park = openGame();
  await park.open();
  park.game.close();
  const before = park.calls.ui.length;
  park.game.update(1);
  park.game.draw(1);

  assert.equal(park.game.isOpen, false);
  assert.equal(park.calls.ui.length, before);
  assert.deepEqual(park.last('fingers', 'setEnabled'), [false]);
});

test('a finger call that fails is reported and leaves the game going', async (context) => {
  const park = openGame();
  await park.open();
  const thrown = [];
  context.mock.method(globalThis, 'setTimeout', (run) => {
    try {
      run();
    } catch (error) {
      thrown.push(error.message);
    }
  });
  assert.doesNotThrow(() => park.hooks.fingers.onTap(Symbol('no number'), 0));
  assert.equal(thrown.length, 1);
});
