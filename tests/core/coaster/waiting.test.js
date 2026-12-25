/** @file A child waits for its coaster: a line with signs costs a bounded amount of work, and keeps its pieces all the same. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { trackSteps } from '../../../src/core/coaster/index.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { nineLines } from '../../../tools/coaster/signs.mjs';
import { placesOn } from './shapes.mjs';

/**
 * A step of the planner is about 20 microseconds on the machine that builds the game, so this many are about half a
 * second there and 3 s on an iPad six times slower. The search for the pieces stops at its budget (marks.js) and a plain
 * way comes after it: the worst line, three signs on the narrowest place of the island, is this far over.
 */
const MOST_STEPS = 27_000;
/** Processor time for one line, far above what it takes, for a machine that is slow or busy. */
const MOST_MS = 4000;

const park = makePark(1, 0, 0);
const site = siteOf(park);
const places = placesOn(openTiles(park));

/** One line, worked out to its end. */
function worked(line) {
  const began = process.cpuUsage();
  const planner = trackSteps(line, site);
  let steps = 0;
  let got;
  for (got = planner.next(); !got.done; got = planner.next()) steps++;
  const { user, system } = process.cpuUsage(began);
  return { answer: got.value, steps, ms: (user + system) / 1000 };
}

test('the busiest lines, on the narrow end of the island, are answered in time', () => {
  const busiest = nineLines(...places[4]);
  for (const name of /** @type {const} */ (['loop', 'everything', 'twoLoops'])) {
    const { answer, steps, ms } = worked(busiest[name]);
    assert.ok(answer.ok, `${name}: a coaster comes all the same`);
    assert.ok(steps <= MOST_STEPS, `${name}: ${steps} steps`);
    assert.ok(ms <= MOST_MS, `${name}: ${ms.toFixed(0)} ms of the processor`);
  }
});

test('of nine lines on five places of the free island at least 40 of 45 keep a piece', () => {
  const lost = [];
  for (const [at, place] of places.entries()) {
    for (const [name, line] of Object.entries(nineLines(...place))) {
      const { answer, steps } = worked(line);
      assert.ok(steps <= MOST_STEPS, `${at}:${name}: ${steps} steps`);
      if (!(answer.ok && answer.track.pieces?.length)) lost.push(`${at}:${name}`);
    }
  }
  assert.ok(lost.length <= 5, `no piece for ${lost.join(' ')}`);
});

test('a line gives the same coaster each time, also when its time ran out', () => {
  const line = nineLines(...places[4]).everything;
  const [a, b] = [worked(line), worked(line)];
  assert.equal(a.steps, b.steps);
  assert.deepEqual(a.answer.ok && [a.answer.points, a.answer.pieces], b.answer.ok && [b.answer.points, b.answer.pieces]);
});
