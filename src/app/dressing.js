/**
 * @file The button "Feest" (docs/themes.md section 1): pick a theme, then tap a ride or stall to dress that one, the
 * grass to dress that area, or "Heel het park". "Zonder" takes it off; undo brings every choice back.
 */
import { t } from '../i18n/index.js';
import { clampTick } from '../shared/clock.js';
import { inIsland, tileOf } from '../shared/iso.js';
import { THEMES } from '../shared/themes/index.js';
import { createFind } from './building-find.js';

/** @typedef {import('./game.js').Desk} Desk */

/** @param {Desk} desk */
export function createDressing(desk) {
  const find = createFind(desk);
  let open = false;
  /** A theme by name, 'undressed' (the strip's "Zonder"; `plain` is a weather of the evening), or nothing yet. */
  let chosen = /** @type {string|null} */ (null);

  const item = (kind) => ({ kind, name: t(`feast.${kind}`), picture: '', ready: true });

  function draw() {
    if (!open) return;
    desk.ui.strip('feast', [...Object.keys(THEMES), 'undressed', 'whole'].map(item), chosen);
    desk.ui.bench(0, 0);
  }

  /**
   * Dresses a ride or thing (`id`), an area, or without both the whole park.
   * @param {{ id?: number, area?: import('../contracts.js').AreaName }} what
   */
  function dress(what) {
    // Taking it off is mostly no choice of its own. One ride, or one area of a dressed park, has to be told to stay plain.
    const off = what.id !== undefined || (what.area && desk.park.state.theme) ? 'plain' : null;
    const theme = chosen === 'undressed' ? off : chosen;
    // Nothing of a day depends on how it looks, so it is not worked out again.
    const answer = desk.park.ask({ do: 'theme', theme, ...what }, Math.floor(clampTick(desk.t)));
    if (answer.ok === false) {
      desk.audio.sfx('no');
      return;
    }
    desk.view.changed();
    desk.audio.sfx('build');
    desk.keep();
  }

  return {
    get open() { return open; },
    get chosen() { return chosen; },
    draw,
    show() {
      open = true;
      chosen = null;
      draw();
    },
    close() {
      open = false;
    },
    /** @param {string} kind an item of the strip */
    item(kind) {
      desk.audio.sfx('pick');
      if (kind === 'whole') {
        // Without a choice yet, the first theme: a child who taps "whole park" wants to see something happen.
        chosen ??= Object.keys(THEMES)[0];
        dress({});
      } else chosen = chosen === kind ? null : kind;
      draw();
    },
    /** A tap on the park while the strip is open. @returns {boolean} false when it is meant for somebody who walks there */
    tap(sx, sy) {
      const at = find.under(sx, sy);
      if (at && ('body' in at || 'train' in at)) return false;
      if (!chosen) return false;
      if (at && 'id' in at) dress({ id: at.id });
      else {
        const [x, y] = desk.painter.toTile(sx, sy);
        if (!inIsland(x, y)) return false;
        const { world } = desk.park;
        dress({ area: world.areas[world.area[tileOf(Math.floor(x), Math.floor(y))]].name });
      }
      return true;
    },
  };
}
