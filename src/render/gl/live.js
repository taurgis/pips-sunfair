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
import { packCells } from './live-cells.js';
import { BALL, createCull } from './live-cull.js';
import { createLiveList, findShapes, PARTS, standIn } from './live-list.js';
import { codePixels, poseOf } from './live-poses.js';
import { POSE, POSE_WIDTH } from './live-shaders.js';
import { BLOCK, createShapes } from './shapes.js';
import { HOW } from './sprite-shaders.js';

/** Parts smaller than this, in tiles, stand on whole pixels. */
const SMALL = 1;
/** How far the depth must jump for a line inside, in steps of the depth byte, for each size; none at the smallest. */
const INSIDE = [4, 7, 0];
const EYE = PALETTE.indexOf('#173f45');
/** Numbers of one ride on the graphics chip: its cell, where it stands, and its middle and first pose. */
const RIDE = 11;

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
  const list = createLiveList();
  const cull = createCull();
  const { rides, parts } = list;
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
    const h = Math.min(made.side, Math.ceil(height / 128) * 128);
    const now = made.small;
    if (now && now.width >= width && now.height >= h && now.width <= width * 2 && now.height <= h * 2 + 128) return;
    made.big?.free();
    made.small?.free();
    made.big = createTarget(gl, width * 2, h * 2, { depth: 16 });
    made.small = createTarget(gl, width, h);
  }

  const room = (held, length) => {
    if (length <= held.length) return held;
    let size = held.length;
    while (size < length) size *= 2;
    const next = new Float32Array(size);
    next.set(held);
    return next;
  };

  /** Puts into `box` where the parts of a ride reach, from its middle, in pixels as drawn; false while no shape is here. */
  function reach(ride, scale) {
    box.fill(Infinity, 0, 2).fill(-Infinity, 2);
    let any = false;
    poses = room(poses, (ride.from + ride.count) * POSE * 4);
    for (let i = 0; i < ride.count; i++) {
      const part = parts[ride.from + i];
      findShapes(part, shapes);
      const at = (ride.from + i) * POSE * 4;
      poseOf(poses, at, part);
      if (!part.shape) continue;
      any = true;
      const { 0: a, 1: b, 2: c } = part.shape.centre; // not as a list: that makes something each time
      const x = poses[at] * a + poses[at + 1] * b + poses[at + 2] * c + poses[at + 3];
      const h = poses[at + 4] * a + poses[at + 5] * b + poses[at + 6] * c + poses[at + 7];
      const z = poses[at + 8] * a + poses[at + 9] * b + poses[at + 10] * c + poses[at + 11];
      const sx = (x - z) * 32 * scale;
      const sy = ((x + z) * 16 - h * HEIGHT_PX) * scale;
      const r = part.shape.radius * BALL * scale;
      box[0] = Math.min(box[0], sx - r);
      box[1] = Math.min(box[1], sy - r);
      box[2] = Math.max(box[2], sx + r);
      box[3] = Math.max(box[3], sy + r);
    }
    return any;
  }

  /** The light of a ride in the evening: low over the lowest of what moves, so the ground before it gets as much as behind. */
  function warm(ride, scale) {
    let low = parts[ride.from].height;
    for (let i = 1; i < ride.count; i++) low = Math.min(low, parts[ride.from + i].height);
    const height = Math.max(0, low) + 0.4;
    const across = (box[0] + box[2]) / 2 / (64 * scale);
    const wide = ((box[2] - box[0]) * 0.58) / (32 * scale);
    const up = -box[1] - height * HEIGHT_PX * scale;
    const tall = Math.max(wide * 0.75, (up * 1.05) / (32 * scale));
    made.glow.rows.add(ride.x + across, height, ride.y - across, wide, 0.9, tall, 0);
  }

  /** The rides in view, each with its cell of the small picture, row after row. Returns the size that is needed. */
  function arrange(out) {
    placed.length = 0;
    const { side } = made;
    const middleX = out.left + out.width / 2, middleY = out.top + out.height / 2;
    for (let n = 0; n < list.count; n++) {
      const ride = rides[n];
      if (!reach(ride, out.scale)) continue;
      // What is not a ride has no lamps of its own (the secrets).
      if (!(ride.how & HOW.unlit)) warm(ride, out.scale);
      const originX = Math.floor((ride.x - ride.y) * 32 * out.scale + 0.5);
      const originY = Math.floor((ride.x + ride.y) * 16 * out.scale + 0.5);
      const x0 = Math.floor(box[0]) - 2, y0 = Math.floor(box[1]) - 2;
      const w = Math.min(side, Math.ceil(box[2]) + 2 - x0), h = Math.min(side, Math.ceil(box[3]) + 2 - y0);
      if (originX + x0 > out.left + out.width || originX + x0 + w < out.left
        || originY + y0 > out.top + out.height || originY + y0 + h < out.top) continue;
      const cell = (cells[placed.length] ??= { ride, originX: 0, originY: 0, x0: 0, y0: 0, w: 0, h: 0, x: 0, y: 0, far: 0 });
      cell.ride = ride;
      cell.originX = originX;
      cell.originY = originY;
      cell.x0 = x0;
      cell.y0 = y0;
      cell.w = w;
      cell.h = h;
      cell.far = (originX + x0 + w / 2 - middleX) ** 2 + (originY + y0 + h / 2 - middleY) ** 2;
      placed.push(cell);
    }
    return packCells(placed, side);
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

  /** One instance for each block of a shape at one of its sizes, into `into` from `at`; returns where it ends. */
  function instance(into, at, size, pose) {
    for (let k = 0; k < size.blocks; k++, at++) {
      into[at * 3] = size.from + k;
      into[at * 3 + 1] = pose;
      into[at * 3 + 2] = size.points;
    }
    return at;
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
        packed[at + 12] = ax + shifts[on];
        packed[at + 13] = ay + shifts[on + 1];
        packed[at + 14] = scale;
        packed[at + 15] = i;
        packed[at + 16] = part.paint;
        packed[at + 17] = ride.x;
        packed[at + 18] = ride.y;
        packed[at + 19] = piece(ride, i);
        if (!part.shape) continue;
        // Each size of picture has its size of shape (tools/bake/shapes.mjs). A shadow needs only the coarsest.
        const cast = standIn(part), seen = level === 2 ? cast : part.shape;
        const size = seen && shapes.size(seen, level);
        const sent = size && cull.seen(poses, (ride.from + i) * POSE * 4, seen, cell.originX, cell.originY);
        if (sent) blocks = room(blocks, (block + size.blocks) * 3);
        if (sent) block = instance(blocks, block, size, pose);
        if (!cast || ride.how & HOW.noShadow) continue;
        const flatSize = shapes.size(cast, 2);
        if (!cull.casts(poses, (ride.from + i) * POSE * 4, cast, cell.originX, cell.originY)) continue;
        flat = room(flat, (shadow + flatSize.blocks) * 3);
        shadow = instance(flat, shadow, flatSize, pose);
      }
      quads = room(quads, (quad + 1) * RIDE);
      const q = quad++ * RIDE;
      quads[q] = cell.x;
      quads[q + 1] = cell.y;
      quads[q + 2] = cell.w;
      quads[q + 3] = cell.h;
      quads[q + 4] = cell.originX;
      quads[q + 5] = cell.originY;
      quads[q + 6] = ride.x + ride.y;
      quads[q + 7] = ride.how;
      quads[q + 8] = ax;
      quads[q + 9] = ay;
      quads[q + 10] = first;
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

  /** The points of the shapes and the numbers of their corners, for a program that draws them. */
  function bindShapes(u) {
    const textures = shapes.textures;
    binder.bindTo(u.uPoints, 0, textures.points);
    binder.bindTo(u.uCorners, 3, textures.corners);
  }

  /**
   * Draws the small picture for the camera of this frame. Leaves the framebuffer, the viewport and the depth test changed.
   * @param {{ scale: number, level: number, left: number, top: number, width: number, height: number }} out
   * @param {number} [fallX] where shadows fall, as `shadows` takes it @param {number} [fallY]
   * @returns {number} how many drawings that took
   */
  function prepare(out, fallX = 0, fallY = 0) {
    drawn.quad = 0;
    drawn.shadow = 0;
    made.glow.rows.clear();
    if (!list.count) return 0;
    const { width, height } = arrange(out);
    made.glow.send();
    if (!placed.length) return 0;
    cull.frame(out, fallX, fallY);
    const filled = fill(out.scale, out.level);
    sized(width, height);
    sendPoses(filled.pose);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.triangles.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, blocks.subarray(0, filled.block * 3), gl.STREAM_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.shadows.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, flat.subarray(0, filled.shadow * 3), gl.STREAM_DRAW);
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
    bindShapes(u);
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
    // Only where the cells lie: the rest is never read.
    gl.viewport(0, 0, width, height);
    ({ program, u } = programs.liveResolve);
    gl.useProgram(program);
    binder.bindTo(u.uBig, 0, big.texture);
    gl.uniform1i(u.uEye, EYE);
    gl.bindVertexArray(made.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return 2;
  }

  return {
    add: list.add,
    prepare,
    /** What prints.js and turned-shadows.js draw with as well: the shapes, and the light codes and inks. */
    tools: () => ({ shapes, code: made.code, ink: made.ink }),
    /** Whether there is a picture to put into the park. */
    get pictured() {
      return drawn.quad > 0;
    },
    /** The light of the rides into the picture of the lamp light. The program `glow` is in use. @returns {number} drawings */
    lights: () => (made.glow.draw() ? 1 : 0),
    /**
     * Lays the parts flat into the picture of the shadows. The program `liveShadow` is in use and was told about the camera.
     * @param {Record<string, WebGLUniformLocation>} u @param {number} x @param {number} y tiles for a tile of height
     * @returns {number} how many drawings that took
     */
    shadows(u, x, y) {
      if (!drawn.shadow) return 0;
      binder.forget();
      bindShapes(u);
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
      list.clear();
    },
    /**
     * A set was loaded: notes where its shapes lie and brings those of its live models before they are drawn.
     * @param {string[]} models @param {Parameters<ReturnType<typeof createShapes>['register']>[0]} where
     */
    headOf: (model, name) => shapes.head(model, name),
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
      made.glow.free();
      gl.deleteVertexArray(made.empty);
      made = null;
    },
  };
}
