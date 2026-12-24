/** @file What the live drawing keeps on the graphics chip from frame to frame, made anew when the context comes back. */
import { createTarget, createTexture } from './device.js';
import { createList } from './instances.js';

/**
 * @param {WebGL2RenderingContext} gl
 * @param {Uint8Array} codes the light codes of normals, 64 by 64 @param {Uint8Array} inks the ink of each colour, 256 by 1
 * @param {number} ride numbers of one ride in the list of pictures
 */
export function createLiveBuffers(gl, codes, inks, ride) {
  const pixels = (width, height, format, layout, data) => {
    const texture = createTexture(gl, width, height, format);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, layout, gl.UNSIGNED_BYTE, data);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    return texture;
  };
  /** A list of instances: for each attribute its place, size and where it begins, of `stride` numbers. */
  const instances = (attributes, stride) => {
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [location, size, offset] of attributes) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(location, 1);
    }
    gl.bindVertexArray(null);
    return { array, buffer };
  };
  return {
    code: pixels(64, 64, gl.R8, gl.RED, codes),
    ink: pixels(256, 1, gl.RGBA8, gl.RGBA, inks),
    triangles: instances([[0, 3, 0]], 3),
    shadows: instances([[0, 3, 0]], 3),
    pictures: instances([[0, 4, 0], [1, 4, 4], [2, 3, 8]], ride),
    empty: gl.createVertexArray(),
    glow: createList(gl),
    pose: null, poseRows: 0, big: null, small: null, one: null,
  };
}

/**
 * The small picture and the one of its samples, as large as the rides of this frame need. While the view turns everything
 * built is in it, so then it has one sample a pixel instead of four: nobody sees that in a moving picture, and it takes no
 * more room than a park that stands still. `single`: for one picture of another side
 * (prints.js), made meanwhile.
 * @param {WebGL2RenderingContext} gl @param {any} made @param {number} width @param {number} height
 * @param {boolean} turning @param {boolean} single
 */
export function sizeBuffers(gl, made, width, height, turning, single) {
  if (turning) {
    made.one ??= createTarget(gl, 1024, 1024, { depth: 16 });
    return made.one;
  }
  if (made.one && !single) {
    made.one.free();
    made.one = null;
  }
  const h = Math.min(1024, Math.ceil(height / 128) * 128);
  const now = made.small;
  const fits = now && now.width >= width && now.height >= h;
  const large = single ? made.one && now?.width * now?.height > 1024 * 512 : now?.width > width * 2 || now?.height > h * 2 + 128;
  if (fits && !large) return now;
  made.big?.free();
  made.small?.free();
  made.big = createTarget(gl, width * 2, h * 2, { depth: 16 });
  made.small = createTarget(gl, width, h);
  return made.small;
}

/** New numbers for a list of instances. @param {WebGL2RenderingContext} gl @param {{ buffer: WebGLBuffer }} list @param {Float32Array} data */
export function sendList(gl, { buffer }, data) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
}

/** @param {WebGL2RenderingContext} gl @param {any} made */
export function freeBuffers(gl, made) {
  for (const target of [made.big, made.small, made.one]) target?.free();
  for (const texture of [made.code, made.ink, made.pose]) if (texture) gl.deleteTexture(texture);
  for (const { array, buffer } of [made.triangles, made.shadows, made.pictures]) {
    gl.deleteVertexArray(array);
    gl.deleteBuffer(buffer);
  }
  made.glow.free();
  gl.deleteVertexArray(made.empty);
}
