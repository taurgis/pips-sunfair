/** The colour of what is reached: which layers lie there, in what order, and that the new glows from yellow to green. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createReachView } from '../../../src/render/park/reach.js';

const tiles = (...list) => {
  const out = new Uint8Array(4096);
  for (const tile of list) out[tile] = 1;
  return out;
};

function fake() {
  const kept = new Map();
  const puts = [];
  return {
    kept, puts,
    lines(name, data) {
      kept.delete(name);
      if (data?.length) kept.set(name, { faces: data.length / 72, data, much: 0 });
    },
    veil(name, much) {
      if (kept.has(name)) kept.get(name).much = much;
    },
    id: (model, frame) => `${model}/${frame}`,
    put: (id, x, height, y) => puts.push([id, x, y]),
  };
}

const what = (more) => ({ need: 'paper', have: tiles(100, 101), gives: null, fresh: null, spots: [], ...more });
const run = (view, from, to) => {
  for (let s = from; s <= to; s += 1 / 30) view.put(s, false);
};

test('green lies under yellow, and the edge on top; a tile that is reached already does not turn yellow', () => {
  const painter = fake();
  const view = createReachView(/** @type {any} */ (painter), () => 0);
  view.show(what({ gives: tiles(101, 102) }));
  run(view, 0, 1);
  assert.deepEqual([...painter.kept.keys()], ['veil-have', 'veil-marks', 'veil-gives', 'veil-edge']);
  assert.equal(painter.kept.get('veil-have').faces, 2);
  assert.equal(painter.kept.get('veil-gives').faces, 1);
  // The finger goes on: only the one in the hand is made again, and it still lies on top.
  const before = painter.kept.get('veil-have');
  view.show(what({ gives: tiles(103) }));
  assert.equal(painter.kept.get('veil-have'), before);
  assert.deepEqual([...painter.kept.keys()], ['veil-have', 'veil-marks', 'veil-gives', 'veil-edge']);
});

test('what is new is yellow first and then green, and nothing stays when the hand is empty', () => {
  const painter = fake();
  const view = createReachView(/** @type {any} */ (painter), () => 0);
  view.show(what());
  run(view, 0, 1);
  view.show(what({ have: tiles(100, 101, 102), fresh: tiles(102) }));
  view.show(what({ have: tiles(100, 101, 102) }));
  view.put(1.1, false);
  assert.ok(painter.kept.get('veil-fresh').much > 0.5, 'a new day that comes in does not end it');
  run(view, 1.1, 3);
  assert.ok(!painter.kept.has('veil-fresh'));
  assert.ok(painter.kept.has('veil-have'));
  view.show(null);
  run(view, 3, 4);
  assert.equal(painter.kept.size, 0);
});

test('on a bridge it lies on the bridge, and a place that is reached gets a tick', () => {
  const painter = fake();
  const view = createReachView(/** @type {any} */ (painter), (x) => (x >= 37 ? 1 : 0));
  view.show(what({ have: tiles(100, 101), spots: [{ x: 36.5, y: 1.5, held: false }, { x: 40.5, y: 1.5, held: true }] }));
  const { data } = painter.kept.get('veil-have');
  assert.deepEqual([data[1] > 0.5, data[72 + 1] > 0.5], [false, true]);
  view.put(0.1, true);
  assert.deepEqual(painter.puts, [['balloons/b.litter', 36.5, 1.5], ['balloons/b.yes', 40.5, 1.5]]);
});
