/**
 * @file Pictures of what is built as it looks the other three ways (docs/view.md), made on the device from the shapes that
 * are there for moving parts: nothing more is downloaded. They hold the same numbers as a baked picture, so sun, lamps,
 * snow, ink and who stands before whom need nothing new. Only what is seen is made, in the size that is drawn, a few in a
 * frame, onto pages of shelves; when they are full, the page seen longest ago is emptied.
 */
import { PALETTE } from '../../shared/palette.js';
import { createBinder, createTarget, createTexture } from './device.js';
import { PIECE, piecesOf, posePiece } from './fence.js';
import { POSE, POSE_WIDTH } from './live-shaders.js';
import { FLOOR, STANDING } from './print-shaders.js';
import { BLOCK } from './shapes.js';

const WIDE = 1024;
/** The height of a page for each size. */
const HIGH = [1024, 512, 512];
/** At most this many bytes of pages (docs/architecture.md section 8). */
const BUDGET = 8 * 1024 * 1024;
/** Pictures made in one frame at most. */
const MOST = 4;
/** After so many frames without one, the picture of the samples is given back. */
const IDLE = 90;
/** How far the depth must jump for a line inside, as in the bake; none at the smallest size. */
const INSIDE = [4, 7, 0];
const EYE = PALETTE.indexOf('#173f45');
const PER_ROW = POSE_WIDTH / POSE;

/**
 * @param {Object} given
 * @param {WebGL2RenderingContext} given.gl
 * @param {Record<string, { program: WebGLProgram, u: Record<string, WebGLUniformLocation> }>} given.programs
 * @param {any} given.sheets from createSheets
 * @param {() => { shapes: any, code: WebGLTexture, ink: WebGLTexture }} given.tools of the live drawing
 */
