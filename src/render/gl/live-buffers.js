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
  // The picture of the samples is twice the small one, so the small one may be half of what the device can draw into.
  const most = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096);
  return {
    side: Math.floor(most / 2),
    code: pixels(64, 64, gl.R8, gl.RED, codes),
    ink: pixels(256, 1, gl.RGBA8, gl.RGBA, inks),
    triangles: instances([[0, 3, 0]], 3),
    shadows: instances([[0, 3, 0]], 3),
    pictures: instances([[0, 4, 0], [1, 4, 4], [2, 3, 8]], ride),
    empty: gl.createVertexArray(),
    glow: createList(gl),
    pose: null, poseRows: 0, big: null, small: null,
  };
}

/**
 * The small picture and the one of its samples, as large as the rides of this frame need. While the view turns, much that
 * is built is in it too, so then it has one sample a pixel and a depth of its own: nobody sees that in a moving picture,
 * and it takes no more room than a park that stands still.
 * @param {WebGL2RenderingContext} gl @param {ReturnType<typeof createLiveBuffers> & Record<string, any>} made
 * @param {number} width @param {number} height at most `made.side` @param {boolean} turning
 */
export function sizeBuffers(gl, made, width, height, turning) {
  const h = Math.min(made.side, Math.ceil(height / 128) * 128);
  const now = made.small;
  if (now && Boolean(made.big) !== turning && now.width >= width && now.height >= h && now.width <= width * 2 && now.height <= h * 2 + 128) return;
  made.big?.free();
  made.small?.free();
  made.big = turning ? null : createTarget(gl, width * 2, h * 2, { depth: 16 });
  made.small = createTarget(gl, width, h, { depth: turning ? 16 : false });
}
