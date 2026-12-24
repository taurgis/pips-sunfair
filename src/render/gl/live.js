/**
 * @file What moves on the rides, drawn from the shapes of its parts (`Painter.live`, docs/architecture.md section 4). All
 * parts of all rides in view go in one drawing into a small picture of their own, four samples become one pixel, and then
 * each ride is put into the park as one picture. That small picture holds until it is drawn again.
 */
import { PALETTE } from '../../shared/palette.js';
import { HEIGHT_PX } from '../../shared/iso.js';
import { createBinder, createTarget, createTexture } from './device.js';
import { inkNumbers } from './ink.js';
import { createLiveBuffers } from './live-buffers.js';
import { codePixels, poseOf } from './live-poses.js';
import { POSE, POSE_WIDTH } from './live-shaders.js';
import { BLOCK, createShapes } from './shapes.js';
import { HOW } from './sprite-shaders.js';

/** A tile, seen in any direction: so many large pixels. */
const PER_TILE = Math.hypot(32, HEIGHT_PX, 32) / Math.SQRT2;
/** Parts smaller than this, in tiles, stand on whole pixels. */
const SMALL = 1;
/** The small picture is 512 or 1024 wide and at most so high; a ride has at most so many parts. */
const HIGHEST = 1024;
const PARTS = 254;
/** How far the depth must jump for a line inside, in steps of the depth byte, for each size; none at the smallest. */
const INSIDE = [4, 7, 0];
const EYE = PALETTE.indexOf('#173f45');
/** Numbers of one ride on the graphics chip: its cell, where it stands, and its middle and first pose. */
const RIDE = 11;

const newPart = () => ({ model: '', frame: '', x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, paint: 0, on: -1, joins: -1, shape: null });

/**
 * @param {Object} given
 * @param {WebGL2RenderingContext} given.gl
 * @param {Record<string, { program: WebGLProgram, u: Record<string, WebGLUniformLocation> }>} given.programs
 * @param {Parameters<typeof createShapes>[1]} given.source
 */
