/** @file A row of cards that goes on: its edge goes through about half a card. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { share } from '../../../src/ui/play/halve.js';

/** Cards of these widths side by side, 2 px apart. */
function row(...widths) {
  let at = 0;
  return widths.map((width) => {
    const card = { middle: at + width / 2, width };
    at += width + 2;
    return card;
  });
}

/** The same cards, each so much wider. */
const wider = (cards, more) => row(...cards.map((card) => card.width + more));

test('a row that is cut through half a card is left as it is', () => {
  assert.equal(share(row(80, 80, 80, 80), 205), 0);
});

test('a row that would end between two cards grows until the edge goes through the middle of one', () => {
  for (const room of [166, 182, 236]) {
    const cards = row(80, 80, 80, 80, 80);
    const grown = wider(cards, share(cards, room));
    assert.ok(grown.some((card) => Math.abs(card.middle - room) < 0.5), `at ${room}`);
  }
});

test('cards only ever grow', () => {
  for (let room = 100; room < 300; room += 7) assert.ok(share(row(90, 120, 76, 76, 76), room) >= 0, `at ${room}`);
});
