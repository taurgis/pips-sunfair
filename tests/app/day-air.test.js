/** While the fireworks go, the screen makes room for them, and a finger brings back what stepped back. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDayAir } from '../../src/app/day-air.js';
import { FIRST, LAST_TICK } from '../../src/render/sky/fireworks.js';

test('the balloons and buttons step back from the first rocket to the last spark, until a finger comes', () => {
  let finger = () => {};
  const window = globalThis.window;
  globalThis.window = /** @type {any} */ ({ addEventListener: (_, listen) => { finger = listen; } });
  const classes = new Set();
  const desk = /** @type {any} */ ({
    t: 0, plan: null, park: { state: { kind: 'plain' } }, sun: { running: false }, audio: { day() {}, sfx() {} },
    ui: { root: { classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) } } },
  });
  const air = createDayAir(desk);
  globalThis.window = window;
  const at = (t) => {
    desk.t = t;
    air.sound();
    return classes.has('play--fireworks');
  };
  assert.equal(at(FIRST - 1), false);
  assert.equal(at(FIRST), true);
  assert.equal(at(LAST_TICK), true);
  assert.equal(at(LAST_TICK + 1), false);
  // A finger during the show: back at once, and they stay until the show is over.
  assert.equal(at(1150), true);
  finger();
  assert.equal(at(1151), false);
  assert.equal(at(FIRST - 1), false);
  assert.equal(at(1150), true);
  // A finger outside the show changes nothing about the next one.
  at(600);
  finger();
  assert.equal(at(1150), true);
});