export function createLive({ gl, programs, source }) {
  const codes = codePixels();
  const inks = inkNumbers();
  const shapes = createShapes(gl, source);
  const binder = createBinder(gl);
  /** The rides that were given for this frame, and their parts; all used again in the next. */
  const rides = [];
  const parts = [];
  let rideCount = 0;
  let partCount = 0;
  /** The matrix of every part that was given, and then the poses of those that are drawn. */
  let poses = new Float32Array(POSE_WIDTH * 4 * 2);
  let packed = new Float32Array(POSE_WIDTH * 4 * 2);
  /** How far each part of one ride moves to stand on whole pixels. */
  const shifts = new Float32Array(PARTS * 2);
  /** One for each ride: its cell of the small picture and where that stands. */
  const cells = [];
  const placed = [];
  const box = new Float32Array(4);
  let blocks = new Float32Array(2048);
  let flat = new Float32Array(2048);
  let quads = new Float32Array(32 * RIDE);
  let made = null;

  const make = () => {
    made = createLiveBuffers(gl, codes, inks, RIDE);
  };
  make();

  /** The small picture and the one of its samples, as large as the rides of this frame need. */
  function sized(width, height) {
    const h = Math.min(HIGHEST, Math.ceil(height / 128) * 128);
    const now = made.small;
    if (now && now.width >= width && now.height >= h && now.width <= width * 2 && now.height <= h * 2 + 128) return;
    made.big?.free();
    made.small?.free();
    made.big = createTarget(gl, width * 2, h * 2, { depth: 16 });
    made.small = createTarget(gl, width, h);
  }

  /** What `Painter.live` gives: kept until the frame is drawn, because the caller uses its list again. */
  function add(x, y, how, paint, list, count) {
    const ride = (rides[rideCount] ??= { x: 0, y: 0, how: 0, paint: 0, from: 0, count: 0, seen: [] });
    Object.assign(ride, { x, y, how, paint, from: partCount, count: 0 });
    const seen = ride.seen;
    seen.length = 0;
    for (let i = 0; i < count && ride.count < PARTS; i++) {
      const given = list[i];
      seen.push(-1);
      if (!given.live) continue;
      const part = (parts[partCount] ??= newPart());
      const { pitch = 0, roll = 0, paint: row = paint, on = -1, joins = -1 } = given;
      Object.assign(part, given, { pitch, roll, paint: row, on, joins });
      seen[i] = ride.count++;
      partCount++;
    }
    for (let k = ride.from; k < partCount; k++) {
      const part = parts[k];
      part.on = seen[part.on] ?? -1;
      part.joins = seen[part.joins] ?? -1;
    }
    if (ride.count) rideCount++;
    else partCount = ride.from;
  }

  const room = (list, length) => {
    if (length <= list.length) return list;
    let size = list.length;
    while (size < length) size *= 2;
    const next = new Float32Array(size);
    next.set(list);
    return next;
  };

  /** Puts into `box` where the parts of a ride reach, from its middle, in pixels as drawn; false while no shape is here. */
  function reach(ride, scale) {
    box.set([Infinity, Infinity, -Infinity, -Infinity]);
    let any = false;
    poses = room(poses, (ride.from + ride.count) * POSE * 4);
    for (let i = 0; i < ride.count; i++) {
      const part = parts[ride.from + i];
      part.shape = shapes.find(part.model, part.frame);
      const at = (ride.from + i) * POSE * 4;
      poseOf(poses, at, part);
      if (!part.shape) continue;
      any = true;
      const [a, b, c] = part.shape.centre;
      const x = poses[at] * a + poses[at + 1] * b + poses[at + 2] * c + poses[at + 3];
      const h = poses[at + 4] * a + poses[at + 5] * b + poses[at + 6] * c + poses[at + 7];
      const z = poses[at + 8] * a + poses[at + 9] * b + poses[at + 10] * c + poses[at + 11];
      const sx = (x - z) * 32 * scale;
      const sy = ((x + z) * 16 - h * HEIGHT_PX) * scale;
      const r = part.shape.radius * PER_TILE * scale;
      box[0] = Math.min(box[0], sx - r);
      box[1] = Math.min(box[1], sy - r);
      box[2] = Math.max(box[2], sx + r);
      box[3] = Math.max(box[3], sy + r);
    }
    return any;
  }

  /** The rides in view, each with its cell of the small picture, row after row. Returns the size that is needed. */
  function arrange(out) {
    placed.length = 0;
    let width = 512;
    for (let n = 0; n < rideCount; n++) {
      const ride = rides[n];
      if (!reach(ride, out.scale)) continue;
      const originX = Math.floor((ride.x - ride.y) * 32 * out.scale + 0.5);
      const originY = Math.floor((ride.x + ride.y) * 16 * out.scale + 0.5);
      const x0 = Math.floor(box[0]) - 2, y0 = Math.floor(box[1]) - 2;
      const w = Math.min(1024, Math.ceil(box[2]) + 2 - x0), h = Math.min(HIGHEST, Math.ceil(box[3]) + 2 - y0);
      if (originX + x0 > out.left + out.width || originX + x0 + w < out.left
        || originY + y0 > out.top + out.height || originY + y0 + h < out.top) continue;
      if (w > width) width = 1024;
      const cell = (cells[placed.length] ??= { ride, originX: 0, originY: 0, x0: 0, y0: 0, w: 0, h: 0, x: 0, y: 0 });
      Object.assign(cell, { ride, originX, originY, x0, y0, w, h });
      placed.push(cell);
    }
    let x = 0, y = 0, row = 0, fit = 0;
    for (const cell of placed) {
      if (x + cell.w > width) [x, y, row] = [0, y + row, 0];
      if (y + cell.h > HIGHEST) break;
      cell.x = x;
      cell.y = y;
      x += cell.w;
      row = Math.max(row, cell.h);
      fit++;
    }
    placed.length = fit;
    return { width, height: y + row };
  }

  /** Small parts stand on whole pixels of the drawn picture, and whoever sits on one moves with it. */
  function snap(ride, scale) {
    for (let i = 0; i < ride.count; i++) {
      const part = parts[ride.from + i];
      const small = part.shape && part.shape.radius < SMALL;
      const sx = (part.x - part.y) * 32 * scale;
      const sy = ((part.x + part.y) * 16 - part.height * HEIGHT_PX) * scale;
      shifts[i * 2] = small ? Math.floor(sx + 0.5) - sx : 0;
      shifts[i * 2 + 1] = small ? Math.floor(sy + 0.5) - sy : 0;
    }
  }

  /** One instance for each block of a shape at this size, into `list` from `at`; returns the list and where it ends. */
  function instance(list, at, shape, lod, pose) {
    const size = shapes.size(shape, lod);
    const next = room(list, (at + size.blocks) * 2);
    for (let k = 0; k < size.blocks; k++, at++) {
      next[at * 2] = size.from + k;
      next[at * 2 + 1] = pose;
    }
    return { next, at };
  }

  /** The part that one and all that it is a piece with are named after: no ink line where they meet. */
  function piece(ride, i) {
    let first = i;
    for (let hop = 0; hop < 4 && parts[ride.from + first].joins >= 0; hop++) first = parts[ride.from + first].joins;
    return first;
  }

  /** The poses of the placed rides, one instance for each block of triangles, and one for each ride. */
  function fill(scale, level) {
    let pose = 0, block = 0, shadow = 0, quad = 0;
    for (const cell of placed) {
      const ride = cell.ride;
      const ax = cell.x - cell.x0, ay = cell.y - cell.y0;
      const first = pose;
      snap(ride, scale);
      packed = room(packed, (pose + ride.count) * POSE * 4);
      for (let i = 0; i < ride.count; i++, pose++) {
        const part = parts[ride.from + i];
        const at = pose * POSE * 4;
        const on = (part.on >= 0 ? part.on : i) * 2;
        for (let k = 0; k < 12; k++) packed[at + k] = poses[(ride.from + i) * POSE * 4 + k];
        packed.set([ax + shifts[on], ay + shifts[on + 1], scale, i, part.paint, ride.x, ride.y, piece(ride, i)], at + 12);
        if (!part.shape) continue;
        // Each size of picture has its size of shape; how many triangles that is, is the model's to keep (tools/bake/shapes.mjs).
        ({ next: blocks, at: block } = instance(blocks, block, part.shape, level, pose));
        // A shadow needs only the coarsest.
        if (!(ride.how & HOW.noShadow)) ({ next: flat, at: shadow } = instance(flat, shadow, part.shape, 2, pose));
      }
      quads = room(quads, (quad + 1) * RIDE);
      quads.set([cell.x, cell.y, cell.w, cell.h, cell.originX, cell.originY, ride.x + ride.y, ride.how, ax, ay, first], quad++ * RIDE);
    }
    return { pose, block, shadow, quad };
  }

  function sendPoses(count) {
    const rows = Math.max(1, Math.ceil((count * POSE) / POSE_WIDTH));
    gl.activeTexture(gl.TEXTURE0);
    if (rows > made.poseRows) {
      if (made.pose) gl.deleteTexture(made.pose);
      made.poseRows = rows * 2;
      made.pose = createTexture(gl, POSE_WIDTH, made.poseRows, gl.RGBA32F);
    } else gl.bindTexture(gl.TEXTURE_2D, made.pose);
    packed = room(packed, rows * POSE_WIDTH * 4);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, POSE_WIDTH, rows, gl.RGBA, gl.FLOAT, packed);
  }

  let drawn = { quad: 0, shadow: 0, level: 0 };

  /**
   * Draws the small picture for the camera of this frame. Leaves the framebuffer, the viewport and the depth test changed.
   * @param {{ scale: number, level: number, left: number, top: number, width: number, height: number }} out
   * @returns {number} how many drawings that took
   */
  function prepare(out) {
    drawn.quad = 0;
    drawn.shadow = 0;
    if (!rideCount) return 0;
    const { width, height } = arrange(out);
    if (!placed.length) return 0;
    const filled = fill(out.scale, out.level);
    sized(width, height);
    sendPoses(filled.pose);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.triangles.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, blocks.subarray(0, filled.block * 2), gl.STREAM_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.shadows.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, flat.subarray(0, filled.shadow * 2), gl.STREAM_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.pictures.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, quads.subarray(0, filled.quad * RIDE), gl.STREAM_DRAW);
    drawn = { quad: filled.quad, shadow: filled.shadow, level: out.level };
    binder.forget();

    const { big, small } = made;
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, big.frame);
    gl.viewport(0, 0, big.width, big.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(gl.CW);
    let { program, u } = programs.liveTriangles;
    gl.useProgram(program);
    binder.bindTo(u.uVert, 0, shapes.texture);
    binder.bindTo(u.uPose, 1, made.pose);
    binder.bindTo(u.uCode, 2, made.code);
    // The small picture is as large as its texture: a cell is found by its place from the top.
    gl.uniform2f(u.uSize, small.width, small.height);
    gl.bindVertexArray(made.triangles.array);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, BLOCK * 3, filled.block);
    gl.disable(gl.CULL_FACE);
    gl.frontFace(gl.CCW);

    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, small.frame);
    gl.viewport(0, 0, small.width, small.height);
    ({ program, u } = programs.liveResolve);
    gl.useProgram(program);
    binder.bindTo(u.uBig, 0, big.texture);
    gl.uniform1i(u.uEye, EYE);
    gl.bindVertexArray(made.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return 2;
  }

  return {
    add,
    prepare,
    /** Whether there is a picture to put into the park. */
    get pictured() {
      return drawn.quad > 0;
    },
    /**
     * Lays the parts flat into the picture of the shadows. The program `liveShadow` is in use and was told about the camera.
     * @param {Record<string, WebGLUniformLocation>} u @param {number} x @param {number} y tiles for a tile of height
     * @returns {number} how many drawings that took
     */
    shadows(u, x, y) {
      if (!drawn.shadow) return 0;
      binder.forget();
      binder.bindTo(u.uVert, 0, shapes.texture);
      binder.bindTo(u.uPose, 1, made.pose);
      gl.uniform2f(u.uFall, x, y);
      gl.bindVertexArray(made.shadows.array);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, BLOCK * 3, drawn.shadow);
      return 1;
    },
    /**
     * Puts the rides into the park. The program `livePicture` is in use and was told about the camera and the light.
     * @param {Record<string, WebGLUniformLocation>} u @param {{ shade: WebGLTexture, palette: WebGLTexture, light: WebGLTexture }} textures
     */
    draw(u, { shade, palette, light }) {
      binder.forget();
      binder.bindTo(u.uSmall, 0, made.small.texture);
      binder.bindTo(u.uPose, 1, made.pose);
      binder.bindTo(u.uInk, 2, made.ink);
      binder.bindTo(u.uShade, 3, shade);
      binder.bindTo(u.uPalette, 4, palette);
      binder.bindTo(u.uLight, 5, light);
      gl.uniform1f(u.uStep, INSIDE[drawn.level]);
      gl.bindVertexArray(made.pictures.array);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, drawn.quad);
    },
    /** What was given is forgotten after each frame, as what was put. */
    clear() {
      rideCount = 0;
      partCount = 0;
    },
    /**
     * A set was loaded: notes where its shapes lie and brings those of its live models before they are drawn.
     * @param {string[]} models @param {Parameters<ReturnType<typeof createShapes>['register']>[0]} where
     */
    load(models, where) {
      shapes.register(where);
      return Promise.all(models.map((model) => shapes.request(model)));
    },
    get bytes() {
      if (!made) return 0;
      return shapes.bytes + (made.big?.bytes ?? 0) + (made.small?.bytes ?? 0) + made.poseRows * POSE_WIDTH * 16 + 4096 + 1024;
    },
    /** After the graphics context came back. */
    restore() {
      drawn.quad = 0;
      make();
      shapes.restore();
    },
    free() {
      shapes.free();
      made.big?.free();
      made.small?.free();
      for (const texture of [made.code, made.ink, made.pose]) if (texture) gl.deleteTexture(texture);
      for (const { array, buffer } of [made.triangles, made.shadows, made.pictures]) {
        gl.deleteVertexArray(array);
        gl.deleteBuffer(buffer);
      }
      gl.deleteVertexArray(made.empty);
      made = null;
    },
  };
}
