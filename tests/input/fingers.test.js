/** Fingers on the park: tap, push, pinch, long press and stroke are told apart, and a finger at a wrong moment does nothing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFingers } from '../../src/input/index.js';
import { fakeGlass } from './fake-glass.js';

globalThis.document ??= /** @type {any} */ ({ querySelector: () => null });

/** Fingers that write down what they were told. */
function setup({ mode = 'look', over = () => true, calm = () => false, grabs = false } = {}) {
  const glass = fakeGlass();
  const said = [];
  const names = ['onTap', 'onHover', 'onPlace', 'onPan', 'onZoom', 'onGlide', 'onLine', 'onCancel', 'onHold', 'onKey'];
  const callbacks = Object.fromEntries(names.map((name) => [name, (...args) => said.push([name, ...args])]));
  const fingers = createFingers(/** @type {any} */ (glass.canvas), /** @type {any} */ ({ ...callbacks, onGrab: () => grabs }), {
    clock: glass.clock, over, calm, page: /** @type {any} */ (glass.page),
  });
  fingers.mode(/** @type {any} */ (mode));
  const of = (name) => said.filter((call) => call[0] === name).map((call) => call.slice(1));
  return { glass, fingers, said, of, names: () => said.map((call) => call[0]) };
}

test('a tap, also a trembling or a slow one, is a tap', () => {
  const { glass, of, names } = setup();
  glass.finger(1).down(100, 100).up();
  glass.finger(1).down(100, 100).move(104, 103).move(97, 99).move(103, 96).up(105, 104);
  glass.finger(1).down(200, 300).up(200, 300, 450);
  assert.deepEqual(of('onTap'), [[100, 100], [100, 100], [200, 300]]);
  assert.deepEqual(names(), ['onTap', 'onTap', 'onTap']);
});

test('a finger that stays is a long press, once, and no tap when it leaves', () => {
  const { glass, of } = setup();
  const finger = glass.finger(1).down(100, 100);
  glass.wait(500);
  assert.deepEqual(of('onHold'), []);
  glass.wait(100);
  glass.wait(1000);
  finger.move(103, 102).up();
  assert.deepEqual(of('onHold'), [[100, 100]]);
  assert.deepEqual(of('onTap'), []);
});

test('on a busy page the time that a finger stayed decides, not which comes first, the timer or the release', () => {
  const late = setup();
  const stayed = late.glass.finger(1).down(100, 100);
  late.glass.busy(800);
  stayed.up(100, 100, 0);
  assert.deepEqual(late.of('onHold'), [[100, 100]], 'held, though the timer never ran');
  assert.deepEqual(late.of('onTap'), []);

  const early = setup();
  const short = early.glass.finger(1).down(100, 100);
  // The timer rings, but the release, made long before, was waiting and is heard before the next frame.
  early.glass.ring(700);
  early.glass.send('pointerup', { pointerId: 1, pointerType: 'touch', clientX: 100, clientY: 100, timeStamp: 100, isPrimary: true });
  early.glass.wait(16);
  assert.deepEqual(early.of('onHold'), []);
  assert.deepEqual(early.of('onTap'), [[100, 100]]);
  short.cancel();
});

test('a push moves the park by what the finger moved, from where it landed', () => {
  const { glass, of } = setup({ calm: () => true });
  glass.finger(1).down(100, 100).move(105, 100).move(130, 110).move(160, 115).up();
  glass.wait(1000);
  const [dx, dy] = of('onPan').reduce(([x, y], [a, b]) => [x + a, y + b], [0, 0]);
  assert.deepEqual([dx, dy], [60, 15]);
  assert.deepEqual(of('onTap'), []);
  assert.deepEqual(of('onHold'), []);
});

