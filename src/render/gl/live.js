/**
 * @file What moves on the rides, drawn from the shapes of its parts (`Painter.live`, docs/architecture.md section 4). All
 * parts of all rides in view go in one drawing into a small picture of their own, four samples become one pixel, and then
 * each ride is put into the park as one picture. That small picture holds until it is drawn again.
 */
import { PALETTE } from '../../shared/palette.js';
import { HEIGHT_PX } from '../../shared/iso.js';
import { createBinder, createTexture } from './device.js';
import { inkNumbers } from './ink.js';
import { createLiveBuffers, freeBuffers, sendList, sizeBuffers } from './live-buffers.js';
import { copyCell, instance, layCells, piece, room } from './live-cells.js';
import { createLiveList, PARTS } from './live-list.js';
import { codePixels, poseOf, seenPose } from './live-poses.js';
import { POSE, POSE_WIDTH } from './live-shaders.js';
import { BLOCK, createShapes } from './shapes.js';
import { HOW } from './sprite-shaders.js';

/** A tile, seen in any direction: so many large pixels, across as much as up and down. */
const PER_TILE = 32 * Math.SQRT2;
/** Parts smaller than this, in tiles, stand on whole pixels. */
const SMALL = 1;
/** The small picture is 512 or 1024 wide and at most so high. */
const HIGHEST = 1024;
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
 * @param {any} given.view
 */
