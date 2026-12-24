/** Who wears what: hats in a theme with hats; in one with lanterns nothing on any head, and a lantern where it belongs. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ELEPHANT, ROOF } from '../../../src/render/themes/hats.js';
import { landRow } from '../../../src/shared/themes/index.js';
import { createFlag, TOP } from '../../../src/render/pip/flag.js';
import { PIVOT } from '../../../src/render/pip/frames.js';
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
    who.frame = 'flag.far';
    on.onFoot(theme(name), 1, 0, 0, 0, 0, 0);
    assert.equal(put.length, head + pole, `${name}: on his flag seen from far`);
    if (pole) assert.ok(put[0][1] > 2, 'high up');
  }
});

test('on the flag that he carries, drawn live, only a lantern hangs', () => {
  const flag = createFlag().set(0, PIVOT.walk, TOP);
  for (const [name, hung] of [['christmas', []], ['halloween', []], ['lunar', ['lunar-pip']]]) {
    const { live, on } = worn();
    on.live(theme(name), 5, 5, 0, 0, flag, flag.length);
    assert.deepEqual(live.slice(flag.length).map((part) => part.model), hung, name);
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

test('no green cap at Chinese New Year: red instead, on foot and on a ride, and the friends wear the colours of the feast', () => {
  const { live, on } = worn();
  const [red, blue, green] = [0, 1, 2];
  assert.equal(on.coat(theme('lunar'), 'rabbit', '0.walk.0.3', green), red);
  assert.equal(on.coat(theme('lunar'), 'rabbit', '1.walk.0.3', green), green, 'a green scarf stays');
  assert.equal(on.coat(theme('lunar'), 'rabbit', '0.walk.0.3', blue), blue);
  assert.equal(on.coat(theme('lunar'), 'friend-rabbit', 'stand.1', red), landRow(theme('lunar')));
  for (const name of ['christmas', 'halloween']) assert.equal(on.coat(theme(name), 'rabbit', '0.walk.0.3', green), green, name);
  const rider = { model: 'mouse', frame: '0.sit', x: 0, y: 0, height: 0, turn: 0, paint: green };
  on.live(theme('lunar'), 0, 0, 0, 0, [rider], 1);
  assert.equal(live[0].paint, red);
  assert.equal(rider.paint, green, 'their own part is not touched');
});
