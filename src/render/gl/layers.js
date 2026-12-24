/**
 * @file What stands in the park and what moves, each as four lists: the pictures, their floors, their baked shadows and
 * the glow of their lamps. What stands still is kept for each block of 16 by 16 tiles, and only blocks in view are sent.
 */
import { N, toPixel } from '../../shared/iso.js';
import { createList, createRows, ITEM } from './instances.js';
import { HOW } from './sprite-shaders.js';
import { isBuilt, isStall } from './turned.js';

/** Tiles along one side of a block. */
const BLOCK = 16;
const BLOCKS = (N / BLOCK) ** 2;
const KINDS = ['main', 'floor', 'cast', 'glow'];
/** How strong the warm light of a lamp on what stands near it is: that of a ride is 0.9, and much larger. */
const WARM = 0.8;
/** So many pixels of the small picture are for what is built, while the view turns. */
const ROOM = 1024 * 1024 * 0.8;

/**
 * One item into its four lists: the seven numbers of `put` from `items`, at `i`.
 * @param {Record<string, { add: Function }>} into @param {{ of(id: number): any }} sheets @param {Float32Array} items
 */
export function derive(into, sheets, items, i) {
  const id = items[i], x = items[i + 1], height = items[i + 2], y = items[i + 3], front = items[i + 4], how = items[i + 5];
  const paint = items[i + 6];
  const info = sheets.of(id);
  if (!info) return;
  const casts = info.cast >= 0;
  const flags = how | (casts ? HOW.casts : 0) | (info.lantern ? HOW.lantern : 0);
  into.main.add(x, height, y, front, id, flags, paint);
  if (info.floor) into.floor.add(x, height, y, front, info.floor, how, paint);
  if (casts && !(how & (HOW.noShadow | HOW.sheer))) into.cast.add(x, height, y, 0, info.cast, how & HOW.mirror, 0);
  const round = (how & HOW.mirror) !== 0;
  // By number, here and inside: this runs for every picture that moves, in every frame.
  for (let n = 0; n < info.lamps.length; n++) {
    const lamp = info.lamps[n], dx = lamp[round ? 1 : 0], dy = lamp[round ? 0 : 1], up = lamp[2], radius = lamp[3];
    into.glow.add(x + dx, height + up, y + dy, radius, 1, 0, 0);
    // The same lamp lights what stands near it, upright: the friend at a stall and who is in front.
    if (!(how & HOW.sheer)) into.glow.add(x + dx, height + up / 2, y + dy, radius, WARM, radius, 0);
  }
}

/** The box in large pixels that holds everything of these items. */
function boxOf(items, count, sheets, seen = (x, y) => [x, y]) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count * ITEM; i += ITEM) {
    const [u, v] = seen(items[i + 1], items[i + 3]);
    const [px, py] = toPixel(u, v, items[i + 2]);
    const [a, b, up, down] = sheets.reach(items[i]);
    const [left, right] = items[i + 5] & HOW.mirror ? [b, a] : [a, b];
    box[0] = Math.min(box[0], px - left);
    box[1] = Math.min(box[1], py - up);
    box[2] = Math.max(box[2], px + right);
    box[3] = Math.max(box[3], py + down);
  }
  return box;
}

