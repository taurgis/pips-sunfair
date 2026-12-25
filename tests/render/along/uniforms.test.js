/**
 * @file The ride borrows shaders of the park. A value that such a shader newly asks for is nought until the ride gives it:
 * the land once turned into one patch of grass.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ALONG_PROGRAMS } from '../../../src/render/along/shaders.js';

const scene = readFileSync(new URL('../../../src/render/along/scene.js', import.meta.url), 'utf8');

/** The names of the uniforms that a shader declares. */
const uniforms = (text) => [...text.matchAll(/\buniform\s+(?:(?:low|medium|high)p\s+)?\w+\s+([^;]+);/g)]
  .flatMap(([, list]) => list.split(',').map((name) => name.trim().replace(/\[.*/, '')));

test('the ride gives every value that its shaders ask for', () => {
  /* One that is only declared is left out by the device. */
  const read = (texts, name) => texts.join('\n').split(new RegExp(`\\b${name}\\b`)).length > 2;
  const missing = Object.entries(ALONG_PROGRAMS).flatMap(([program, texts]) => [...new Set(texts.flatMap(uniforms))]
    .filter((name) => read(texts, name) && !new RegExp(`\\.${name}\\b`).test(scene))
    .map((name) => `${program}: ${name}`));
  assert.deepEqual(missing, []);
});
