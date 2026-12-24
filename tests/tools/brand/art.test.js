/** What `npm run images` draws is what lies in the repository (tools/brand/). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOXES, iconSvg, LAUNCH, withDrawings } from '../../../tools/brand/art.mjs';
import { root } from '../../helpers/files.mjs';

const read = (file) => readFileSync(join(root, file));
/** Width and height of a PNG, from its header. */
const sizeOf = (bytes) => [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];

test('index.html and favicon.svg are those of the drawing', () => {
  const html = read('index.html').toString();
  assert.equal(withDrawings(html), html, 'run npm run images');
  assert.equal(read('public/favicon.svg').toString(), iconSvg({ rounded: true }), 'run npm run images');
});

test('the screens use the boxes of the drawings', async () => {
  const { BOXES: onScreen } = await import('../../../src/ui/base/brand.js');
  assert.deepEqual(onScreen, BOXES);
  assert.ok(read('index.html').toString().includes(`viewBox="${BOXES.name}"`), 'the name on the loading screen');
});

test('every icon and launch image is there at its size', () => {
  const icons = { 'icon-192': 192, 'icon-512': 512, 'icon-maskable-192': 192, 'icon-maskable-512': 512, 'apple-touch-icon': 180 };
  for (const [name, size] of Object.entries(icons)) assert.deepEqual(sizeOf(read(`public/icons/${name}.png`)), [size, size], name);
  for (const { view, ratio, file } of LAUNCH) assert.deepEqual(sizeOf(read(`public/${file}`)), [view.width * ratio, view.height * ratio], file);
});

test('every picture of the install window is there', () => {
  const config = read('vite.config.js').toString();
  const shots = [...config.matchAll(/src: '(icons\/shot-[a-z-]+\.jpg)'/g)].map((found) => found[1]);
  assert.equal(shots.length, 4);
  for (const file of shots) assert.ok(read(`public/${file}`).length > 10_000, file);
});
