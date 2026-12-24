/** @file Putting down: the strip, the place that lights up, and undo. What lights up is what letting go does. */
import { t } from '../i18n/index.js';
import { RIDES, THINGS } from '../shared/catalog/index.js';
import { clampTick } from '../shared/clock.js';
import { nameKey } from '../ui/names/index.js';

/** @typedef {import('./game.js').Desk} Desk */
/** So many tiles round the finger are tried, so that it never has to aim. */
const REACH = 3;

/** The tiles round [0, 0], the nearest first. */
const NEAR = Array.from({ length: (2 * REACH + 1) ** 2 }, (_, i) => [(i % (2 * REACH + 1)) - REACH, Math.floor(i / (2 * REACH + 1)) - REACH])
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

/** @param {Desk} desk */
export function createBuilding(desk) {
  /** @type {import('../contracts.js').Tab|null} */
  let tab = null;
  /** @type {string|null} */
  let chosen = null;

  function items() {
    const { state } = desk.park;
    const home = state.island === 'home';
    if (tab === 'rides') {
      return state.known.map((kind) => ({
        kind, name: t(nameKey(kind)), picture: '', ...(home ? { left: state.cart } : {}), ready: !home || state.cart > 0,
      }));
    }
    const { free } = desk.park.friends();
    return Object.values(THINGS).map((spec) => ({
      kind: spec.kind, name: t(nameKey(spec.kind)), picture: '', ready: !home || !spec.friend || free > 0,
    }));
  }

  function draw() {
    desk.ui.strip(tab, tab ? items() : [], chosen);
    const { all, free } = tab === 'stalls' ? desk.park.friends() : { all: 0, free: 0 };
    desk.ui.bench(free, all);
  }

  /** @param {string|null} kind */
  function choose(kind) {
    chosen = kind;
    desk.fingers.mode(kind ? 'place' : 'look');
    desk.view.ghost(null);
    draw();
  }

  /** The nearest place to the finger where the chosen thing fits, else the one under it. */
  function fit(sx, sy) {
    const spec = RIDES[chosen] ?? THINGS[chosen];
    const what = RIDES[chosen] ? /** @type {const} */ ('ride') : /** @type {const} */ ('thing');
    const [w, h] = 'w' in spec ? [spec.w, spec.h] : [1, 2];
    const [tx, ty] = desk.painter.toTile(sx, sy);
    const x = Math.round(tx - w / 2);
    const y = Math.round(ty - h / 2);
    for (const [dx, dy] of NEAR) {
      const at = { do: what, kind: chosen, x: x + dx, y: y + dy };
      if (desk.park.can(at).ok) return { ask: at, fits: true };
    }
    return { ask: { do: what, kind: chosen, x, y }, fits: false };
  }

  /** @returns {boolean} whether it was done */
  function ask(what) {
    const tick = clampTick(desk.t);
    const answer = desk.park.ask(what, tick);
    if (answer.ok === false) {
      desk.say('refused', answer.why);
      desk.audio.sfx('no');
      return false;
    }
    desk.hush();
    desk.view.changed(answer.made);
    desk.audio.sfx('build');
    desk.keep();
    desk.replan(tick);
    return true;
  }

  return {
    get chosen() { return chosen; },
    draw,
    ask,
    /** @param {import('../contracts.js').Tab|null} next */
    tab(next) {
      tab = next;
      choose(null);
    },
    /** @param {string} kind a second tap puts it back */
    item(kind) {
      desk.sun.run(false);
      choose(chosen === kind ? null : kind);
    },
    hover(sx, sy) {
      if (!chosen) return;
      const { ask: { x, y }, fits } = fit(sx, sy);
      desk.view.ghost({ kind: chosen, x, y, fits });
    },
    place(sx, sy) {
      if (!chosen) return;
      const done = ask(fit(sx, sy).ask);
      desk.view.ghost(null);
      if (done) choose(null);
    },
    cancel() {
      desk.view.ghost(null);
    },
    undo() {
      if (!desk.park.undo()) return;
      desk.view.changed();
      desk.audio.sfx('undo');
      desk.keep();
      desk.replan(clampTick(desk.t));
      draw();
    },
    close() {
      tab = null;
      choose(null);
    },
  };
}