export function createLive({ gl, programs, source, view }) {
  const codes = codePixels();
  const inks = inkNumbers();
  const shapes = createShapes(gl, source);
  const binder = createBinder(gl);
  const given = createLiveList();
  const single = createLiveList();
  let list = given;
  let { rides, parts } = list;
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
  let missed = 0; // how many did not fit in the last frame
  let shown = null; // the small picture of this frame

  const make = () => {
    made = createLiveBuffers(gl, codes, inks, RIDE);
  };
  make();

  /** Puts into `box` where the parts of a ride reach, from its middle, in pixels as drawn; false while no shape is here. */
  function reach(ride, scale) {
    box.fill(Infinity, 0, 2).fill(-Infinity, 2);
    let any = false;
    poses = room(poses, (ride.from + ride.count) * POSE * 4);
    for (let i = 0; i < ride.count; i++) {
      const part = parts[ride.from + i];
      part.shape ??= shapes.find(part.model, part.frame);
      const at = (ride.from + i) * POSE * 4;
      poseOf(poses, at, part, (ride.how & HOW.mirror) !== 0);
      if (view.turned.quarters) seenPose(poses, at, view.turned.cos, view.turned.sin);
      if (!part.shape) continue;
      any = true;
      const { 0: a, 1: b, 2: c } = part.shape.centre; // not as a list: that makes something each time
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

  /** So much of the small picture the rides that move take in this frame, in pixels. */
  function taken(scale) {
    let sum = 0;
    for (let n = 0; n < given.count; n++) if (reach(given.rides[n], scale)) sum += (box[2] - box[0] + 4) * (box[3] - box[1] + 4);
    return sum;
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
    const [sx, sy] = view.seen(ride.x, ride.y);
    const [x, y] = view.back(sx + across, sy - across);
    made.glow.rows.add(x, height, y, wide, 0.9, tall, 0);
  }

  /** The rides in view, each with its cell of the small picture, row after row. Returns the size that is needed. */
  function arrange(out) {
    placed.length = 0;
    let width = 512;
    for (let n = 0; n < list.count; n++) {
      const ride = rides[n];
      if (!reach(ride, out.scale)) continue;
      if (list === single) shapes.reach(parts[ride.from].shape, view.turned.cos, view.turned.sin).forEach((v, k) => { box[k] = v * out.scale; });
      if (!(ride.how & HOW.built)) warm(ride, out.scale);
      const [seenX, seenY] = view.seen(ride.x, ride.y);
      const originX = Math.floor((seenX - seenY) * 32 * out.scale + 0.5);
      const originY = Math.floor((seenX + seenY) * 16 * out.scale + 0.5);
      const x0 = Math.floor(box[0]) - 2, y0 = Math.floor(box[1]) - 2;
      const w = Math.min(1024, Math.ceil(box[2]) + 2 - x0), h = Math.min(HIGHEST, Math.ceil(box[3]) + 2 - y0);
      if (originX + x0 > out.left + out.width || originX + x0 + w < out.left
        || originY + y0 > out.top + out.height || originY + y0 + h < out.top) continue;
      if (w > width) width = 1024;
      const cell = (cells[placed.length] ??= { ride, originX: 0, originY: 0, x0: 0, y0: 0, w: 0, h: 0, x: 0, y: 0 });
      cell.ride = ride;
      cell.originX = originX;
      cell.originY = originY;
      cell.x0 = x0;
      cell.y0 = y0;
      cell.w = w;
      cell.h = h;
      placed.push(cell);
    }
    const laid = layCells(placed, width, HIGHEST, Boolean(view.turned.quarters % 1));
    missed = laid.missed;
    return laid;
  }

  /** Small parts stand on whole pixels of the drawn picture, and whoever sits on one moves with it. */
  function snap(ride, scale) {
    for (let i = 0; i < ride.count; i++) {
      const part = parts[ride.from + i];
      const small = part.shape && part.shape.radius < SMALL;
      const at = (ride.from + i) * POSE * 4;
      const sx = (poses[at + 3] - poses[at + 11]) * 32 * scale;
      const sy = ((poses[at + 3] + poses[at + 11]) * 16 - part.height * HEIGHT_PX) * scale;
      shifts[i * 2] = small ? Math.floor(sx + 0.5) - sx : 0;
      shifts[i * 2 + 1] = small ? Math.floor(sy + 0.5) - sy : 0;
    }
  }

  /** The poses of the placed rides, one instance for each block of triangles, and one for each ride. */
  function fill(scale, level) {
    let pose = 0, block = 0, shadow = 0, quad = 0;
    for (const cell of placed) {
      const ride = cell.ride;
      const ax = cell.x - cell.x0, ay = cell.y - cell.y0;
      const first = pose;
      const [seenX, seenY] = view.seen(ride.x, ride.y);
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
        packed[at + 17] = seenX;
        packed[at + 18] = seenY;
        packed[at + 19] = piece(parts, ride.from, i);
        if (!part.shape) continue;
        // Each size of picture has its size of shape; how many triangles that is, is the model's to keep (tools/bake/shapes.mjs).
        const size = shapes.size(part.shape, level);
        blocks = room(blocks, (block + size.blocks) * 3);
        block = instance(blocks, block, size, pose);
        // A shadow needs only the coarsest.
        if (ride.how & HOW.noShadow) continue;
        const flatSize = shapes.size(part.shape, 2);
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
      quads[q + 6] = seenX + seenY;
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
   * @returns {number} how many drawings that took
   */
  function prepare(out) {
    drawn.quad = 0;
    drawn.shadow = 0;
    made.glow.rows.clear();
    if (!list.count) return 0;
    const { width, height } = arrange(out);
    made.glow.send();
    if (!placed.length) return 0;
    const filled = fill(out.scale, out.level);
    const turning = Boolean(view.turned.quarters % 1) && list !== single;
    const small = sizeBuffers(gl, made, width, height, turning, list === single);
    shown = small;
    sendPoses(filled.pose);
    sendList(gl, made.triangles, blocks.subarray(0, filled.block * 3));
    sendList(gl, made.shadows, flat.subarray(0, filled.shadow * 3));
    sendList(gl, made.pictures, quads.subarray(0, filled.quad * RIDE));
    drawn = { quad: filled.quad, shadow: filled.shadow, level: out.level };
    binder.forget();

    const big = turning ? small : made.big;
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
    if (big === small) return 1;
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
    add: given.add,
    get missed() { return missed; },
    taken,
    /** The room that a shape takes. */
    takes(model, scale) {
      const shape = shapes.find(model, 'e');
      return shape ? (2 * shape.radius * PER_TILE * scale + 4) ** 2 : 0;
    },
    /**
     * Draws one shape as it is seen from another side onto a page (prints.js).
     * @param {string} model @param {number} side @param {number} level
     * @param {(w: number, h: number) => { page: any, x: number, y: number }} place
     */
    print(model, side, level, place) {
      if (!shapes.find(model, 'e')) return null;
      const { quarters } = view.turned;
      list = single;
      ({ rides, parts } = list);
      view.turn(side);
      list.add(0, 0, HOW.noShadow | HOW.built, 0, [{ model, frame: 'e', x: 0, y: 0, height: 0, turn: 0, live: true }], 1);
      prepare({ scale: 1 / (1 << level), level, left: -1e5, top: -1e5, width: 2e5, height: 2e5 });
      let cut = null;
      const [cell] = placed;
      if (cell) {
        const to = place(cell.w, cell.h);
        if (!to) console.warn(`no room for ${model}`, cell.w, cell.h);
        copyCell({ gl, binder, made, ...programs.print }, cell, to, INSIDE[level]);
        cut = { x: to.x, y: to.y, w: cell.w, h: cell.h, ax: -cell.x0, ay: -cell.y0, page: to.page };
      }
      list.clear();
      list = given;
      ({ rides, parts } = list);
      view.turn(quarters);
      drawn.quad = drawn.shadow = 0;
      return cut;
    },
    prepare,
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
      binder.bindTo(u.uSmall, 0, shown.texture);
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
      given.clear();
    },
    headOf: (model, name) => shapes.head(model, name),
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
      return shapes.bytes + (made.one?.bytes ?? 0) + (made.big?.bytes ?? 0) + (made.small?.bytes ?? 0) + made.poseRows * POSE_WIDTH * 16 + 4096 + 1024;
    },
    /** After the graphics context came back. */
    restore() {
      drawn.quad = 0;
      make();
      shapes.restore();
    },
    free() {
      shapes.free();
      freeBuffers(gl, made);
      made = null;
    },
  };
}
