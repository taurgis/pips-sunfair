/**
 * @file What stands in the park and what moves, each as four lists: the pictures, their floors, their baked shadows and
 * the glow of their lamps. What stands still is kept for each block of 16 by 16 tiles, and only blocks in view are sent.
 * In a turned view another picture stands for many of them (sides.js); while the view turns, what is large and built is
 * drawn from its shape.
 */
import { N, toPixel } from '../../shared/iso.js';
import { createList, createRows, ITEM } from './instances.js';
import { isBuilt } from './sides.js';
import { HOW } from './sprite-shaders.js';

/** Tiles along one side of a block. */
const BLOCK = 16;
const BLOCKS = (N / BLOCK) ** 2;
const KINDS = ['main', 'floor', 'cast', 'glow'];
/** How strong the warm light of a lamp on what stands near it is: that of a ride is 0.9, and much larger. */
const WARM = 0.8;
/** While the view turns, what is built and wider than this, in large pixels, is drawn from its shape. */
const WIDE = 56;

/**
 * One item into its four lists: the seven numbers of `put` from `items`, at `i`.
 * @param {Record<string, { add: Function }>} into @param {{ of(id: number): any }} sheets @param {Float32Array} items
 * @param {ReturnType<typeof import('./sides.js').createSides>} [sides] the view @param {number} [v] the quarter that this
 *   one is seen in @param {boolean} [shaped] its picture is left out: it is drawn from its shape
 */
export function derive(into, sheets, items, i, sides, v = 0, shaped = false) {
  const id = items[i], x = items[i + 1], height = items[i + 2], y = items[i + 3], front = items[i + 4], how = items[i + 5];
  const paint = items[i + 6];
  const own = sheets.of(id);
  if (!own) return;
  const now = v ? sides.picture(id, v) : id;
  const info = now === id ? own : sheets.of(now) ?? own;
  // Shadows lie in the park, whichever way it is seen. -2: turned, the shadow is laid from the shape (turned-light.js).
  const casts = own.cast !== -1;
  const flags = how | (casts ? HOW.casts : 0) | (info.lantern ? HOW.lantern : 0);
  if (!shaped) into.main.add(x, height, y, front, now, flags, paint);
  if (info.floor) into.floor.add(x, height, y, front, info.floor, how, paint);
  if (own.cast >= 0 && !(how & (HOW.noShadow | HOW.sheer))) into.cast.add(x, height, y, 0, own.cast, 0, 0);
  // What a picture made on the device gives of light, turned-light.js adds once it is there.
  glowOf(into.glow, v && !info.face ? sides.lamps(info, v) : info.lamps, x, height, y, how);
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

/** The box in large pixels that holds everything of these items, where `seen` puts them. */
function boxOf(items, count, sheets, seen) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count * ITEM; i += ITEM) {
    const [u, v] = seen(items[i + 1], items[i + 3]);
    const [px, py] = toPixel(u, v, items[i + 2]);
    const [left, right, up, down] = sheets.reach(items[i]);
    box[0] = Math.min(box[0], px - left);
    box[1] = Math.min(box[1], py - up);
    box[2] = Math.max(box[2], px + right);
    box[3] = Math.max(box[3], py + down);
  }
  return box;
}

/**
 * @param {Object} given
 * @param {WebGL2RenderingContext} given.gl @param {any} given.sheets from createSheets
 * @param {any} given.turned from createTurned: told of what is seen of the pictures made on the device, in each frame
 * @param {any} given.light from createTurnedLight @param {any} given.sides from createSides
 * @param {(x: number, y: number) => [number, number]} given.seen where a place of the park lies on the turned island
 */
