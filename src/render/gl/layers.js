/**
 * @file What stands in the park and what moves, each as four lists: the pictures, their floors, their baked shadows and
 * the glow of their lamps. What stands still is kept for each block of 16 by 16 tiles, and only blocks in view are sent.
 */
import { N, toPixel } from '../../shared/iso.js';
import { createList, createRows, ITEM } from './instances.js';
import { HOW } from './sprite-shaders.js';

/** Tiles along one side of a block. */
const BLOCK = 16;
const BLOCKS = (N / BLOCK) ** 2;
const KINDS = ['main', 'floor', 'cast', 'glow'];
/** How strong the warm light of a lamp on what stands near it is: that of a ride is 0.9, and much larger. */
const WARM = 0.8;

/**
 * One item into its four lists: the seven numbers of `put` from `items`, at `i`.
 * @param {Record<string, { add: Function }>} into @param {{ of(id: number): any }} sheets @param {Float32Array} items
 */
export function derive(into, sheets, items, i) {
  const id = items[i], x = items[i + 1], height = items[i + 2], y = items[i + 3], front = items[i + 4], how = items[i + 5];
  const paint = items[i + 6];
  const info = sheets.of(id);
  if (!info) return;
  // -2: turned, its shadow is laid from its shape (turned-light.js).
  const casts = info.cast !== -1;
  const flags = how | (casts ? HOW.casts : 0) | (info.lantern ? HOW.lantern : 0);
  into.main.add(x, height, y, front, id, flags, paint);
  if (info.floor) into.floor.add(x, height, y, front, info.floor, how, paint);
  if (info.cast >= 0 && !(how & (HOW.noShadow | HOW.sheer))) into.cast.add(x, height, y, 0, info.cast, 0, 0);
  glowOf(into.glow, info.lamps, x, height, y, how);
}

/** The soft lights of the lamps of a picture that stands there, into the rows of a list of glows. */
export function glowOf(rows, lamps, x, height, y, how) {
  // By number, here and inside: this runs for every picture that moves, in every frame.
  for (let n = 0; n < lamps.length; n++) {
    const { 0: dx, 1: dy, 2: up, 3: radius } = lamps[n];
    rows.add(x + dx, height + up, y + dy, radius, 1, 0, 0);
    // The same lamp lights what stands near it, upright: the friend at a stall and who is in front.
    if (!(how & HOW.sheer)) rows.add(x + dx, height + up / 2, y + dy, radius, WARM, radius, 0);
  }
}

/** The box in large pixels that holds everything of these items. */
function boxOf(items, count, sheets) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count * ITEM; i += ITEM) {
    const [px, py] = toPixel(items[i + 1], items[i + 3], items[i + 2]);
    const [left, right, up, down] = sheets.reach(items[i]);
    box[0] = Math.min(box[0], px - left);
    box[1] = Math.min(box[1], py - up);
    box[2] = Math.max(box[2], px + right);
    box[3] = Math.max(box[3], py + down);
  }
  return box;
}

/** Those of these items that are pictures made on the device. */
function turnedOf(items, count, sheets) {
  const out = [];
  for (let i = 0; i < count * ITEM; i += ITEM) {
    const info = sheets.of(items[i]);
    if (info?.face) out.push({ info, x: items[i + 1], height: items[i + 2], y: items[i + 3], how: items[i + 5], paint: items[i + 6] });
  }
  return out;
}

/**
 * @param {any} sheets from createSheets
 * @param {(info: any, x: number, height: number, y: number, how: number, paint: number) => void} see told of every picture
 *   made on the device that is in view, in each frame (turned.js)
 */
export function createLayers(gl, sheets, see) {
  /** What was given for each block, kept to build the lists again. */
  const blocks = Array.from({ length: BLOCKS }, () => null);
  const make = () => Object.fromEntries(KINDS.map((kind) => [kind, createList(gl)]));
  let still = make();
  let live = make();
  const rowsOf = (lists) => Object.fromEntries(KINDS.map((kind) => [kind, lists[kind].rows]));
  let liveRows = rowsOf(live);
  const pairsOf = () => Object.fromEntries(KINDS.map((kind) => [kind, [still[kind], live[kind]]]));
  let pairs = pairsOf();
  let shown = -1;
  const one = new Float32Array(ITEM);
  const stats = { blocks: 0 };

  return {
    stats,
    /** `items`: `count` times (number, x, height, y, front, how, paint), as `put` takes them. */
    still(block, items, count) {
      if (!count) {
        blocks[block] = null;
      } else {
        const rows = Object.fromEntries(KINDS.map((kind) => [kind, createRows(kind === 'main' ? count : 4)]));
        for (let i = 0; i < count * ITEM; i += ITEM) derive(rows, sheets, items, i);
        blocks[block] = {
          box: boxOf(items, count, sheets),
          turned: turnedOf(items, count, sheets),
          ...Object.fromEntries(KINDS.map((kind) => [kind, rows[kind].data.slice(0, rows[kind].count * ITEM)])),
        };
      }
      shown = -1;
    },
    put(id, x, height, y, front, how, paint) {
      one[0] = id;
      one[1] = x;
      one[2] = height;
      one[3] = y;
      one[4] = front;
      one[5] = how;
      one[6] = paint;
      derive(liveRows, sheets, one, 0);
      const info = sheets.of(id);
      if (info?.face) see(info, x, height, y, how, paint);
    },
    /** Sends what is in view. `x0`..`y1`: the view in large pixels. */
    prepare(x0, y0, x1, y1) {
      let mask = 0;
      let count = 0;
      for (let i = 0; i < BLOCKS; i++) {
        const block = blocks[i];
        if (!block || block.box[2] < x0 || block.box[0] > x1 || block.box[3] < y0 || block.box[1] > y1) continue;
        mask |= 1 << i;
        count++;
        for (const t of block.turned) see(t.info, t.x, t.height, t.y, t.how, t.paint);
      }
      stats.blocks = count;
      if (mask !== shown) {
        for (const kind of KINDS) {
          still[kind].rows.clear();
          for (let i = 0; i < BLOCKS; i++) if (mask & (1 << i)) still[kind].rows.append(blocks[i][kind]);
          still[kind].send();
        }
        shown = mask;
      }
      for (const kind of KINDS) live[kind].send();
    },
    /** The frame is drawn: what moves is given anew for the next one. */
    done() {
      for (const kind of KINDS) live[kind].rows.clear();
    },
    /** Both lists of a kind, what stands first. */
    of: (kind) => pairs[kind],
    /** After the graphics context came back. */
    restore() {
      still = make();
      live = make();
      liveRows = rowsOf(live);
      pairs = pairsOf();
      shown = -1;
    },
    get bytes() {
      return KINDS.reduce((sum, kind) => sum + still[kind].bytes + live[kind].bytes, 0);
    },
    free() {
      for (const kind of KINDS) {
        still[kind].free();
        live[kind].free();
      }
    },
  };
}
