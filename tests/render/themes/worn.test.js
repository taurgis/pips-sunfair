/** Who wears what: hats in a theme with hats; in one with lanterns nothing on any head, and a lantern where it belongs. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ELEPHANT, ROOF } from '../../../src/render/themes/hats.js';
import { TOWER } from '../../../src/render/rides/elephant.js';
import { NAMES } from '../../../src/render/themes/tiles.js';
import { createWorn } from '../../../src/render/themes/worn.js';

function worn() {
  const ids = [''];
  const put = [];
  const live = [];
  const painter = /** @type {any} */ ({
    id: (model) => ids.push(model) - 1,
    facts: () => ({ head: { 'sit.0': [0, 0, 0.9, 0] } }),
    headOf: () => [0, 0, 0.5, 0],
    put: (id, x, height) => put.push([ids[id], height]),
    live: (x, y, how, paint, parts, count) => live.push(...parts.slice(0, count)),
  });
  const who = { model: 'pip', frame: 'sit.0' };
  const kinds = /** @type {any} */ ({ modelOf: () => who.model, frameOf: () => who.frame, kindOf: () => null });
  return { who, put, live, on: createWorn(painter, { kinds, dry: () => true }) };
}

const theme = (name) => NAMES.indexOf(name) + 1;

test('Pip wears a hat on his head, or has a lantern on the pole of his flag', () => {
  for (const [name, head, pole] of [['christmas', 1, 0], ['halloween', 1, 0], ['lunar', 0, 1]]) {
    const { who, put, on } = worn();
    on.onFoot(theme(name), 1, 0, 0, 0, 0, 0);
    assert.equal(put.length, head, `${name}: on Pip`);
    who.frame = 'flag.sit.0';
    on.onFoot(theme(name), 1, 0, 0, 0, 0, 0);
    assert.equal(put.length, head + pole, `${name}: on his flag`);
    if (pole) assert.ok(put[0][1] > 2, 'high up');
  }
});

test('with lanterns no rider wears a hat, and the great one stands on the roof of the tower of the elephant', () => {
  const parts = [{ ...ELEPHANT, x: 0, y: 0, height: 0, turn: 0 }, { model: 'rabbit', frame: '1.sit.0', x: 0, y: 0, height: 0, turn: 0, paint: 2 }];
  const { live, on } = worn();
  on.live(theme('lunar'), 0, 0, 0, 0, parts, parts.length);
  const hung = live.slice(parts.length);
  assert.deepEqual(hung.map((part) => part.model), ['lunar-giant']);
  assert.deepEqual([hung[0].x, hung[0].y, hung[0].height], ROOF);
  const top = [TOWER.x, (TOWER.top + TOWER.back) / 2, TOWER.floor + 1.49];
  assert.ok(top.every((v, i) => Math.abs(v - ROOF[i]) < 0.01), `on the roof: ${top}`);
  live.length = 0;
  on.live(theme('halloween'), 0, 0, 0, 0, parts, parts.length);
  assert.deepEqual(live.slice(parts.length).map((part) => part.model), ['halloween-giant', 'halloween-hat']);
});