test('a flick glides on and stops within half a second; a finger that rested first does not', () => {
  const flick = setup();
  flick.glass.finger(1).down(100, 100).move(130, 100).move(160, 100).move(190, 100).up();
  const pushed = flick.of('onPan').length;
  for (let i = 0; i < 40; i++) flick.glass.wait(16);
  const glided = flick.of('onPan').slice(pushed);
  assert.ok(glided.length > 3 && glided.length < 32, `${glided.length}`);
  const far = glided.reduce((sum, [dx]) => sum + dx, 0);
  assert.ok(far > 20 && far < 220, `${far}`);

  const rest = setup();
  const finger = rest.glass.finger(1).down(100, 100).move(160, 100).move(190, 100);
  finger.up(190, 100, 200);
  const before = rest.of('onPan').length;
  rest.glass.wait(16);
  assert.equal(rest.of('onPan').length, before);
});

test('a new finger stops the glide at once', () => {
  const { glass, of } = setup();
  glass.finger(1).down(100, 100).move(130, 100).move(160, 100).up();
  glass.wait(16);
  glass.finger(2).down(20, 20);
  const before = of('onPan').length;
  glass.wait(16);
  assert.equal(of('onPan').length, before);
});

test('two fingers zoom and push; nothing is tapped or put down, whatever finger leaves first', () => {
  for (const mode of ['look', 'place', 'draw']) {
    const { glass, of } = setup({ mode });
    const one = glass.finger(1).down(100, 300);
    const two = glass.finger(2).down(200, 300);
    one.move(80, 300);
    two.move(240, 300);
    one.up();
    two.move(260, 320).up();
    const zoom = of('onZoom').reduce((all, [factor]) => all * factor, 1);
    assert.ok(Math.abs(zoom - 1.6) < 0.01, `${mode} ${zoom}`);
    assert.deepEqual([of('onTap'), of('onPlace'), of('onLine'), of('onHold')], [[], [], [], []], mode);
    assert.equal(of('onCancel').length, 1, 'what the first finger lit goes dark');
    glass.finger(3).down(50, 50).up();
    assert.equal((mode === 'place' ? of('onPlace') : of('onTap')).length, 1, 'the next finger works again');
  }
});

test('a second finger or a resting hand never puts anything down, and a third is not counted', () => {
  const { glass, of } = setup({ mode: 'place' });
  const one = glass.finger(1).down(100, 100);
  const palm = glass.finger(2).down(300, 600);
  const third = glass.finger(3).down(10, 10);
  third.move(200, 200).up();
  one.up();
  palm.up();
  assert.deepEqual(of('onPlace'), []);
});

test('a thumb that has lain still does not count: another finger puts down and taps, time after time', () => {
  const placing = setup({ mode: 'place' });
  const thumb = placing.glass.finger(1).down(40, 500);
  placing.glass.wait(700);
  placing.glass.finger(2).down(200, 200).up();
  placing.glass.finger(2).down(250, 220).up(253, 222);
  assert.deepEqual(placing.of('onPlace'), [[200, 200, false], [250, 220, false]]);
  thumb.up();
  assert.equal(placing.of('onPlace').length, 2, 'the thumb puts nothing down when it leaves');
  assert.equal(placing.of('onZoom').length, 0);

  const looking = setup();
  looking.glass.finger(1).down(40, 500);
  looking.glass.wait(700);
  looking.glass.finger(2).down(200, 200).up();
  assert.deepEqual(looking.of('onTap'), [[200, 200]]);

  const lifted = setup({ mode: 'place' });
  const first = lifted.glass.finger(1).down(40, 500);
  lifted.glass.wait(700);
  const tapping = lifted.glass.finger(2).down(200, 200);
  first.up();
  tapping.up();
  assert.deepEqual(lifted.of('onPlace'), [[200, 200, false]], 'the thumb left first');
});