export function createLayers({ gl, sheets, turned, light, sides, seen }) {
  /** What was given for each block, to build the lists again, and what was built of it. */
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

  /**
   * Those of a whole list that need more than the lists, `made`: a picture made on the device (`see`), a shadow laid from a
   * shape (`cast`) or, while the view turns, the shape in place of the picture (`shape`).
   */
  function sort(items, i, v, rows, made) {
    const id = items[i];
    const own = sheets.of(id);
    if (!own) return;
    const x = items[i + 1], height = items[i + 2], y = items[i + 3], how = items[i + 5], paint = items[i + 6];
    const turn = own.face ?? 0;
    if (own.cast === -2) made.cast.push({ info: own, x, height, y, how });
    const { turning } = sides.state;
    const built = (turning || v || turn) && isBuilt(own.name);
    let shaped = false;
    if (turning && built) {
      const [left, right] = sheets.reach(id);
      const frame = turn ? own.frame ?? 'e' : sheets.frameOf(id);
      shaped = left + right > WIDE && frame !== 'lit';
      if (shaped) {
        // The pictures of the two quarters that it turns between are made meanwhile.
        const want = [Math.floor(sides.state.quarters), Math.ceil(sides.state.quarters) % 4]
          .map((q) => sheets.of(sides.picture(id, q))).filter((info) => info?.face);
        made.shape.push({ info: { name: own.name, frame: frame === 'bare' ? 'e' : frame }, want, x, height, y, how, paint, turn });
      }
    }
    derive(rows, sheets, items, i, sides, v, shaped);
    const info = shaped ? null : sheets.of(v ? sides.picture(id, v) : id);
    if (info?.face) made.see.push({ info, x, height, y, how, paint, turn });
  }

  const empty = () => ({ see: [], cast: [], shape: [] });

  function fill(block) {
    const held = blocks[block];
    const rows = Object.fromEntries(KINDS.map((kind) => [kind, createRows(kind === 'main' ? held.count : 4)]));
    const made = empty();
    for (let i = 0; i < held.count * ITEM; i += ITEM) sort(held.items, i, sides.state.quarter, rows, made);
    held.box = boxOf(held.items, held.count, sheets, seen);
    held.made = made;
    for (const kind of KINDS) held[kind] = rows[kind].data.slice(0, rows[kind].count * ITEM);
  }

  /** Tells the others what of `made` is in this frame. */
  function tell(made) {
    for (const t of made.see) turned.see(t.info, t.x, t.height, t.y, t.how, t.paint, t.turn);
    for (const t of made.cast) light.cast(t.info, t.x, t.height, t.y, t.how);
    for (const t of made.shape) {
      turned.shape(t.info, t.x, t.height, t.y, t.how, t.paint, t.turn);
      for (const info of t.want) turned.want(info);
    }
  }

  const moving = empty();

  return {
    stats,
    /** `items`: `count` times (number, x, height, y, front, how, paint), as `put` takes them. */
    still(block, items, count) {
      if (!count) {
        blocks[block] = null;
      } else {
        blocks[block] = { items: items.slice(0, count * ITEM), count };
        fill(block);
      }
      shown = -1;
    },
    /** The view was turned to another quarter, or began or stopped to turn (`sides.turn`). */
    again() {
      for (let i = 0; i < BLOCKS; i++) if (blocks[i]) fill(i);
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
      const { quarter, turning } = sides.state;
      // Most that moves is seen from the front, as it is baked: nothing more is to be done for it.
      if (!quarter && !turning && !sheets.of(id)?.face) derive(liveRows, sheets, one, 0);
      else sort(one, 0, sides.of(paint), liveRows, moving);
    },
    /** Sends what is in view. `x0`..`y1`: the view in large pixels. */
    prepare(x0, y0, x1, y1) {
      let mask = 0;
      let count = 0;
      const { turning } = sides.state;
      for (let i = 0; i < BLOCKS; i++) {
        const block = blocks[i];
        // While the view turns, where a block lies changes from frame to frame: all are sent.
        if (!block || (!turning && (block.box[2] < x0 || block.box[0] > x1 || block.box[3] < y0 || block.box[1] > y1))) continue;
        mask |= 1 << i;
        count++;
        tell(block.made);
      }
      tell(moving);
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
      moving.see.length = moving.cast.length = moving.shape.length = 0;
    },
    /** Both lists of a kind, what stands first. */
    of: (kind) => pairs[kind],
    /** How far the floors are turned past the quarter whose picture they are: cosine and sine. */
    get rest() {
      return sides.state.rest;
    },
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
