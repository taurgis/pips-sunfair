/**
 * @file What stands still, given to the painter for each block of 16 by 16 tiles. Items come with the ticks between
 * which they are there; a block is filled again only when something in it came or went.
 */
import { N } from '../../shared/iso.js';

const SIDE = 16;
const ACROSS = N / SIDE;
export const BLOCKS = ACROSS * ACROSS;
const ITEM = 7;

export const blockOf = (x, y) => Math.max(0, Math.min(ACROSS - 1, (y / SIDE) | 0)) * ACROSS
  + Math.max(0, Math.min(ACROSS - 1, (x / SIDE) | 0));

/**
 * @typedef {{ model: string, x: number, y: number, height: number, how: number, paint: number, from: number, to: number,
 *   frame?: string, face?: import('../../contracts.js').Face }} Item
 */

/** @param {import('../../contracts.js').Painter} painter */
export function createBlocks(painter) {
  /** For each block its items, and the room for their seven numbers. */
  const lists = Array.from({ length: BLOCKS }, () => ({ items: /** @type {Item[]} */ ([]), data: new Float32Array(0) }));
  /** The ticks at which something comes or goes, in order. */
  let edges = [];
  let part = -1;
  let dirty = 0xffff;

  /** @param {Item[]} items everything that stands still today */
  function set(items) {
    const counts = new Array(BLOCKS).fill(0);
    for (const item of items) counts[blockOf(item.x, item.y)]++;
    lists.forEach((list, block) => {
      list.items = [];
      list.data = new Float32Array(counts[block] * ITEM);
    });
    for (const item of items) lists[blockOf(item.x, item.y)].items.push(item);
    const ticks = new Set();
    for (const item of items) {
      if (item.from > 0) ticks.add(item.from);
      if (item.to < 1200) ticks.add(item.to);
    }
    edges = [...ticks].sort((a, b) => a - b);
    part = -1;
    dirty = 0xffff;
  }

  /** The stretch of the day between two edges that t is in. */
  function partOf(t) {
    let n = 0;
    while (n < edges.length && edges[n] <= t) n++;
    return n;
  }

  return {
    set,
    /** The block is filled again at the next update. @param {number} mask */
    touch(mask) {
      dirty |= mask;
    },
    /**
     * @param {number} t
     * @param {(block: number) => Float32Array|null} [more] what somebody else has standing in a block
     */
    update(t, more) {
      const now = partOf(t);
      if (now !== part) {
        part = now;
        dirty = 0xffff;
      }
      if (!dirty) return;
      for (let block = 0; block < BLOCKS; block++) {
        if (!(dirty & (1 << block))) continue;
        const { items, data } = lists[block];
        const other = more?.(block);
        let all = data;
        let count = 0;
        for (const item of items) {
          if (t < item.from || t >= item.to) continue;
          // A kind without another version keeps the one it has.
          const id = painter.id(item.model, item.frame ?? 'e', item.face) || painter.id(item.model, 'e', item.face);
          if (!id) continue;
          const i = count++ * ITEM;
          data[i] = id;
          data[i + 1] = item.x;
          data[i + 2] = item.height;
          data[i + 3] = item.y;
          data[i + 4] = 0;
          data[i + 5] = item.how;
          data[i + 6] = item.paint;
        }
        if (other?.length) {
          all = new Float32Array(count * ITEM + other.length);
          all.set(data.subarray(0, count * ITEM));
          all.set(other, count * ITEM);
          count += other.length / ITEM;
        }
        painter.still(block, all, count);
      }
      dirty = 0;
    },
  };
}
