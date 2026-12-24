/** @file Where Pip's hand goes: a free spot for a ride, a line on the grass, the sun's arc, somebody who walks. */
import { pointOn } from '../ui/play/arc.js';

/** @typedef {import('./game.js').Desk} Desk */

/** Round the middle of the view, in tiles: where a first ride is looked for. */
const RINGS = [0, 3, 6, 9].flatMap((far) => (far ? [[-far, 0], [0, far], [far, 0], [0, -far], [-far, far], [far, -far]] : [[0, 0]]));

/** @param {Desk} desk */
export function createGestures(desk) {
  /** A spot on the screen for something of this kind, on grass where it fits, or null. @param {string} kind */
  function freeSpot(kind) {
    const { x, y } = desk.camera.value;
    for (const [dx, dy] of RINGS) {
      const answer = desk.park.can({ do: 'ride', kind, x: x + dx, y: y + dy });
      if (answer.ok && answer.lot) {
        const [u, v] = [answer.lot.x + answer.lot.w / 2, answer.lot.y + answer.lot.h / 2];
        return () => desk.painter.toScreen(u, v);
      }
    }
    return null;
  }

  return {
    freeSpot,
    /** The middle of a lot, on the screen. @param {{ x: number, y: number, w: number, h: number }} lot */
    lot: (lot) => () => desk.painter.toScreen(lot.x + lot.w / 2, lot.y + lot.h / 2),
    /** A round line on the grass, left of the middle: how a track is drawn. */
    track() {
      const way = () => {
        const [width, height] = [window.innerWidth, window.innerHeight];
        const [rx, ry] = [Math.min(width, height) * 0.24, Math.min(width, height) * 0.15];
        return Array.from({ length: 17 }, (_, i) => {
          const turn = (i / 16) * Math.PI * 2;
          return /** @type {[number, number]} */ ([width / 2 + Math.sin(turn) * rx, height * 0.46 - Math.cos(turn) * ry]);
        });
      };
      return { way };
    },
    /** The sun, dragged back to the morning and forth again. @param {() => (HTMLElement|null)} root */
    sun(root) {
      const way = () => {
        const arc = /** @type {HTMLElement|null} */ (root()?.querySelector?.('[data-key="sun"]') ?? null);
        const box = arc?.getBoundingClientRect?.();
        if (!box?.width) return [];
        const from = desk.t;
        const to = Math.max(0, from - 600);
        const ticks = Array.from({ length: 9 }, (_, i) => from + ((to - from) * i) / 8);
        return /** @type {[number, number][]} */ ([...ticks, ...ticks.slice(0, -1).reverse()].map((t) => {
          const [x, y] = pointOn(t, box.width, box.height);
          return [box.left + x, box.top + y];
        }));
      };
      return { way };
    },
    /** Somebody who walks near the middle of the screen: the hand stays with them while they can be seen. */
    visitor() {
      let who = -1;
      const spot = /** @type {any} */ ({});
      /** @returns {[number, number]|null} */
      const where = (n) => (desk.plan?.where(n, desk.t, spot) ? desk.painter.toScreen(spot.x, spot.y, 0.4) : null);
      /** How far from the middle, or Infinity when that is too far to point at. */
      const far = (at) => {
        const [width, height] = [window.innerWidth, window.innerHeight];
        const off = at ? Math.hypot(at[0] - width / 2, at[1] - height / 2) : Infinity;
        return off < Math.min(width, height) * 0.4 ? off : Infinity;
      };
      return {
        at() {
          let at = who < 0 ? null : where(who);
          if (far(at) < Infinity) return at;
          let least = Infinity;
          at = null;
          for (let n = 0; n < (desk.plan?.count ?? 0); n++) {
            const other = where(n);
            if (far(other) < least) [who, at, least] = [n, other, far(other)];
          }
          return at;
        },
      };
    },
  };
}
