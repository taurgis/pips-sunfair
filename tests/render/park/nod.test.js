import test from 'node:test';
import assert from 'node:assert/strict';
import { createNod } from '../../../src/render/park/nod.js';

test('a quay wiggles for a moment and then stands still; in calm motion it only lights up', () => {
  const nods = createNod();
  assert.equal(nods.of(3, 10, false), null);
  nods.nod([3]);
  const ways = Array.from({ length: 18 }, (_, i) => nods.of(3, 10 + i / 20, false));
  assert.ok(ways.some((aside) => aside > 0.05) && ways.some((aside) => aside < -0.05), `${ways}`);
  assert.equal(nods.of(3, 11, false), null, 'and it is over');
  nods.nod([3]);
  assert.equal(nods.of(3, 20.2, true), 0, 'lit, but still');
});

test('the place where a new quay can go is shown for a few seconds, lit and faint by turns', () => {
  const nods = createNod();
  const drawn = [];
  const painter = { id: () => 7, put: (...args) => drawn.push(args[5]) };
  nods.put(painter, 1, false);
  nods.there({ kind: 'lily-boats', x: 10, y: 12 });
  for (let s = 0; s <= 5; s += 0.1) nods.put(painter, 2 + s, false);
  assert.ok(drawn.length >= 39 && drawn.length <= 41, `${drawn.length}`);
  assert.equal(new Set(drawn).size, 2);
  nods.there({ kind: 'lily-boats', x: 10, y: 12 });
  drawn.length = 0;
  for (let s = 0; s < 3; s += 0.1) nods.put(painter, 20 + s, true);
  assert.equal(new Set(drawn).size, 1, 'calm: it does not blink');
  nods.there(null);
  drawn.length = 0;
  nods.put(painter, 40, false);
  assert.equal(drawn.length, 0);
});
