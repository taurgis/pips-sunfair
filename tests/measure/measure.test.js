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
import { readShapes } from '../../measure/shape.js';
import { BLOCK, blocksOf, DEPTH, parkDepth, poses, POSES, shadersOf, VALUES } from '../../measure/live-data.js';
import { places, RIDER, RIDES, sceneOf } from '../../measure/turning.js';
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

const shapesOf = (path) => {
  const file = readFileSync(join(root, `art/baked/${path}.shape.bin`));
  return readShapes(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
};
const liveScene = () => {
  const areas = { 'octopus-ride': 'beach', 'turtle-ride': 'forest', 'frog-tower': 'forest', 'swan-pond': 'garden' };
  const shapes = RIDES.map((name) => Object.values(shapesOf(`${areas[name]}/${name}`))[0]);
  return sceneOf(shapes, shapesOf(`visitors/${RIDER.file}`)[RIDER.shape], places(-144, 1144));
};

test('the live rides are as large as the plan wants them', () => {
  const { alone, full, rides, data } = liveScene();
  assert.ok(alone.triangles > 24000 && alone.triangles < 28000, `${alone.triangles}`);
  assert.ok(full.triangles > 45000 && full.triangles < 58000, `${full.triangles}`);
  assert.ok(full.flat > 7000 && full.flat < 13000, `${full.flat}`);
  // an instance is a block and a pose; with their riders there are eight more poses to a ride
  assert.equal(new Set(full.picture.filter((_, i) => i % 2)).size, 12 * POSES);
  assert.equal(new Set(alone.picture.filter((_, i) => i % 2)).size, 12);
  assert.ok(Math.max(...full.picture.filter((_, i) => i % 2 === 0)) < data.length / 8 / BLOCK);
  for (const { cell } of rides) assert.ok(cell.x >= 0 && cell.y >= 0 && cell.x + cell.w <= 512 && cell.y + cell.h <= 512);
  const out = new Float32Array(128 * 4 * 4);
  poses(out, rides, 0.5, 1);
  // the middle of a ride stays on its foot while it turns
  const [x, , z] = rides[0].centre;
  assert.ok(Math.abs(out[0] * x + out[2] * z + out[3]) < 1e-5 && Math.abs(out[8] * x + out[10] * z + out[11]) < 1e-5);
});

test('a block holds 32 triangles, and what is left of the last one has no size', () => {
  const points = new Uint8Array(3 * 12);
  new DataView(points.buffer).setInt16(12, 2000, true);
  points[7] = 9;
  const { data, at } = blocksOf([{ points, corners: Uint16Array.of(0, 1, 2) }]);
  assert.deepEqual(at, [{ from: 0, blocks: 1, triangles: 1 }]);
  assert.equal(data.length, BLOCK * 8);
  assert.equal(data[8], 2000);
  assert.equal(data[3], 9);
  assert.ok(data.subarray(24).every((v) => v === 0));
});

test('the programs of the live rides are taken from the reference as they are written there', () => {
  const text = readFileSync(join(root, 'docs/reference/live/site/t.js'), 'utf8');
  const { tri, res, pic } = shadersOf(text, VALUES);
  assert.ok(tri[0].includes('uniform isampler2D uVert') && tri[0].includes(`int(aChunk.x) * ${BLOCK}`));
  assert.ok(res[0].includes('uniform sampler2D uBig') && pic[0].includes('layout(location=1) in vec4 aAt'));
  assert.ok(VALUES["D.palette.indexOf('#173f45')"] >= 0);
  assert.ok(![...tri, ...res, ...pic].some((s) => s.includes('${')));
  assert.ok(parkDepth(pic[1]).includes(DEPTH[1]));
});
