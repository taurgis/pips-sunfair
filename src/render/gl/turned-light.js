/**
 * @file The shadows and the lamps of turned rides. The baked shadows are for the side that is baked, so those of another
 * side are laid flat from the shape (`turnedShadow` in print-shaders.js): what stands still and is large, so in both layers
 * of the shade. A lamp gives its soft light only from a side that sees it (prints.js), not through a roof or a trunk.
 */
import { createTexture } from './device.js';
import { PIECE, piecesOf, posePiece } from './fence.js';
import { createList } from './instances.js';
import { glowOf } from './layers.js';
import { poseOf } from './live-poses.js';
import { POSE, POSE_WIDTH } from './live-shaders.js';
import { BLOCK } from './shapes.js';
import { HOW } from './sprite-shaders.js';

/** The size of the shape that casts: the middle one of the three. */
const LOD = 1;
const PER_ROW = POSE_WIDTH / POSE;

/**
 * @param {Object} given
 * @param {WebGL2RenderingContext} given.gl
 * @param {() => { shapes: any }} given.tools of the live drawing
 */
export function createTurnedLight({ gl, tools }) {
  const list = [];
  let count = 0;
  let made = null;
  let glows = null;
  let block = 0, pose = 0;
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

  /** One shape into the lists: its pose, filled in by `put`, standing at x, y, and its blocks. */
  function lay(shapes, shape, x, y, put) {
    const size = shapes.size(shape, LOD);
    poses = grow(poses, Math.ceil((pose + 1) / PER_ROW) * POSE_WIDTH * 4);
    const at = pose * POSE * 4;
    put(poses, at);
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

  /** The poses and the blocks of triangles of those whose shape is here; returns how many blocks. */
  function fill(shapes) {
    block = 0;
    pose = 0;
    for (let i = 0; i < count; i++) {
      const { info, x, height, y } = list[i];
      const shape = shapes.find(info.name, info.frame ?? 'e');
      if (!shape) continue;
      part.turn = info.face / 4;
      part.height = height;
      lay(shapes, shape, x, y, (into, at) => poseOf(into, at, part));
      // Its fence too: what is left of it in the shape at this size is too thin to cast a line.
      for (const piece of piecesOf(shape.runs ?? [], info.face)) {
        const found = shapes.find(PIECE, piece.name);
        if (found) lay(shapes, found, x, y, (into, at) => posePiece(into, at, piece, height));
      }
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
    /** The soft lights of a turned picture that is seen in this frame: `lamps` as in the park. */
    shine(lamps, x, height, y, how) {
      if (lamps?.length) glowOf((glows ??= createList(gl)).rows, lamps, x, height, y, how);
    },
    /** What stands turned in the park and is in view, and how (`HOW` in sprite-shaders.js): `info` of the way it lies. */
    cast(info, x, height, y, how) {
      if (info.cast !== -2 || how & (HOW.noShadow | HOW.sheer)) return;
      const item = (list[count++] ??= { info, x, height, y });
      item.info = info;
      item.x = x;
      item.height = height;
      item.y = y;
    },
    /** Whether something is to be cast. */
    get any() {
      return count > 0;
    },
    /**
     * Lays the shadows into the picture of the shadows. The program `turnedShadow` is in use and was told about the camera; whoever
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
    /** The soft lights of their lamps, with the program `glow` in use. @returns {number} how many drawings */
    lights() {
      if (!glows?.rows.count) return 0;
      glows.send();
      glows.draw();
      return 1;
    },
    /** The frame is drawn: they are given anew for the next one. */
    clear() {
      count = 0;
      glows?.rows.clear();
    },
    lost() {
      made = null;
      glows = null;
    },
    get bytes() {
      return (made?.rows ?? 0) * POSE_WIDTH * 16 + (glows?.bytes ?? 0);
    },
    free() {
      glows?.free();
      glows = null;
      if (!made) return;
      if (made.pose) gl.deleteTexture(made.pose);
      gl.deleteVertexArray(made.array);
      gl.deleteBuffer(made.buffer);
      made = null;
    },
  };
}
