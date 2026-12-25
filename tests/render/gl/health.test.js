/** A chip that cannot draw the park: what is tried again, what is left out, and when a grown-up hears of it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHealth, isFlat, NEEDED } from '../../../src/render/gl/health.js';

function setUp() {
  const gl = { isContextLost: () => false, getExtension: () => null };
  const canvas = new EventTarget();
  const told = [];
  canvas.addEventListener('paintfailed', (event) => told.push(event.detail));
  const clock = { at: 0 };
  return { gl, told, clock, health: createHealth(gl, canvas, () => clock.at) };
}

const refuse = () => {
  throw new Error('shader sprite: S0032:\nno default precision');
};

test('a program that fails once is made with the second try', () => {
  const { health, told } = setUp();
  let tries = 0;
  assert.equal(health.build('sprite', () => (++tries < 2 ? refuse() : 'made')), 'made');
  assert.equal(health.failed.size, 0);
  assert.deepEqual(told, []);
});

test('without a part there is still a park, without a needed program somebody is told once', () => {
  const { health, told } = setUp();
  assert.equal(health.build('lean', refuse), null);
  assert.equal(health.dead, false);
  assert.deepEqual(told, []);
  assert.equal(health.build('sprite', refuse), null);
  assert.equal(health.build('land', refuse), null);
  assert.equal(health.dead, true);
  assert.equal(told.length, 1);
  assert.match(told[0], /^shader sprite: S0032: no default precision · unknown chip$/);
  assert.ok(NEEDED.includes('show'));
});

test('a lost context is not a fault of the program', () => {
  const { health, gl, told } = setUp();
  gl.isContextLost = () => true;
  assert.equal(health.build('sprite', refuse), null);
  assert.equal(health.dead, false);
  assert.deepEqual(told, []);
});

test('the second loss within two minutes is drawn lighter, the third is told', () => {
  const { health, clock, told } = setUp();
  assert.equal(health.lost(), false);
  clock.at = 200_000;
  assert.equal(health.lost(), false);
  clock.at = 210_000;
  assert.equal(health.lost(), true);
  assert.deepEqual(told, []);
  clock.at = 220_000;
  health.lost();
  assert.equal(told.length, 1);
});

test('after a lost context every program is tried anew', () => {
  const { health } = setUp();
  health.build('show', refuse);
  health.lost();
  assert.equal(health.dead, false);
});

test('a drawing that throws again and again is told, one that throws now and then is not', () => {
  const { health, told } = setUp();
  const bad = () => health.watch(refuse);
  for (let i = 0; i < 29; i++) assert.throws(bad);
  health.watch(() => {});
  for (let i = 0; i < 29; i++) assert.throws(bad);
  assert.deepEqual(told, []);
  assert.throws(bad);
  assert.match(told[0], /^drawing: shader sprite/);
});

test('one colour from corner to corner is an empty screen', () => {
  const screen = (colourAt) => ({
    drawingBufferWidth: 100,
    drawingBufferHeight: 100,
    readPixels: (x, y, w, h, format, type, into) => into.set(colourAt(x, y)),
  });
  assert.equal(isFlat(screen(() => [128, 128, 128, 255])), true);
  assert.equal(isFlat(screen((x, y) => (x > 80 && y > 80 ? [0, 90, 0, 255] : [128, 128, 128, 255]))), false);
});
