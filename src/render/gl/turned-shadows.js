/**
 * @file The shadows of turned rides: the baked ones are for the side that is baked, so those of another side are laid flat
 * from the shape (`turnedShadow` in print-shaders.js). What stands still and is large, so
 * in both layers of the shade.
 */
import { createTexture } from './device.js';
import { poseOf } from './live-poses.js';
import { POSE, POSE_WIDTH } from './live-shaders.js';
import { BLOCK } from './shapes.js';

/** The size of the shape that casts: the middle one of the three. */
const LOD = 1;
const PER_ROW = POSE_WIDTH / POSE;

/**
 * @param {Object} given
 * @param {WebGL2RenderingContext} given.gl
 * @param {() => { shapes: any }} given.tools of the live drawing
 */
export function createTurnedShadows({ gl, tools }) {
  const list = [];
  let count = 0;
  let made = null;
  let poses = new Float32Array(POSE_WIDTH * 4);
  let blocks = new Float32Array(768);
  const part = { turn: 0, pitch: 0, roll: 0, x: 0, y: 0, height: 0 };

  function make() {
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.bindVertexArray(null);
    made = { array, buffer, pose: null, rows: 0 };
  }

  const grow = (held, length) => {
    if (length <= held.length) return held;
    const next = new Float32Array(Math.max(length, held.length * 2));
    next.set(held);
    return next;
  };

  /** The poses and the blocks of triangles of those whose shape is here; returns how many blocks. */
  function fill(shapes) {
    let block = 0, pose = 0;
    for (let i = 0; i < count; i++) {
      const { info, x, height, y } = list[i];
      const shape = shapes.find(info.name, 'e');
      if (!shape) continue;
      const size = shapes.size(shape, LOD);
      const rows = Math.ceil((pose + 1) / PER_ROW);
      poses = grow(poses, rows * POSE_WIDTH * 4);
      part.turn = info.face / 4;
      part.height = height;
      const at = pose * POSE * 4;
      poseOf(poses, at, part);
      poses[at + 17] = x;
      poses[at + 18] = y;
      blocks = grow(blocks, (block + size.blocks) * 3);
      for (let k = 0; k < size.blocks; k++, block++) {
        blocks[block * 3] = size.from + k;
        blocks[block * 3 + 1] = pose;
        blocks[block * 3 + 2] = size.points;
      }
      pose++;
    }
    const rows = Math.ceil(pose / PER_ROW);
    if (rows) {
      gl.activeTexture(gl.TEXTURE1);
      if (rows > made.rows) {
        if (made.pose) gl.deleteTexture(made.pose);
        made.rows = rows;
        gl.activeTexture(gl.TEXTURE0);
        made.pose = createTexture(gl, POSE_WIDTH, rows, gl.RGBA32F);
        gl.activeTexture(gl.TEXTURE1);
      }
      gl.bindTexture(gl.TEXTURE_2D, made.pose);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, POSE_WIDTH, rows, gl.RGBA, gl.FLOAT, poses);
    }
    return block;
  }

  return {
    /** A turned ride that is seen in this frame. */
    add(info, x, height, y) {
      const item = (list[count++] ??= { info, x, height, y });
      item.info = info;
      item.x = x;
      item.height = height;
      item.y = y;
    },
    get any() {
      return count > 0;
    },
    /**
     * Lays them into the picture of the shadows. The program `turnedShadow` is in use and was told about the camera; whoever
     * calls forgets what was bound.
     * @param {Record<string, WebGLUniformLocation>} u @param {number} fallX @param {number} fallY tiles for a tile of height
     * @returns {number} how many drawings that took
     */
    draw(u, fallX, fallY) {
      const { shapes } = tools();
      if (!made) make();
      const total = fill(shapes);
      if (!total) return 0;
      const textures = shapes.textures;
      for (const [location, unit, texture] of [[u.uPoints, 0, textures.points], [u.uPose, 1, made.pose], [u.uCorners, 3, textures.corners]]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(location, unit);
      }
      gl.uniform2f(u.uFall, fallX, fallY);
      gl.bindBuffer(gl.ARRAY_BUFFER, made.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, blocks.subarray(0, total * 3), gl.STREAM_DRAW);
      gl.bindVertexArray(made.array);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, BLOCK * 3, total);
      return 1;
    },
    /** The frame is drawn: they are given anew for the next one. */
    clear() {
      count = 0;
    },
    lost() {
      made = null;
    },
    get bytes() {
      return (made?.rows ?? 0) * POSE_WIDTH * 16;
    },
    free() {
      if (!made) return;
      if (made.pose) gl.deleteTexture(made.pose);
      gl.deleteVertexArray(made.array);
      gl.deleteBuffer(made.buffer);
      made = null;
    },
  };
}
