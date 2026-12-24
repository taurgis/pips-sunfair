/**
 * @file Pictures of what is built as it is seen from the other three sides, made on the device itself from the shapes that
 * are there already: nothing more is downloaded. They hold the same numbers as a baked picture, so from there on nobody
 * sees a difference. Only what is in view is made, in the size that is drawn, and only the side that is seen is kept.
 */
import { createTarget } from './device.js';

const WIDE = 1024;
/** The height of a page for each size. */
const HIGH = [1024, 512, 256];
/** Pages for one side and size at most: then it begins anew with what is in view. */
const MOST = 2;
/** Pictures made in one frame at most: while the view turns, and when something is missing. */
const TURNING = 3;
const MISSING = 12;

/** @param {{ gl: WebGL2RenderingContext, sheets: any, live: any }} parts */
export function createPrints({ gl, sheets, live }) {
  /** side * 3 + level → its pages with their shelves, the names that are ready, and those that were asked for. */
  const all = Array.from({ length: 12 }, () => ({ pages: /** @type {any[]} */ ([]), ready: new Set(), asked: new Set() }));
  const stats = { made: 0, ms: 0, longest: 0 };

  /** On the shelf where the least height is lost, or a new one. */
  function room(at, level, w, h) {
    const { pages } = all[at];
    let best = null;
    for (const page of pages) {
      for (const shelf of page.shelves) {
        if (shelf.h >= h && shelf.h <= h * 1.6 + 8 && shelf.x + w <= WIDE && (!best || shelf.h < best.h)) best = shelf;
      }
    }
    for (const page of best ? [] : pages) {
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
    const target = createTarget(gl, WIDE, HIGH[level]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.viewport(0, 0, WIDE, HIGH[level]);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    pages.push({ target, slot: sheets.takeSlot(target.texture), y: 0, shelves: [] });
    return room(at, level, w, h);
  }

  function empty(entry, at) {
    for (const name of entry.ready) sheets.unstamp(name, Math.floor(at / 3), at % 3);
    entry.ready.clear();
    for (const page of entry.pages) {
      sheets.freeSlot(page.slot);
      page.target.free();
    }
    entry.pages.length = 0;
  }

  return {
    stats,
    has: (name, side, level) => side === 0 || all[side * 3 + level].ready.has(name),
    ask(name, side, level) {
      if (side && !all[side * 3 + level].ready.has(name)) all[side * 3 + level].asked.add(name);
    },
    /** Some of those that were asked for, at the start of a frame. @param {boolean} turning */
    step(turning) {
      let left = turning ? TURNING : MISSING;
      const before = left;
      const from = performance.now();
      all.forEach((entry, at) => {
        if (!entry.asked.size) return;
        const [side, level] = [Math.floor(at / 3), at % 3];
        if (entry.pages.length > MOST) empty(entry, at);
        for (const name of entry.asked) {
          if (!left) break;
          const cut = live.print(name, side, level, (w, h) => room(at, level, w, h));
          if (!cut) continue;
          sheets.stamp(name, side, level, cut, cut.page.slot);
          entry.asked.delete(name);
          entry.ready.add(name);
          stats.made++;
          left--;
        }
        entry.asked.clear();
      });
      if (left === before) return;
      sheets.sendTables();
      const ms = performance.now() - from;
      stats.ms += ms;
      stats.longest = Math.max(stats.longest, ms);
    },
    /** Only these sides are kept, and only in this size. @param {number[]} sides @param {number} level */
    keep(sides, level) {
      all.forEach((entry, at) => {
        if (entry.pages.length && !(sides.includes(Math.floor(at / 3)) && at % 3 === level)) empty(entry, at);
      });
    },
    get bytes() {
      return all.reduce((sum, { pages }) => sum + pages.reduce((n, page) => n + page.target.bytes, 0), 0);
    },
    lost() {
      for (const entry of all) {
        entry.pages.length = 0;
        entry.ready.clear();
        entry.asked.clear();
      }
    },
  };
}
