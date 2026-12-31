/** The balloons: what is missed, whether it is helped, a hand past the edge, and never on top of another. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBalloons, handAngle, handBox } from '../../../src/ui/play/balloons.js';
import { classed, drawings, installPlayDom, keyed, recorder } from './dom.js';

function balloons(taken = []) {
  installPlayDom();
  const { asked, callbacks } = recorder();
  const made = createBalloons(callbacks, () => ({ taken: () => taken, bounds: () => ({ left: 0, top: 0, right: 375, bottom: 667 }) }));
  const [node, news] = made.nodes;
  return { ...made, node, news, asked, at: (n) => keyed(node, `balloon-${n}`) };
}

const place = (button) => /translate\((-?\d+)px, (-?\d+)px\)/.exec(button.style.transform).slice(1).map(Number);
const entry = (need, at, edge = false, look = undefined) => ({ balloon: { need, count: 4, tick: 100, x: 1, y: 1 }, at, edge, look });

test('a balloon shows its need, is read out, and a tap says which one', () => {
  const { show, at, asked, news } = balloons();
  const list = [entry('thirsty', [100, 300])];
  show(list);
  assert.equal(at(0).hidden, false);
  assert.deepEqual(drawings(classed(at(0), 'play-balloon-shape')), ['need-thirsty']);
  assert.match(at(0).getAttribute('aria-label'), /^Dorst/);
  assert.doesNotMatch(at(0).textContent + at(0).getAttribute('aria-label'), /\d/, 'a picture, no number');
  assert.match(news.textContent, /Nieuwe ballon: Dorst/);
  at(0).click();
  assert.deepEqual(asked, [['onBalloon', list[0].balloon]]);
  show([]);
  assert.equal(at(0).hidden, true);
});

test('a balloon that is helped looks and reads otherwise, and hops where nothing reaches it', () => {
  const { show, at, news } = balloons();
  const looks = () => ['glad', 'here', 'wanted'].filter((name) => at(0).classList.contains(`play-balloon--${name}`));
  show([entry('hungry', [100, 300])]);
  assert.deepEqual(looks(), []);
  show([entry('hungry', [100, 300], false, 'glad')]);
  assert.deepEqual(looks(), ['glad']);
  assert.match(at(0).getAttribute('aria-label'), /er is hulp/);
  assert.match(news.textContent, /er is hulp/);
  show([entry('hungry', [100, 300], false, 'here')]);
  assert.deepEqual(looks(), ['here']);
});

test('past the edge the balloon stays on the screen with its hand', () => {
  const { show, at } = balloons();
  show([entry('hot', [0, 300], true), entry('wet', [375, 400], true)]);
  assert.deepEqual([place(at(0))[0], place(at(1))[0]], [66, 309]);
  assert.ok(at(0).classList.contains('play-balloon--edge'));
  assert.equal(at(0).style['--angle'], `${handAngle([66, 300], 375, 667)}deg`);
  assert.ok(handAngle([187, 0], 374, 666) === 0);
  assert.equal(handAngle([375, 333], 374, 666), 90);
});

/** Whether a balloon, with its heart, lies over a button. */
const covers = ([x, y], box, edge) => x + 35 > box.left && x - 30 < box.right && y + (edge ? 30 : 0) > box.top && y - (edge ? 36 : 74) < box.bottom;

test('two balloons do not cover each other, nor a button', () => {
  const column = { left: 311, right: 375, top: 80, bottom: 260 };
  const { show, at } = balloons([column]);
  show([entry('hot', [330, 200]), entry('paper', [280, 200])]);
  const [first, second] = [place(at(0)), place(at(1))];
  for (const [button, spot] of [[at(0), first], [at(1), second]]) {
    assert.ok(!covers(spot, column, button.classList.contains('play-balloon--edge')), `${spot} lies over the button`);
  }
  assert.ok(Math.abs(first[0] - second[0]) >= 60 || Math.abs(first[1] - second[1]) >= 60);
});

test('a balloon whose place is under a button stands beside it and points with its hand', () => {
  const strip = { left: 0, right: 375, top: 480, bottom: 590 };
  const { show, at } = balloons([strip]);
  show([entry('thirsty', [180, 540]), entry('hot', [180, 300])]);
  assert.ok(at(0).classList.contains('play-balloon--edge'));
  assert.ok(!covers(place(at(0)), strip, true));
  assert.ok(!at(1).classList.contains('play-balloon--edge'), 'a balloon in the open stays on its place');
  assert.deepEqual(place(at(1)), [180, 300]);
});

/** The bar of the sun with run and faster under or beside it, as they lie on the screen. */
const TOPS = [
  { width: 375, height: 667, boxes: [[60, 8, 104, 52], [60, 62, 104, 106], [116, 4, 311, 60]] },
  { width: 1024, height: 768, boxes: [[256, 12, 304, 60], [312, 12, 360, 60], [368, 4, 748, 60]] },
];

test('no hand of a balloon points over the bar of the sun, run or faster, on a phone and on a tablet', () => {
  for (const { width, height, boxes } of TOPS) {
    installPlayDom();
    Object.assign(window, { innerWidth: width, innerHeight: height });
    const top = boxes.map(([left, above, right, bottom]) => ({ left, top: above, right, bottom }));
    const { callbacks } = recorder();
    const made = createBalloons(callbacks, () => ({ taken: () => top, top: () => top, bounds: () => ({ left: 0, top: 0, right: width, bottom: height }) }));
    const button = () => keyed(made.nodes[0], 'balloon-0');
    // Places past the upper edge, under the bar, and past the sides near the top.
    for (let x = 0; x <= width; x += 8) {
      for (const y of [0, 40, 100, 150]) {
        made.show([entry('hungry', [x, y], y === 0 || x === 0 || x > width - 8)]);
        if (!button().classList.contains('play-balloon--edge')) continue;
        const hand = handBox(place(button()), width, height);
        for (const box of top) {
          const meets = hand.left < box.right && hand.right > box.left && hand.top < box.bottom && hand.bottom > box.top;
          assert.ok(!meets, `${width}x${height}: a balloon for ${x},${y} puts its hand on ${Object.values(box)}`);
        }
      }
    }
  }
});