test('beside a resting finger a second one still zooms, and so does the thumb that starts to move', () => {
  for (const mode of ['look', 'place', 'draw']) {
    const { glass, of } = setup({ mode });
    const one = glass.finger(1).down(100, 300);
    glass.wait(700);
    const two = glass.finger(2).down(200, 300);
    two.move(230, 300).move(260, 300).move(300, 300);
    const zoom = of('onZoom').reduce((all, [factor]) => all * factor, 1);
    assert.ok(zoom > 1.4, `${mode} ${zoom}`);
    one.up();
    two.up();
    assert.deepEqual([of('onTap'), of('onPlace'), of('onLine').filter(([, done]) => done)], [[], [], []], mode);
  }
  const pinch = setup();
  const thumb = pinch.glass.finger(1).down(100, 300);
  pinch.glass.wait(700);
  pinch.glass.finger(2).down(200, 300);
  thumb.move(70, 300).move(40, 300).move(10, 300);
  assert.ok(pinch.of('onZoom').length > 0);
  assert.deepEqual(pinch.of('onTap'), []);
});

test('a finger that draws or carries is not resting, however still it is', () => {
  const drawing = setup({ mode: 'draw' });
  const pen = drawing.glass.finger(1).down(100, 100).move(150, 100);
  drawing.glass.wait(700);
  const hand = drawing.glass.finger(2).down(300, 600);
  hand.up();
  pen.up();
  assert.deepEqual(drawing.of('onTap'), []);
  assert.deepEqual(drawing.of('onLine').filter(([, done]) => done), [], 'the two of them were a pinch, as before');
});

test('a drawn line that ends on a button or off the park ends where it last was on the park', () => {
  const { glass, of } = setup({ mode: 'draw', over: (x, y) => y < 500 });
  glass.finger(1).down(100, 100).move(100, 300).move(100, 480).move(100, 540).move(100, 600).up();
  assert.deepEqual(of('onLine').at(-1), [[[100, 100], [100, 300], [100, 480]], true]);
  assert.deepEqual(of('onCancel'), []);

  const short = setup({ mode: 'draw', over: (x, y) => y < 500 });
  short.glass.finger(1).down(100, 499).move(100, 560).up();
  assert.deepEqual(short.of('onLine').filter(([, done]) => done), [], 'nothing of it was on the park but its start');
  assert.equal(short.of('onCancel').length, 1);
});

test('the lit place holds still while a finger trembles, and letting go is given that place', () => {
  const { glass, of } = setup({ mode: 'place' });
  glass.finger(1).down(100, 100).move(104, 104).move(96, 97).move(105, 101).up(106, 106);
  assert.deepEqual(of('onHover'), [[100, 100, false]]);
  assert.deepEqual(of('onPlace'), [[100, 100, false]]);
});

test('a finger that drags what it holds is followed, and lets go where it was lit last', () => {
  // It lay still first, or it landed on what is in the hand.
  for (const [ms, grabs] of [[600, false], [16, true]]) {
    const { glass, of } = setup({ mode: 'place', grabs });
    const finger = glass.finger(1).down(100, 100);
    glass.wait(ms);
    finger.move(140, 120).move(150, 122).up(153, 125);
    assert.deepEqual(of('onHover').at(-1), [150, 122, true]);
    assert.deepEqual(of('onPlace'), [[150, 122, true]]);
    assert.deepEqual(of('onPan'), []);
  }
});

test('with something in the hand a finger that slides pushes the park and puts nothing down; a slow tap still does', () => {
  const { glass, of } = setup({ mode: 'place' });
  glass.finger(1).down(100, 300).move(140, 300).move(180, 310).move(220, 320).up();
  assert.deepEqual(of('onPan').slice(0, 3), [[40, 0], [40, 10], [40, 10]]);
  assert.deepEqual(of('onPlace'), []);
  assert.deepEqual(of('onHover'), [[100, 300, false]], 'what it lit as it landed');
  assert.equal(of('onCancel').length, 1, 'goes dark');
  const pans = of('onPan').length;
  glass.wait(16);
  assert.ok(of('onPan').length > pans, 'a flick glides on');

  // And at the edge it is a push as well: the park does not go on by itself under a finger that lies still there.
  const edge = setup({ mode: 'place' });
  edge.glass.finger(1).down(200, 300).move(372, 300);
  for (let i = 0; i < 60; i++) edge.glass.wait(16);
  assert.equal(edge.of('onPan').length, 1);

  const slow = setup({ mode: 'place' });
  const finger = slow.glass.finger(1).down(100, 100);
  slow.glass.wait(900);
  finger.up();
  assert.deepEqual(slow.of('onPlace'), [[100, 100, false]]);
});

