/** The green row: what answers a balloon of today stands in front, and nothing moves while the row is open. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFind } from '../../src/app/building-find.js';
import { THINGS } from '../../src/shared/catalog/index.js';

const GREEN = Object.values(THINGS).filter((spec) => !spec.friend).map((spec) => spec.kind).sort();

const balloon = (need, first = 100, more = {}) => ({ need, x: 1, y: 1, count: 3, first, lead: first - 30, visitors: [], ...more });

/** A park as far as the row asks: what was planted, and the balloons of the day. */
function open({ balloons = [], planted = [], t = 200 } = {}) {
  const day = { things: planted.map((kind, id) => ({ id, kind, tile: id })), balloons };
  const desk = /** @type {any} */ ({
    park: { state: { island: 'home', things: day.things, rides: [] }, friends: () => ({ free: 0, all: 0 }) },
    plan: { balloons: () => day.balloons },
    t,
  });
  const find = createFind(desk);
  const row = () => /** @type {any[]} */ (find.items('green'));
  return { day, desk, find, row, kinds: () => row().map((card) => card.kind) };
}

test('what is asked for now stands first, each need with one answer before any has two', () => {
  assert.deepEqual(open({ balloons: [balloon('paper'), balloon('waiting')] }).kinds().slice(0, 2), ['bin', 'bench']);
  assert.deepEqual(open({ balloons: [balloon('waiting'), balloon('paper')] }).kinds().slice(0, 2), ['bench', 'bin']);
  const [first, second] = open({ balloons: [balloon('hot'), balloon('paper')] }).row();
  assert.ok(THINGS[first.kind].helps.includes('hot') && first.group === 'helps');
  assert.equal(second.kind, 'bin');
  for (const need of ['hot', 'wet']) {
    const front = open({ balloons: [balloon(need)] }).row().filter((card) => card.group === 'helps').map((card) => card.kind);
    assert.deepEqual(front.sort(), ['bandstand', 'parasol', 'shelter'], `${need}: not the trees`);
  }
});

test('a balloon that is helped, gone or still to come is not asked for now, and its answer stands after those that are', () => {
  const helped = balloon('paper', 100, { help: { thing: 1, from: 110, until: 120 } });
  assert.deepEqual(open({ balloons: [helped, balloon('waiting')] }).kinds().slice(0, 2), ['bench', 'bin']);
  assert.deepEqual(open({ balloons: [balloon('paper', 600), balloon('waiting')] }).kinds().slice(0, 2), ['bench', 'bin']);
  // A tap on a balloon turns the sun back to just before it: it is asked for there.
  assert.equal(open({ balloons: [balloon('waiting'), balloon('paper', 600)], t: 571 }).kinds()[0], 'bench');
  assert.equal(open({ balloons: [balloon('paper', 600)], t: 571 }).row()[0].group, 'helps');
});

test('without balloons the row is as before: what was planted last, trees, flowers, the rest', () => {
  const groups = [...new Set(open({ planted: ['tulip', 'bin'] }).row().map((card) => card.group))];
  assert.deepEqual(groups, ['last', 'trees', 'flowers', 'other']);
  assert.deepEqual(open({ planted: ['tulip', 'bin'] }).kinds().slice(0, 2), ['bin', 'tulip']);
});

test('nothing goes from the row, and no card moves while it stays open', () => {
  const site = open({ balloons: [balloon('paper')], planted: ['bin', 'rose'] });
  const before = site.kinds();
  assert.deepEqual([...before].sort(), GREEN);
  assert.deepEqual(before.slice(0, 2), ['bin', 'rose']);
  site.day.balloons = [balloon('waiting')];
  site.day.things.push({ id: 9, kind: 'willow', tile: 9 });
  assert.deepEqual(site.kinds(), before);
  site.find.reorder();
  assert.deepEqual(site.kinds().slice(0, 3), ['bench', 'willow', 'rose']);
  assert.deepEqual([...site.kinds()].sort(), GREEN);
});
