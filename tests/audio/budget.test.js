/** The voice budget: 24 for everything that is not music, 16 of them for the park round you. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBudget, VOICE_CAP, ROUND_CAP } from '../../src/audio/budget.js';

test('the park round you stops at 16, so that an effect always finds a voice', () => {
  const budget = createBudget(() => 0);
  let round = 0;
  while (budget.acquire(0, 1)) round++;
  assert.equal(round, ROUND_CAP);
  let effects = 0;
  while (budget.acquire(0, 1, true)) effects++;
  assert.equal(round + effects, VOICE_CAP);
});

test('voices that do not sound together do not count together', () => {
  const budget = createBudget(() => 0, 2, 2);
  assert.ok(budget.acquire(0, 1) && budget.acquire(1, 2) && budget.acquire(2, 3) && budget.acquire(0.5, 2.5));
  assert.ok(!budget.acquire(0.6, 0.8));
  assert.ok(budget.acquire(3, 4));
});

test('what has ended is forgotten, and a voice that goes on counts until it is let go', () => {
  let clock = 0;
  const budget = createBudget(() => clock, 2, 2);
  assert.ok(budget.hold('rain') && budget.hold('rain'), 'held once');
  assert.ok(budget.acquire(0, 1));
  assert.ok(!budget.hold('wind') && !budget.acquire(0, 1));
  clock = 2;
  assert.ok(budget.acquire(2, 3));
  budget.release('rain');
  assert.ok(budget.hold('wind'));
  budget.clear();
  assert.equal(budget.peak(2, 9), 0);
});
