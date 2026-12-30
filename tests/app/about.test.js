/** What a child chose is told apart: it lights up, an arrow hangs over it, and a ride or stall has its card. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { openSite } from './fake-site.js';

function site() {
  const one = openSite();
  const picks = [];
  const cards = [];
  one.desk.view.pick = (id) => picks.push(id);
  one.desk.ui.about = (card) => cards.push(card);
  one.desk.plan = /** @type {any} */ ({ count: 0, stands: () => [0, 1200], visitor: () => null, where: () => null, troubles: [], balloons: () => [] });
  return { one, picks, cards };
}

test('a ride that was just put down lights up without a card; a tap on it brings the card, a tap elsewhere takes it away', () => {
  const { one, picks, cards } = site();
  one.building.tab('rides');
  one.building.item('carousel');
  one.tap(...one.screen(24, 46));
  const [carousel] = one.rides;
  one.building.tidy(0.01);
  assert.equal(picks.at(-1), carousel.id);
  assert.deepEqual(cards.filter(Boolean), []);
  one.tap(...one.middle(carousel));
  one.building.tidy(0.01);
  assert.equal(cards.at(-1).id, carousel.id);
  assert.equal(cards.at(-1).guests, 0);
  const many = cards.length;
  one.building.tidy(0.01);
  assert.equal(cards.length, many, 'nothing is counted again within a tick');
  one.tap(...one.screen(38, 50));
  assert.equal(cards.at(-1), null);
  assert.equal(picks.at(-1), null);
});

test('a tree lights up too, and has no card', () => {
  const { one, picks, cards } = site();
  const tree = one.put('green', 'tree', 30, 46);
  one.tap(...one.middle(tree));
  one.building.tidy(0.01);
  assert.equal(picks.at(-1), tree.id);
  assert.deepEqual(cards.filter(Boolean), []);
});
