/** The sun on its arc: under a finger in the same event, by the keys, by a screen reader, and its small marks. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cluster, createArc, hourOf, pointOn } from '../../../src/ui/play/arc.js';
import { classed, drawings, installPlayDom, recorder, under } from './dom.js';

function arc() {
  installPlayDom();
  const { asked, callbacks } = recorder();
  const made = createArc(callbacks);
  Object.assign(made.node, {
    clientWidth: 248, clientHeight: 60, getBoundingClientRect: () => ({ left: 60, top: 6, width: 248, height: 60 }),
  });
  made.layout();
  return { ...made, asked, orb: classed(made.node, 'play-sun'), range: classed(made.node, 'play-range') };
}

const at = (orb) => Number(/translate\(([-\d.]+)px/.exec(orb.style.transform)[1]);
const pointer = (clientX) => ({ clientX, pointerId: 1, button: 0 });

test('the ends of the arc are low, noon is high, and the hours run from 8 to 20', () => {
  assert.ok(pointOn(600, 300, 60)[1] < pointOn(0, 300, 60)[1]);
  assert.equal(pointOn(0, 300, 60)[1], pointOn(1200, 300, 60)[1]);
  assert.deepEqual([hourOf(0), hourOf(599), hourOf(1200)], [8, 13, 20]);
});

test('the sun is under the finger as soon as the event is handled', () => {
  const { node, orb, asked } = arc();
  node.dispatch('pointerdown', pointer(60 + 24));
  assert.equal(at(orb), 24);
  node.dispatch('pointermove', pointer(60 + 124));
  // No frame and no timer has passed: the sun moved in the handler itself.
  assert.equal(at(orb), 124);
  node.dispatch('pointerup', pointer(60 + 124));
  assert.deepEqual(asked, [['onSun', 0, 'start'], ['onSun', 600, 'move'], ['onSun', 600, 'end']]);
});

test('a finger past an end of the arc stops at the end of the day', () => {
  const { node, asked } = arc();
  node.dispatch('pointerdown', pointer(0));
  node.dispatch('pointermove', pointer(999));
  node.dispatch('pointercancel');
  node.dispatch('lostpointercapture');
  assert.deepEqual(asked, [['onSun', 0, 'start'], ['onSun', 1200, 'move'], ['onSun', 1200, 'end']]);
});

test('while a finger holds the sun, the day does not move it', () => {
  const { node, orb, update } = arc();
  node.dispatch('pointerdown', pointer(60 + 124));
  update(100, [], false);
  assert.equal(at(orb), 124);
  node.dispatch('pointerup');
  update(100, [], false);
  assert.ok(at(orb) < 124);
});

test('the arrow keys move the sun a quarter of an hour, Home and End to the ends', () => {
  const { range, asked, update } = arc();
  update(600, [], false);
  range.dispatch('keydown', { key: 'ArrowRight' });
  range.dispatch('keydown', { key: 'ArrowRight' });
  range.dispatch('keyup', { key: 'ArrowRight' });
  range.dispatch('keydown', { key: 'Home' });
  range.dispatch('keyup', { key: 'Home' });
  range.dispatch('keydown', { key: 'Tab' });
  assert.deepEqual(asked.map(([, t, phase]) => `${t} ${phase}`), ['600 start', '625 move', '650 move', '650 end', '650 start', '0 move', '0 end']);
  assert.equal(range.getAttribute('aria-valuetext'), '8 uur');
});

test('a screen reader changes the slider, and the sun follows', () => {
  const { range, orb, asked } = arc();
  range.value = '600';
  range.dispatch('input');
  range.dispatch('change');
  assert.equal(at(orb), 124);
  assert.deepEqual(asked.map(([, t, phase]) => `${t} ${phase}`), ['0 start', '600 move', '600 end']);
});

test('what happened close together shares one mark, with what happened most', () => {
  const marks = [{ tick: 10, need: 'thirsty' }, { tick: 20, need: 'hungry' }, { tick: 60, need: 'hungry' }, { tick: 1200, need: 'wet' }];
  assert.deepEqual(cluster(marks), [{ need: 'hungry', tick: 40 }, { need: 'wet', tick: 1200 }]);
  const { node, update } = arc();
  update(0, marks, false);
  assert.deepEqual(drawings(node).filter((name) => name.startsWith('need-')), ['need-hungry', 'need-wet']);
  assert.equal(under(node).filter((one) => one.className === 'play-mark').length, 2);
});

test('the evening shows on the arc', () => {
  const { node, update } = arc();
  update(1200, [], true);
  assert.ok(node.classList.contains('play-arc--night'));
});
