/** The held beat of this game's slow devices. The rest of the pace is pips-engine's test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPace } from '../../src/shared/pace.js';

/** The times of the frames of a screen, in ms. */
const screen = (hz, seconds) => Array.from({ length: Math.round(hz * seconds) }, (_, i) => 1000 + (i * 1000) / hz);

/** What was drawn: the `dt` of every picture. */
const drawn = (pace, times, motion) => times.map((now) => pace.frame(now, motion)).filter((dt) => dt !== null);

test('a held beat gives 30 moving pictures a second, and the last one is not lost', () => {
  const pace = createPace();
  pace.reset(1000);
  const moving = { lively: true, beat: 1000 / 30 };
  assert.ok(Math.abs(drawn(pace, screen(60, 4), moving).length - 120) <= 2);
  pace.reset(10_000);
  assert.ok(pace.frame(10_000, moving) !== null);
  assert.ok(pace.frame(10_017, moving) !== null, 'the first after a change');
  assert.equal(pace.frame(10_034, moving), null);
  assert.ok(pace.frame(10_050, { lively: false, calm: true }) !== null, 'what stopped between two beats is still drawn');
  assert.equal(pace.frame(10_067, { lively: false, calm: true }), null);
});
