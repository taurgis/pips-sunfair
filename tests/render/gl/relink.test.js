/** A shader that the chip refuses gets one more try (render/gl/device.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createProgram } from '../../../src/render/gl/device.js';

/** A chip that refuses the first `refused` links. */
function chip(refused) {
  const seen = { links: 0, compiles: 0, sources: new Map(), deleted: 0 };
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, LINK_STATUS: 3, ACTIVE_UNIFORMS: 4,
    createProgram: () => ({}),
    createShader: (type) => ({ type }),
    shaderSource: (shader, text) => seen.sources.set(shader, text),
    getShaderSource: (shader) => seen.sources.get(shader),
    compileShader: () => { seen.compiles += 1; },
    attachShader() {},
    linkProgram: () => { seen.links += 1; },
    getProgramParameter: (program, what) => (what === gl.LINK_STATUS ? seen.links > refused : 0),
    isContextLost: () => false,
    getShaderInfoLog: () => 'no',
    getProgramInfoLog: () => 'way',
    deleteShader: () => { seen.deleted += 1; },
  };
  return { gl: /** @type {any} */ (gl), seen };
}

test('a shader that links at once is compiled once', () => {
  const { gl, seen } = chip(0);
  createProgram(gl, 'land', 'void main(){}', 'void main(){}');
  assert.deepEqual([seen.links, seen.compiles, seen.deleted], [1, 2, 2]);
});

test('a refused shader is tried once more, with other text', (t) => {
  const warned = t.mock.method(console, 'warn', () => {});
  const { gl, seen } = chip(1);
  createProgram(gl, 'land', 'void main(){}', 'void main(){}');
  assert.deepEqual([seen.links, seen.compiles], [2, 4]);
  for (const text of seen.sources.values()) assert.ok(text.endsWith('// again\n'));
  assert.equal(warned.mock.callCount(), 1);
});

test('a shader that is refused twice says why', () => {
  const { gl, seen } = chip(2);
  assert.throws(() => createProgram(gl, 'land', 'void main(){}', 'void main(){}'), /shader land: no no ?way/);
  assert.equal(seen.links, 2, 'never a third try');
});
