/** @file The pictures that the ride draws into, as large as the picture of this frame. */
import { createTarget, createTexture } from '../gl/device.js';

/** The park from the camera, with its depth as a picture, so that the ink can read it. */
function createWorld(gl, width, height) {
  const colour = createTexture(gl, width, height, gl.RGBA8);
  const deep = createTexture(gl, width, height, gl.DEPTH_COMPONENT24);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, deep, 0);
  return {
    colour, deep, frame, width, height,
    bytes: width * height * 8,
    free() {
      gl.deleteTexture(colour);
      gl.deleteTexture(deep);
      gl.deleteFramebuffer(frame);
    },
  };
}

/** @param {WebGL2RenderingContext} gl */
export function createTargets(gl) {
  let made = null;
  /** Stands in for the screen while a program is readied: of the same kind (no alpha), and seen by nobody. */
  let blind = null;

  /** The pictures of one size, when another size is asked for. */
  function drop() {
    if (!made) return;
    for (const target of [made.world, made.inked, made.shade, made.glow, ...made.halo]) target.free();
    made = null;
  }

  return {
    /** @param {number} width @param {number} height */
    sized(width, height) {
      if (made && made.world.width === width && made.world.height === height) return made;
      drop();
      const quarter = () => createTarget(gl, Math.max(1, width >> 2), Math.max(1, height >> 2), { smooth: true });
      made = {
        world: createWorld(gl, width, height),
        inked: createTarget(gl, width, height, { smooth: true }),
        shade: createTarget(gl, width, height, { format: gl.RG8 }),
        glow: quarter(),
        halo: [quarter(), quarter()],
      };
      return made;
    },
    /**
     * Where the finished picture is enlarged into: the screen, or for what only readies a program a small picture of its
     * own. A frame that draws to the screen and nothing else would be shown, black, where the park is not drawn too.
     * @param {boolean} seen
     */
    onto(seen) {
      if (!seen) blind ||= createTarget(gl, 4, 4, { format: gl.RGB8 });
      gl.bindFramebuffer(gl.FRAMEBUFFER, seen ? null : blind.frame);
      gl.viewport(0, 0, seen ? gl.drawingBufferWidth : blind.width, seen ? gl.drawingBufferHeight : blind.height);
    },
    get bytes() {
      return made ? [made.world, made.inked, made.shade, made.glow, ...made.halo].reduce((sum, t) => sum + t.bytes, 0) : 0;
    },
    /** Everything is given back. */
    free() {
      drop();
      blind?.free();
      blind = null;
    },
  };
}

/** All of the picture, or none of it: an empty window that everything is drawn past. @param {WebGL2RenderingContext} gl */
export function showing(gl, all) {
  if (all) gl.disable(gl.SCISSOR_TEST);
  else {
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, 0, 0);
  }
}
