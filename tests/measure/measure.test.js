/** The sums of the measuring page: the new picture format, the test pictures, and what it needs from the sketch. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { codeOf, convert, FIRST_NORMAL, INK, LAMP } from '../../measure/convert.js';
import { png, webp } from '../../measure/encode.js';
import { haloSources, withHalo } from '../../measure/halo-sources.js';
import { PATTERN, valueAt } from '../../measure/pattern.js';
import { onePictureDepth, stepOf } from '../../measure/spy.js';
import { readShape } from '../../measure/shape.js';
import { quantile } from '../../measure/frames.js';
import { cost } from '../../measure/steps.js';
import { root } from '../helpers/files.mjs';

test('a pixel of the sketch gets its light code', () => {
  assert.equal(codeOf(128, 128), INK);
  assert.equal(codeOf(0, 0), LAMP);
  assert.equal(codeOf(0, 1), LAMP);
  assert.equal(codeOf(255, 255), FIRST_NORMAL + 14 * 15 + 14);
});

test('a sheet keeps its colours when they are few, and nothing stays nothing', () => {
  const park = Uint8Array.from([10, 20, 30, 255, 200, 0, 0, 255, 9, 9, 9, 0, 10, 20, 30, 255]);
  const face = Uint8Array.from([128, 128, 7, 255, 0, 0, 90, 255, 1, 2, 3, 0, 255, 255, 140, 255]);
  const made = convert(park, face);
  assert.equal(made.colours, 2);
  assert.equal(made.meanError, 0);
  assert.deepEqual([...made.data], [1, INK, 7, 2, LAMP, 90, 0, 0, 0, 1, codeOf(255, 255), 140]);
  assert.deepEqual([...made.palette.slice(4, 8)], [10, 20, 30, 255]);
});

test('the test picture holds every number in every channel', () => {
  for (const channel of [0, 1, 2]) {
    const seen = new Set();
    for (let y = 0; y < PATTERN; y++) for (let x = 0; x < PATTERN; x++) seen.add(valueAt(x, y, channel));
    assert.equal(seen.size, 256);
  }
});

test('the PNG holds exactly those numbers, without alpha', () => {
  const file = png(PATTERN, PATTERN, valueAt);
  assert.equal(file[25], 2); // colour type: RGB
  const at = file.indexOf('IDAT');
  const raw = inflateSync(file.subarray(at + 4, at + 4 + file.readUInt32BE(at - 4)));
  const x = 77, y = 201;
  assert.deepEqual([...raw.subarray(y * (PATTERN * 3 + 1) + 1 + x * 3).subarray(0, 3)], [0, 1, 2].map((c) => valueAt(x, y, c)));
});

test('the WebP is a lossless one of the right length (a browser reads it back in tests/e2e)', () => {
  const file = webp(PATTERN, PATTERN, valueAt);
  assert.equal(file.toString('latin1', 0, 4), 'RIFF');
  assert.equal(file.toString('latin1', 8, 16), 'WEBPVP8L');
  assert.equal(file.readUInt32LE(4), file.length - 8);
  assert.equal(file[20], 0x2f);
  assert.ok(file.length > PATTERN * PATTERN * 3);
});

test('the steps of a picture are told apart, and the track by its moment', () => {
  assert.deepEqual(['lean', 'cast', 'glow', 'land', 'deck', 'sprite', 'show'].map((n) => stepOf(n, false)),
    ['shadows', 'shadows', 'lamps', 'land', 'land', 'sprites', 'enlarge']);
  assert.equal(stepOf('track', false), 'shadows');
  assert.equal(stepOf('track', true), 'sprites');
  assert.equal(cost(10, 16), 2);
  assert.equal(cost(10, 9), 0);
  assert.equal(quantile([5, 1, 9, 3], 0.5), 5);
});

test('the sketch still has the two lines that the second sprite program changes, and nine programs', () => {
  const draw = readFileSync(join(root, 'docs/reference/park/site/js/draw.js'), 'utf8');
  const [vertex, fragment] = onePictureDepth('void main(){ gl_Position = clip(p, 0.0); }', 'void main(){ gl_FragDepth = 1.0 - (vS) / 150.0; o = c; }');
  assert.ok(vertex.includes('clip(p, vS)') && !fragment.includes('gl_FragDepth'));
  assert.ok(draw.includes('gl_Position = clip(p, 0.0); }`,') && draw.includes('gl_FragDepth = '));
  const programs = draw.slice(draw.indexOf('const PROG = {'), draw.indexOf('PROG.land[1] ='));
  assert.deepEqual([...programs.matchAll(/^ {2}(\w+): \[/gm)].map((m) => m[1]),
    ['sprite', 'deck', 'lean', 'cast', 'glow', 'dot', 'track', 'land', 'show']);
});

test('the halo is cut out of the themes sketch and fits the enlarging of the park sketch', () => {
  const read = (path) => readFileSync(join(root, path), 'utf8');
  const source = haloSources(read('docs/reference/themes/js/draw.js'));
  assert.ok(source.lamps[1].includes('uniform sampler2D uWorld; uniform float uGain;'));
  assert.ok(source.soft[1].includes('uniform vec2 uStep'));
  const made = withHalo(read('docs/reference/park/site/js/draw.js'), source.lines);
  assert.ok(made.includes('uniform sampler2D uWorld, uGlow, uHalo;') && made.includes(source.lines));
});

test('the four shapes of the turning rides hold about 26,000 triangles three times over', () => {
  let triangles = 0;
  for (const path of ['beach/octopus-ride', 'forest/turtle-ride', 'forest/frog-tower', 'garden/swan-pond']) {
    const file = readFileSync(join(root, `art/baked/${path}.shape.bin`));
    const shape = readShape(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
    assert.ok(Math.max(...shape.corners) * 12 < shape.points.length, path);
    triangles += shape.corners.length;
  }
  assert.ok(triangles > 20000 && triangles < 32000, `${triangles}`);
});
