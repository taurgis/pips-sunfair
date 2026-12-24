/** The balloons: what is missed, how many miss it, a hand past the edge, and never on top of another. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBalloons, handAngle } from '../../../src/ui/play/balloons.js';
import { classed, drawings, installPlayDom, keyed, recorder } from './dom.js';

function balloons(column = null) {
  installPlayDom();
  const { asked, callbacks } = recorder();
  const made = createBalloons(callbacks, () => column);
  const [node, news] = made.nodes;
  return { ...made, node, news, asked, at: (n) => keyed(node, `balloon-${n}`) };
}

const place = (button) => /translate\((-?\d+)px, (-?\d+)px\)/.exec(button.style.transform).slice(1).map(Number);
const entry = (need, count, at, edge = false) => ({ balloon: { need, count, tick: 100, x: 1, y: 1 }, at, edge });

test('a balloon shows its need and its number, is read out, and a tap says which one', () => {
  const { show, at, asked, news } = balloons();
  const list = [entry('thirsty', 4, [100, 300])];
  show(list);
  assert.equal(at(0).hidden, false);
  assert.deepEqual(drawings(at(0)), ['need-thirsty']);
  assert.equal(classed(at(0), 'play-balloon-count').textContent, '4');
  assert.match(at(0).getAttribute('aria-label'), /Dorst, 4 keer/);
  assert.match(news.textContent, /Nieuwe ballon: Dorst/);
  at(0).click();
  assert.deepEqual(asked, [['onBalloon', list[0].balloon]]);
  show([]);
  assert.equal(at(0).hidden, true);
});

test('past the edge the balloon stays on the screen with its hand', () => {
  const { show, at } = balloons();
  show([entry('hot', 2, [0, 300], true), entry('wet', 2, [375, 400], true)]);
  assert.deepEqual([place(at(0))[0], place(at(1))[0]], [66, 309]);
  assert.ok(at(0).classList.contains('play-balloon--edge'));
  assert.equal(at(0).style['--angle'], `${handAngle([66, 300], 375, 667)}deg`);
  assert.ok(handAngle([187, 0], 374, 666) === 0);
  assert.equal(handAngle([375, 333], 374, 666), 90);
});

test('two balloons do not cover each other, nor the buttons at the side', () => {
  const { show, at } = balloons({ left: 0, right: 311, bottom: 260 });
  show([entry('hot', 2, [330, 200]), entry('paper', 2, [280, 200])]);
  const [first, second] = [place(at(0)), place(at(1))];
  assert.equal(first[0], 281);
  assert.ok(Math.abs(first[0] - second[0]) >= 60 || Math.abs(first[1] - second[1]) >= 60);
});