/** @param {any} sheets from createSheets */
export function createLayers(gl, sheets, live3d, prints, view) {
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
  const stats = { blocks: 0, shapes: 0 };
  /** How far the view is turned, in quarters; the nearest whole one; and what is built, for `live` while it is not 0. */
  let quarters = 0;
  let nearest = 0;
  const part = [{ model: '', frame: 'e', x: 0, y: 0, height: 0, turn: 0, live: true }];

  /** What is drawn as a shape during this turn, and how much of the small picture that takes. @type {Set<number>|null} */
  let chosen = null;

  /**
   * What stands there as it is seen now: another picture, made here when it is built; or, while that picture is not there
   * yet and while the view turns, its shape.
   * @returns {boolean} false when it is no picture
   */
  function seen(items, i, v, solids) {
    const info = sheets.of(items[i]);
    if (!info || !quarters) return true;
    if (!isBuilt(info.name)) {
      items[i] = sheets.seen(items[i], v);
      return true;
    }
    if (isStall(info.name) && sheets.frameOf(items[i]) !== info.first) return false;
    if (quarters === v) {
      items[i] = sheets.printed(info, v);
      wanted.add(info.name);
      return true;
    }
    solids.push(info, items[i + 1], items[i + 2], items[i + 3], items[i + 5], items[i + 6]);
    return false;
  }

  /** What is built and stands in the block that is being filled, or moves in this frame. */
  let wanted = new Set();
  let level = 0;

  const keyOf = (x, y) => Math.round(y * 8) * 1024 + Math.round(x * 8);

  /** Which of the solids are drawn as shapes: those nearest to the middle of the screen, as many as the small picture holds. */
  function choose(all, scale) {
    chosen = new Set();
    let left = ROOM - live3d.taken(scale);
    const [cx, cy] = [view.camera.x, view.camera.y];
    const near = [];
    for (let i = 0; i < all.length; i += 6) near.push([Math.hypot(all[i + 1] - cx, all[i + 3] - cy), i]);
    near.sort((a, b) => a[0] - b[0]);
    for (const [, i] of near) {
      const takes = live3d.takes(all[i].name, scale);
      if (!takes || takes > left) continue;
      left -= takes;
      chosen.add(keyOf(all[i + 1], all[i + 3]));
    }
  }

  const inView = (all, i, [x0, y0, x1, y1]) => {
    const [px, py] = toPixel(...view.seen(all[i + 1], all[i + 3]), all[i + 2]);
    return px > x0 - 260 && px < x1 + 260 && py > y0 - 60 && py < y1 + 420;
  };

  /** The solids of this frame: as shapes, and those that do not fit as the picture of the side that is nearest. */
  function shape(all, box, scale) {
    const list = [];
    for (let i = 0; i < all.length; i += 6) if (inView(all, i, box)) list.push(...all.slice(i, i + 6));
    if (!chosen) choose(list, scale);
    const sides = [Math.floor(quarters) % 4, Math.ceil(quarters) % 4];
    for (let i = 0; i < all.length; i += 6) if (inView(all, i, box)) for (const side of sides) prints.ask(all[i].name, side, level);
    stats.shapes = 0;
    for (let i = 0; i < list.length; i += 6) {
      const info = list[i], x = list[i + 1], height = list[i + 2], y = list[i + 3], how = list[i + 4], paint = list[i + 5];
      const card = nearest && prints.has(info.name, nearest, level) ? sheets.printed(info, nearest) : info.frames.get(info.first);
      if (chosen.has(keyOf(x, y))) {
        part[0].model = info.name;
        part[0].frame = info.first;
        part[0].height = height;
        live3d.add(x, y, how | HOW.built | HOW.noShadow, paint, part, 1);
        stats.shapes++;
        // Its shadow, its floor and its lamps are those of its picture.
        if (info.floor) liveRows.floor.add(x, height, y, 0, info.floor, how, paint);
        if (info.cast >= 0 && !(how & (HOW.noShadow | HOW.sheer))) liveRows.cast.add(x, height, y, 0, info.cast, 0, 0);
        for (const [dx, dy, up, radius] of info.lamps) {
          const [a, b] = view.back(...view.seen(x + dx, y + dy));
          liveRows.glow.add(a, height + up, b, radius, 1, 0, 0);
        }
      } else {
        derive(liveRows, sheets, [card, x, height, y, 0, how, paint], 0);
      }
    }
  }
  const moving = [];

  function fill(block) {
    const { items, count } = blocks[block];
    const rows = Object.fromEntries(KINDS.map((kind) => [kind, createRows(kind === 'main' ? count : 4)]));
    const now = quarters ? items.slice() : items;
    const solids = [];
    const held = wanted;
    wanted = new Set();
    for (let i = 0; i < count * ITEM; i += ITEM) if (seen(now, i, nearest, solids)) derive(rows, sheets, now, i);
    const box = boxOf(now, count, sheets, view.seen);
    const kept = KINDS.map((kind) => [kind, rows[kind].data.slice(0, rows[kind].count * ITEM)]);
    Object.assign(blocks[block], { solids, box, names: wanted, ...Object.fromEntries(kept) });
    wanted = held;
  }

  function refill() {
    for (let i = 0; i < BLOCKS; i++) if (blocks[i]) fill(i);
    shown = -1;
  }

  return {
    stats,
    /** @param {number} next quarters, with a part while the view turns */
    look(next) {
      const q = ((next % 4) + 4) % 4;
      const whole = Math.round(q) % 4;
      const again = whole !== nearest || !q !== !quarters || (q % 1 === 0) !== (quarters % 1 === 0);
      quarters = q;
      nearest = whole;
      if (!again) return;
      if (q % 1 === 0) {
        chosen = null;
      }
      refill();
    },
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
    put(id, x, height, y, front, how, paint) {
      one[0] = id;
      one[1] = x;
      one[2] = height;
      one[3] = y;
      one[4] = front;
      one[5] = how;
      one[6] = paint;
      // Not everybody takes the other picture at the same moment of the turn.
      const late = quarters && quarters % 1 ? (((x * 7.3 + y * 3.1) % 1) - 0.5) * 0.4 : 0;
      if (seen(one, 0, ((Math.round(quarters + late) % 4) + 4) % 4, moving)) derive(liveRows, sheets, one, 0);
    },
    /** Sends what is in view. `x0`..`y1`: the view in large pixels. */
    prepare(x0, y0, x1, y1) {
      level = view.out.level;
      let mask = 0;
      let count = 0;
      for (let i = 0; i < BLOCKS; i++) {
        const block = blocks[i];
        if (!block || (quarters % 1 === 0 && (block.box[2] < x0 || block.box[0] > x1 || block.box[3] < y0 || block.box[1] > y1))) continue;
        mask |= 1 << i;
        count++;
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
      if (quarters) {
        const all = moving;
        for (let i = 0; i < BLOCKS; i++) if (blocks[i]) all.push(...blocks[i].solids);
        if (all.length) shape(all, [x0, y0, x1, y1], view.out.scale);
        if (quarters % 1 === 0) {
          for (let i = 0; i < BLOCKS; i++) if (mask & (1 << i)) for (const name of blocks[i].names) prints.ask(name, quarters, level);
          for (const name of wanted) prints.ask(name, quarters, level);
          prints.keep([quarters], level);
        } else prints.keep([Math.floor(quarters), Math.ceil(quarters) % 4], level);
        prints.step(quarters % 1 !== 0);
      } else prints.keep([], 0);
      wanted.clear();
      moving.length = 0;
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
