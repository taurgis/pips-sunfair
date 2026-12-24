import test from 'node:test';
import assert from 'node:assert/strict';
import { N } from '../../../src/shared/iso.js';
import { FROM, catOf, firefliesOf, owlOf, peacockOf } from '../../../src/render/secrets/when.js';

const tile = (x, y) => y * N + x;
const thing = (id, kind, x, y, since = 1) => ({ id, kind, tile: tile(x, y), opens: 0, since });
const park = {
  things: [
    thing(1, 'tree', 20, 20), thing(2, 'rose', 30, 30), thing(3, 'tulip', 31, 30), thing(4, 'daisies', 30, 31),
    thing(5, 'toilet', 40, 40),
  ],
};
/** The first day, from `from` on, on which something is there. */
const firstDay = (of, from = 1) => {
  for (let day = from; day < 60; day++) if (of(day) !== null) return day;
  return null;
};
const all = [
  ['owl', (day) => owlOf(park, day)],
  ['fireflies', (day) => firefliesOf(park, day)],
  ['cat', (day) => catOf(park, day)],
  ['peacock', (day) => peacockOf(park, day, () => true)],
];

test('each secret follows from the park and the day: asked again it is the same', () => {
  for (const [, of] of all) for (let day = 1; day < 40; day++) assert.deepEqual(of(day), of(day));
});

test('each comes from its own day on, every third day while the park is young and then every day', () => {
  for (const [name, of] of all) {
    const day = firstDay(of);
    assert.ok(day >= FROM[name] && day < FROM[name] + 3, `${name} first on day ${day}`);
    assert.equal(of(day + 1), null, `${name} not the next day`);
    assert.equal(of(day + 2), null, `${name} not the day after`);
    assert.notEqual(of(day + 3), null, `${name} three days on`);
    for (let late = 20; late < 24; late++) assert.notEqual(of(late), null, `${name} on day ${late}`);
  }
});

test('the two that wait for one another come on different turns', () => {
  const days = all.map(([, of]) => firstDay(of));
  assert.notEqual(days[0], days[1]);
});

test('nothing comes where the park does not ask for it', () => {
  const bare = { things: [thing(1, 'bin', 20, 20)] };
  for (let day = 1; day < 40; day++) {
    assert.equal(owlOf(bare, day), null);
    assert.equal(firefliesOf(bare, day), null);
    assert.equal(catOf(bare, day), null);
    assert.equal(peacockOf(bare, day, () => true), null);
  }
  /* A lamp among the flowers is too bright for fireflies. */
  const lit = { things: [...park.things.slice(1, 4), thing(9, 'lamp', 31, 31)] };
  assert.equal(firstDay((day) => firefliesOf(lit, day)), null);
});