export function createPrints({ gl, programs, sheets, tools }) {
  const binder = createBinder(gl);
  /** level → pages: { target, slot, y, shelves, seen, keys } */
  const pages = [[], [], []];
  /** number × 3 + level → the page that holds it */
  const ready = new Map();
  /** number × 3 + level → { info, level } */
  const wanted = new Map();
  let made = null;
  let samples = null;
  let idle = 0;
  let frame = 0;

  function make() {
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.bindVertexArray(null);
    made = { array, buffer, pose: null, rows: 0, empty: gl.createVertexArray() };
  }

  /** The picture of the samples and the small one, at least so large. */
  function sized(width, height) {
    if (samples && samples.small.width >= width && samples.small.height >= height) return samples;
    const w = Math.max(samples?.small.width ?? 0, Math.ceil(width / 128) * 128);
    const h = Math.max(samples?.small.height ?? 0, Math.ceil(height / 128) * 128);
    free();
    samples = { big: createTarget(gl, w * 2, h * 2, { depth: 16 }), small: createTarget(gl, w, h) };
    return samples;
  }

  function free() {
    samples?.big.free();
    samples?.small.free();
    samples = null;
  }

  function drop(page) {
    for (const key of page.keys) {
      sheets.stamp(Math.floor(key / 3), key % 3, null);
      ready.delete(key);
    }
    sheets.freeSlot(page.slot);
    page.target.free();
    for (const list of pages) {
      const at = list.indexOf(page);
      if (at >= 0) list.splice(at, 1);
    }
  }

  const held = () => pages.flat().reduce((sum, page) => sum + page.target.bytes, 0);

  /** A place of `w` by `h` on a page of this size: on the shelf where the least height is lost, or a new one. */
  function room(level, w, h) {
    let best = null;
    for (const page of pages[level]) {
      for (const shelf of page.shelves) {
        if (shelf.h >= h && shelf.h <= h * 1.6 + 8 && shelf.x + w <= WIDE && (!best || shelf.h < best.h)) best = shelf;
      }
    }
    for (const page of best ? [] : pages[level]) {
      if (page.y + h > HIGH[level]) continue;
      best = { page, x: 0, y: page.y, h };
      page.shelves.push(best);
      page.y += h;
      break;
    }
    if (best) {
      best.x += w;
      return { page: best.page, x: best.x - w, y: best.y };
    }
    if (h > HIGH[level] || w > WIDE) return null;
    // A new page: the one seen longest ago goes while there are too many.
    while (held() + WIDE * HIGH[level] * 4 > BUDGET) {
      const oldest = pages.flat().reduce((a, b) => (a && a.seen <= b.seen ? a : b), null);
      if (!oldest || oldest.seen === frame) break;
      drop(oldest);
    }
    const target = createTarget(gl, WIDE, HIGH[level]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.viewport(0, 0, WIDE, HIGH[level]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    pages[level].push({ target, slot: sheets.takeSlot(target.texture), y: 0, shelves: [], seen: frame, keys: [] });
    return room(level, w, h);
  }

  /** The poses of the shapes to draw and their blocks of triangles; returns how many blocks. */
  function place(shapes, drawn, level, cell) {
    const rows = Math.ceil(drawn.length / PER_ROW);
    const poses = new Float32Array(rows * POSE_WIDTH * 4);
    const sizes = drawn.map(({ shape }) => shapes.size(shape, level === 2 ? 1 : 0));
    const blocks = new Float32Array(sizes.reduce((sum, size) => sum + size.blocks, 0) * 3);
    let block = 0;
    drawn.forEach((one, n) => {
      const at = n * POSE * 4;
      posePiece(poses, at, one);
      poses.set([-cell.x0, -cell.y0, 1 / (1 << level), 0, 0, 0, 0, 0], at + 12);
      const size = sizes[n];
      for (let k = 0; k < size.blocks; k++, block++) blocks.set([size.from + k, n, size.points], block * 3);
    });
    gl.activeTexture(gl.TEXTURE0);
    if (rows > made.rows) {
      if (made.pose) gl.deleteTexture(made.pose);
      made.pose = createTexture(gl, POSE_WIDTH, rows, gl.RGBA32F);
      made.rows = rows;
    } else gl.bindTexture(gl.TEXTURE_2D, made.pose);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, POSE_WIDTH, rows, gl.RGBA, gl.FLOAT, poses);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, blocks, gl.STREAM_DRAW);
    return block;
  }

  /** The samples of the shapes, turned, into the small picture: its box in large pixels, at this scale. */
  function draw(shapes, code, drawn, part, level, cell) {
    const count = place(shapes, drawn, level, cell);
    const { big, small } = sized(cell.w, cell.h);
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
    let { program, u } = programs.printTriangles;
    gl.useProgram(program);
    gl.uniform1i(u.uPart, part);
    binder.forget();
    const textures = shapes.textures;
    binder.bindTo(u.uPoints, 0, textures.points);
    binder.bindTo(u.uCorners, 3, textures.corners);
    binder.bindTo(u.uPose, 1, made.pose);
    binder.bindTo(u.uCode, 2, code);
    gl.uniform2f(u.uSize, small.width, small.height);
    gl.bindVertexArray(made.array);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, BLOCK * 3, count);
    gl.disable(gl.CULL_FACE);
    gl.frontFace(gl.CCW);

    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, small.frame);
    gl.viewport(0, 0, cell.w, cell.h);
    ({ program, u } = programs.liveResolve);
    gl.useProgram(program);
    binder.bindTo(u.uBig, 0, big.texture);
    gl.uniform1i(u.uEye, EYE);
    gl.bindVertexArray(made.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** What has the mark `want` of the small picture onto a page; returns its cut there, or null. */
  function copy(level, cell, want, ink, key) {
    const to = room(level, cell.w, cell.h);
    if (!to) return null;
    const { target } = to.page;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.viewport(0, 0, target.width, target.height);
    const { program, u } = programs.printCopy;
    gl.useProgram(program);
    binder.forget();
    binder.bindTo(u.uSmall, 0, samples.small.texture);
    binder.bindTo(u.uInk, 2, ink);
    gl.uniform4f(u.uCell, 0, 0, cell.w, cell.h);
    gl.uniform4f(u.uTo, to.x, to.y, target.width, target.height);
    gl.uniform1f(u.uStep, INSIDE[level]);
    gl.uniform1i(u.uWant, want);
    gl.bindVertexArray(made.empty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    to.page.keys.push(key);
    ready.set(key, to.page);
    sheets.stamp(Math.floor(key / 3), level, { x: to.x, y: to.y, w: cell.w, h: cell.h, ax: -cell.x0, ay: -cell.y0 }, to.page.slot);
    return to;
  }

  /** The ride or stall turned, and the fence of its runs; null while a shape is on its way. */
  function shapesOf(shapes, info) {
    const shape = shapes.find(info.name, info.frame ?? 'e');
    if (!shape) return null;
    const pieces = info.part ? [] : piecesOf(shape.runs ?? [], info.face);
    const found = { post: pieces.length ? shapes.find(PIECE, 'post') : null, rail: pieces.length ? shapes.find(PIECE, 'rail') : null };
    if (pieces.length && !(found.post && found.rail)) return null;
    return {
      shape,
      drawn: [{ shape, x: 0, y: 0, turn: info.face / 4, stretch: 1 }, ...pieces.map((piece) => ({ ...piece, shape: found[piece.name] }))],
    };
  }

  /** One picture and its floor, or false while a shape is on its way. */
  function print(info, level) {
    const { shapes, code, ink } = tools();
    const found = shapesOf(shapes, info);
    if (!found) return false;
    const { shape, drawn } = found;
    if (!info.shines) {
      // What hides a lamp is in the whole, not in a part that is put over it.
      const whole = info.frame && info.all.length ? shapes.find(info.name, 'e') : shape;
      if (!whole) return false;
      info.shines = info.all.filter((lamp) => !shapes.hides(whole, info.face, lamp.inShape)).map((lamp) => lamp.turned);
    }
    if (!made) make();
    const scale = 1 / (1 << level);
    const [left, top, right, bottom] = shapes.reach(shape, info.face);
    const x0 = Math.floor(left * scale) - 3, y0 = Math.floor(top * scale) - 3;
    const cell = { x0, y0, w: Math.ceil(right * scale) + 3 - x0, h: Math.ceil(bottom * scale) + 3 - y0 };
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    draw(shapes, code, drawn, info.part, level, cell);
    if (!copy(level, cell, info.floor ? STANDING : 0, ink, info.id * 3 + level)) console.warn(`no room for ${info.name}`);
    else if (info.floor) copy(level, cell, FLOOR, ink, info.floor * 3 + level);
    return true;
  }

  return {
    /** Whether the picture of `info` at this size is there; who asks sees it, so its page stays. */
    has(info, level) {
      const page = ready.get(info.id * 3 + level);
      if (page) page.seen = frame;
      return Boolean(page);
    },
    want(info, level) {
      wanted.set(info.id * 3 + level, { info, level });
    },
    /** Some of those that are wanted, once a frame, before anything is drawn. */
    step() {
      frame++;
      // A chip that will not have these makes no pictures of the other sides (health.js).
      if (!wanted.size || !programs.printTriangles || !programs.printCopy || !programs.liveResolve) {
        if (samples && ++idle > IDLE) free();
        return;
      }
      idle = 0;
      let left = MOST;
      for (const [key, { info, level }] of wanted) {
        if (!left) break;
        if (ready.has(key) || !print(info, level)) continue;
        left--;
      }
      wanted.clear();
      if (left < MOST) sheets.sendRects();
    },
    /** All pictures are given back: they are made again when they are seen. */
    clear() {
      for (const page of pages.flat()) drop(page);
      sheets.sendRects();
      free();
    },
    /** After the graphics context came back: nothing of it is there any more. */
    lost() {
      for (const list of pages) list.length = 0;
      ready.clear();
      wanted.clear();
      samples = null;
      made = null;
    },
    get bytes() {
      return held() + (samples ? samples.big.bytes + samples.small.bytes : 0);
    },
  };
}
