import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay } from '../../../src/core/day/index.js';
import { makePark } from '../../../tools/clip/parks.mjs';

const spot = () => /** @type {any} */ ({});

/** What Pip does, tick by tick, as the changes. */
function dayOf(input) {
  const plan = planDay(input).result();
  const out = spot();
  const seen = [];
  for (let t = 0; t <= 1200; t++) {
    const where = plan.pip?.(t, out);
    assert.ok(where, `Pip is there at ${t}`);
    if (where.doing !== seen[seen.length - 1]?.doing) seen.push({ doing: where.doing, t, x: where.x, y: where.y });
  }
  return { plan, seen };
}

test('Pip goes round past the bins, comes home to rest and waves', () => {
  const { seen } = dayOf(makePark({ rides: 4, things: { bin: 3 }, day: 1 }));
  const kinds = new Set(seen.map((s) => s.doing));
  assert.deepEqual([...kinds].sort(), ['bin', 'wait', 'walk', 'wave']);
  assert.ok(seen.filter((s) => s.doing === 'bin').length >= 3);
});

test('without a bin Pip stays by the gate and waves', () => {
  const { seen } = dayOf(makePark({ rides: 2, things: {}, day: 1 }));
  assert.ok(seen.every((s) => s.doing === 'wait' || s.doing === 'wave'));
  assert.ok(seen.some((s) => s.doing === 'wave'));
});
