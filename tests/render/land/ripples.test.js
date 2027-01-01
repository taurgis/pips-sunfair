/** The rings of a tap on water: where there is water to tap, and what the land's program is told of the taps. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRipples, waterUnder } from '../../../src/render/land/ripples.js';
import { TILES, tileOf } from '../../../src/shared/iso.js';
import { LIFE, TAPS } from '../../../src/shared/ripples.js';

/** An island of meadow with sea west of x = 10, a lake tile at (20, 20) and a bridge at (30, 20). */
function island() {
  const ground = new Uint8Array(TILES).fill(1);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 10; x++) ground[tileOf(x, y)] = 0;
  const water = new Uint8Array(TILES);
  const paths = new Uint8Array(TILES);
  water[tileOf(20, 20)] = 1;
  water[tileOf(30, 20)] = 1;
  paths[tileOf(30, 20)] = 1;
  return (x, y) => waterUnder(ground, water, paths, x, y);
}

test('the sea, drawn water and what lies beyond the map are water; grass and a bridge are not', () => {
  const under = island();
  assert.equal(under(5, 30.5), true, 'the sea');
  assert.equal(under(-4, 30), true, 'beyond the map');
  assert.equal(under(20.5, 20.5), true, 'a lake');
  assert.equal(under(15.5, 30.5), false, 'grass');
  assert.equal(under(30.5, 20.5), false, 'a bridge');
  assert.equal(under(400, 400), false, 'far off the picture');
});

test('a finger just beside the water is on it', () => {
  const under = island();
  assert.equal(under(10.2, 30.5), true);
  assert.equal(under(19.8, 20.5), true);
  assert.equal(under(10.6, 30.5), false);
});

test('the rings of a tap grow older and are gone after their time', () => {
  const ripples = createRipples();
  ripples.add(3, 4, 10);
  const row = [...ripples.at(10.5, false).subarray(0, 4)];
  assert.deepEqual(row, [3, 4, 0.5, 1]);
  assert.equal(ripples.at(10 + LIFE, false)[3], 0);
});

test('at most so many taps show, the oldest makes way', () => {
  const ripples = createRipples();
  for (let i = 0; i <= TAPS; i++) ripples.add(i, 0, 1 + i * 0.01);
  const rows = ripples.at(1.1, false);
  assert.equal(rows.length, TAPS * 4);
  assert.equal(rows[0], 1);
  ripples.clear();
  assert.equal(ripples.at(1.1, false)[3], 0);
});

test('in calm motion the rings stand still and only fade', () => {
  const ripples = createRipples();
  ripples.add(3, 4, 0);
  const [, , age, strong] = ripples.at(0.2, true);
  const later = ripples.at(1, true);
  assert.equal(later[2], age);
  assert.ok(later[3] < strong);
});