test('a tap that slides a little puts down where it was lit last, and a finger that wobbles before it stays still carries', () => {
  const { glass, of } = setup({ mode: 'place' });
  glass.finger(1).down(100, 100).move(112, 104).move(120, 106).up();
  assert.deepEqual(of('onPlace'), [[120, 106, true]]);
  assert.deepEqual(of('onPan'), []);

  const wobbly = setup({ mode: 'place' });
  const finger = wobbly.glass.finger(1).down(100, 100).move(112, 104);
  wobbly.glass.wait(600);
  finger.move(180, 200).up();
  assert.deepEqual(wobbly.of('onPlace'), [[180, 200, true]]);
  assert.deepEqual(wobbly.of('onHold').length, 1);
});

test('a thumb that pushed the park and then lies still does not hold up a tap either', () => {
  const { glass, of } = setup({ mode: 'place' });
  const thumb = glass.finger(1).down(40, 500).move(60, 480).move(80, 480);
  glass.wait(700);
  glass.finger(2).down(200, 200).up();
  assert.deepEqual(of('onPlace'), [[200, 200, false]], 'a thumb that pushed and then lay still does not count');
  thumb.up();
  assert.equal(of('onPlace').length, 1);
});

test('a finger that slides onto a button or off the park puts nothing down', () => {
  const { glass, of } = setup({ mode: 'place', over: (x, y) => y < 500 });
  glass.finger(1).down(100, 100).move(100, 400).move(100, 600).up();
  assert.deepEqual(of('onPlace'), []);
  assert.equal(of('onCancel').length, 1);
});

test('a finger that the device takes back, or a page that goes away, lets go quietly', () => {
  const { glass, of } = setup({ mode: 'place' });
  glass.finger(1).down(100, 100).cancel();
  glass.finger(1).down(100, 100);
  glass.blur();
  glass.finger(1).up();
  assert.deepEqual(of('onPlace'), []);
  assert.equal(of('onCancel').length, 2);
});

test('a finger whose leaving was lost does not block the next one', () => {
  const { glass, of } = setup();
  glass.send('pointerdown', { pointerId: 7, clientX: 10, clientY: 10 });
  glass.send('pointerdown', { pointerId: 8, clientX: 90, clientY: 90, isPrimary: true });
  glass.send('pointerup', { pointerId: 8, clientX: 90, clientY: 90 });
  assert.deepEqual(of('onTap'), [[90, 90]]);
});

test('switching off under a finger, or a right button, does nothing', () => {
  const { glass, fingers, names } = setup({ mode: 'place' });
  const finger = glass.finger(1).down(100, 100);
  fingers.setEnabled(false);
  finger.up();
  glass.finger(1).down(100, 100).up();
  fingers.setEnabled(true);
  glass.send('pointerdown', { pointerId: 2, clientX: 1, clientY: 1, pointerType: 'mouse', button: 2 });
  glass.send('pointerup', { pointerId: 2, clientX: 1, clientY: 1, pointerType: 'mouse', button: 2 });
  assert.deepEqual(names(), ['onHover']);
});

test('a mouse lights the place under it, and clicking puts down what was lit', () => {
  const { glass, of } = setup({ mode: 'place' });
  const mouse = { pointerId: 1, pointerType: 'mouse' };
  glass.send('pointermove', { ...mouse, clientX: 100, clientY: 100, buttons: 0 });
  glass.send('pointermove', { ...mouse, clientX: 104, clientY: 103, buttons: 0 });
  glass.send('pointerdown', { ...mouse, clientX: 104, clientY: 103 });
  glass.send('pointerup', { ...mouse, clientX: 104, clientY: 103 });
  assert.deepEqual(of('onHover'), [[100, 100, false]]);
  assert.deepEqual(of('onPlace'), [[100, 100, false]]);
  glass.send('pointerleave', mouse);
  assert.equal(of('onCancel').length, 1);
});

