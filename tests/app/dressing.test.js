/** The button "Feest" (src/app/dressing.js): what a tap on the strip and on the park asks for. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDressing } from '../../src/app/dressing.js';
import { lookPark } from '../../src/app/look.js';
import { themeOf } from '../../src/core/park/index.js';
import { registerMessages } from '../../src/i18n/index.js';
import { tileOf } from '../../src/shared/iso.js';

registerMessages('feast', { en: { christmas: 'Christmas', undressed: 'None', whole: 'Whole park' } });

function desk() {
  const park = lookPark();
  const strips = [];
  const sounds = [];
  return {
    strips,
    sounds,
    park,
    t: 300,
    ui: { strip: (tab, items, chosen) => strips.push([tab, items.map((item) => item.kind), chosen]), bench: () => {} },
    view: { hit: () => null, changed: () => {} },
    // A screen on which a tile is 64 pixels.
    painter: { toTile: (x, y) => [x / 64, y / 64], toScreen: (x, y) => [x * 64, y * 64] },
    audio: { sfx: (name) => sounds.push(name) },
    keep: () => {},
  };
}

const themeAt = (park, kind) => themeOf(park.world, park.state, park.state.rides.find((ride) => ride.kind === kind));

test('a theme, then a ride, grass, or the whole park', () => {
  const at = desk();
  const dressing = createDressing(/** @type {any} */ (at));
  dressing.show();
  assert.deepEqual(at.strips.at(-1), ['feast', ['christmas', 'lunar', 'halloween', 'undressed', 'whole'], null]);
  assert.equal(dressing.tap(29 * 64, 53 * 64), false, 'nothing chosen: the tap is for something else');

  dressing.item('christmas');
  assert.equal(dressing.tap(29 * 64, 53 * 64), true);
  assert.equal(themeAt(at.park, 'carousel'), 'christmas');
  assert.equal(themeAt(at.park, 'sunflower-wheel'), null);

  assert.equal(dressing.tap(33 * 64, 45 * 64), true);
  assert.equal(at.park.state.themes[at.park.world.areas[at.park.world.area[tileOf(33, 45)]].name], 'christmas');

  dressing.item('whole');
  assert.equal(at.park.state.theme, 'christmas');

  dressing.item('undressed');
  dressing.tap(29 * 64, 53 * 64);
  assert.equal(themeAt(at.park, 'carousel'), null, 'one ride can stay plain');
  dressing.item('whole');
  assert.equal(at.park.state.theme, undefined);
  assert.equal(themeAt(at.park, 'carousel'), null);
});

test('the whole park without a choice takes the first theme', () => {
  const at = desk();
  const dressing = createDressing(/** @type {any} */ (at));
  dressing.show();
  dressing.item('whole');
  assert.equal(at.park.state.theme, 'christmas');
});
