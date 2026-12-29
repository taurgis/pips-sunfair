/** What today's counters say in a game of days. The sums are pips-engine's test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { limitReached, minutesToday, today } from '../../src/shared/play-time.js';

const NOW = new Date(2027, 0, 5, 16, 0);
const frozen = (limitMin, playToday) => Object.freeze({
  parental: Object.freeze({ limitMin, breakEvery: 0 }),
  playToday: Object.freeze(playToday),
});

test('the counters of another day count for nothing', () => {
  const save = frozen(15, { day: '2027-01-04', seconds: 4000, bonus: 15, days: 9, sinceBreak: 9 });
  assert.deepEqual(today(save, NOW), { day: '2027-01-05', seconds: 0, bonus: 0, days: 0, sinceBreak: 0 });
  assert.equal(minutesToday(save, NOW), 0);
  assert.equal(limitReached(save, NOW), false);
});