test('a stroke is a line while it is drawn and once when it is done; a tap stays a tap', () => {
  const { glass, of } = setup({ mode: 'draw' });
  glass.finger(1).down(10, 10).move(12, 11).move(30, 10).move(50, 14).up();
  const lines = of('onLine');
  assert.deepEqual(lines.map(([, done]) => done), [false, false, true]);
  assert.deepEqual(lines.at(-1)[0], [[10, 10], [30, 10], [50, 14]]);
  glass.finger(1).down(10, 10).up();
  assert.deepEqual(of('onTap'), [[10, 10]]);
});

test('after a long press the same finger goes on to carry what was picked up', () => {
  const { glass, fingers, of } = setup();
  const finger = glass.finger(1).down(100, 100);
  glass.wait(600);
  fingers.mode('place');
  finger.move(160, 130).up();
  assert.deepEqual(of('onPlace'), [[160, 130, true]]);

  const still = setup();
  const resting = still.glass.finger(1).down(100, 100);
  still.glass.wait(600);
  still.fingers.mode('place');
  resting.up();
  assert.deepEqual(still.of('onPlace'), [], 'lifting it again leaves it in the hand');
});

test('a mode that changes under a finger that did not hold lets that finger rest', () => {
  const { glass, fingers, names } = setup();
  const finger = glass.finger(1).down(100, 100);
  fingers.mode('place');
  finger.move(200, 200).up();
  assert.deepEqual(names(), []);
});

test('the wheel zooms, and no menu comes up under a long press', () => {
  const { glass, of } = setup();
  assert.equal(glass.send('wheel', { deltaY: -100, deltaMode: 0, clientX: 5, clientY: 6 }), true);
  const [factor, x, y] = of('onZoom')[0];
  assert.ok(factor > 1.1 && factor < 1.25, `${factor}`);
  assert.deepEqual([x, y], [5, 6]);
  assert.equal(glass.send('contextmenu', {}), true);
});

test('keys on the park become names; keys of buttons, sliders and dialogs are left alone', () => {
  const { glass, of } = setup();
  for (const key of ['ArrowLeft', 'ArrowUp', 'Enter', ' ', 'Escape', 'Delete']) glass.key(key);
  assert.deepEqual(of('onKey').flat(), ['left', 'up', 'enter', 'enter', 'escape', 'remove']);
  glass.key('+');
  assert.deepEqual(of('onZoom')[0].slice(1), [187.5, 333.5]);

  const before = of('onKey').length;
  const button = { closest: () => button };
  glass.key('Enter', { target: button });
  glass.key('ArrowLeft', { target: { tagName: 'INPUT' } });
  glass.key('Enter', { ctrlKey: true });
  assert.equal(of('onKey').length, before);
  glass.key('ArrowLeft', { target: button });
  assert.equal(of('onKey').length, before + 1, 'after choosing with a button the arrows walk the park');
});

test('the park says what it is to a screen reader, and can be reached by keyboard', () => {
  const { glass } = setup();
  assert.equal(glass.canvas.getAttribute('tabindex'), '0');
  assert.equal(glass.canvas.getAttribute('aria-hidden'), null);
  assert.ok(glass.canvas.getAttribute('aria-label').length > 10);
});

test('turning the device lets go of a line that is being drawn; a bar of the browser that goes does not', () => {
  const turned = setup({ mode: 'draw' });
  const finger = turned.glass.finger(1).down(100, 100).move(120, 100).move(140, 100);
  turned.glass.resize(667, 375);
  finger.move(300, 200).move(340, 200).up();
  assert.equal(turned.of('onCancel').length, 1);
  assert.deepEqual(turned.of('onLine').filter(([, done]) => done), [], 'nothing is laid');
  assert.equal(turned.of('onLine').length, 2, 'and nothing more was drawn');

  const lower = setup({ mode: 'draw' });
  const other = lower.glass.finger(1).down(100, 100).move(120, 100);
  lower.glass.resize(375, 600);
  other.move(140, 100).up();
  assert.equal(lower.of('onLine').filter(([, done]) => done).length, 1);
});
