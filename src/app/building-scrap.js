/** @file The bin over a tile of path, after a long press: the next tap on the tile, or on the bin, takes it away. */
import { t } from '../i18n/index.js';
import { tileOf, xyOf } from '../shared/iso.js';

/**
 * @param {import('./game.js').Desk} desk
 * @param {ReturnType<typeof import('../input/marks.js').createMarks>} marks
 * @param {(tile: number) => void} take
 */
export function createScrap(desk, marks, take) {
  /** @type {number|null} */
  let tile = null;

  return {
    get open() { return tile !== null; },
    take: () => tile !== null && take(tile),
    /** Whether a tap at this point means the tile under the bin. */
    is: (sx, sy) => tileOf(...desk.painter.toTile(sx, sy)) === tile,
    /** @param {number} next */
    show(next) {
      tile = next;
      const [x, y] = xyOf(next);
      marks.bin({
        at: () => desk.painter.toScreen(x + 0.5, y + 0.5, 0.5),
        label: t('input.remove'),
        onRemove: () => tile === next && take(next),
      });
    },
    forget() {
      tile = null;
      marks.bin();
    },
  };
}
