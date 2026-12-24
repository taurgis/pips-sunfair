/**
 * @file Putting down, moving and taking back. What lights up is what letting go does: the light is a question to
 * `park.can`, and letting go asks `park.ask` exactly that question.
 *
 * In the hand is at most one of these: a kind from the strip (`chosen`), a ride or thing that was picked up
 * (`held`), or, after a long press, a tile of path for which the bin asks a second tap (building-scrap.js). What a tap selects is in
 * building-pick.js.
 */
import { RIDES, THINGS, turns } from '../shared/catalog/index.js';
import { clampTick } from '../shared/clock.js';
import { createMarks } from '../input/marks.js';
import { cornerOf, createFind } from './building-find.js';
import { createFriend } from './building-friend.js';
import { createKeyboard } from './building-keys.js';
import { createLight } from './building-light.js';
import { createLines } from './building-lines.js';
import { createPick } from './building-pick.js';
import { createScrap } from './building-scrap.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Ask} Ask */
/** @typedef {import('./building-find.js').Found} Found */

/**
 * @param {Desk} desk
 * @param {ReturnType<typeof createMarks>} [marks]
 */
export function createBuilding(desk, marks = createMarks(() => desk.ui.root)) {
  const find = createFind(desk);
  const friend = createFriend(desk, find);
  const lamp = createLight(desk, marks, friend);
  /** @type {import('../contracts.js').Tab|null} */
  let tab = null;
  /** @type {string|null} */
  let chosen = null;
  /** @type {Extract<Found, { id: number }>|null} */
  let held = null;
  /** The way that the child gave to what is in the hand: then the park does not choose it any more. @type {0|1|undefined} */
  let face;
  /** Where the light was asked for last. @type {[number, number]|null} */
  let last = null;
  /** @type {import('./building-light.js').Lit|null} */
  let lit = null;
  /** When building stopped a sun that ran: the tick at which it stood. */
  let paused = null;
  const drawing = () => tab === 'path' || tab === 'track';
  // The sun stands between two ticks while it runs; the park takes and saves whole ones only.
  const now = () => Math.floor(clampTick(desk.t));

  /* ---------------------------------------------------------------- the strip */

  function draw() {
    desk.ui.strip(tab, tab ? find.items(tab) : [], tab === 'track' ? lines.rail : chosen);
    const { all, free } = tab === 'stalls' ? desk.park.friends() : { all: 0, free: 0 };
    desk.ui.bench(free, all);
  }

  /* ---------------------------------------------------------------- the sun */

  function pause() {
    if (desk.sun.running) paused = desk.t;
    desk.sun.run(false);
  }

  /** With empty hands a sun that ran goes on, unless it was moved meanwhile. */
  function resume() {
    if (chosen || held || scrap.open || lines.trains.isOpen || paused === null) return;
    if (paused === desk.t) desk.sun.run(true);
    paused = null;
  }

  /* ---------------------------------------------------------------- the light */

  function setMode() {
    desk.fingers.mode(chosen || held || scrap.open ? 'place' : drawing() ? 'draw' : 'look');
  }

  function dark() {
    desk.view.ghost(null);
    marks.lot();
  }

  /** What is picked up, lit where it stands. */
  function lightHeld() {
    const there = held && find.stayOf(held.id);
    if (!there) return;
    const [x, y] = cornerOf(there.stay, there.ride);
    lamp.show(held.kind, x, y, true, there.stay.face);
    lit = { ask: null };
  }

  /** The question that the finger asks at this point of the ground. @returns {Ask} */
  function question(tx, ty) {
    const way = face === undefined ? {} : { face };
    if (held) return { do: 'move', id: held.id, x: tx, y: ty, ...way };
    if (RIDES[chosen]) return { do: 'ride', kind: chosen, x: tx, y: ty, ...way };
    return { do: 'thing', kind: chosen, x: tx, y: ty, ...way };
  }

  /** Lights the place where it would come. @param {number} tx in tiles @param {number} ty */
  function light(tx, ty) {
    last = [tx, ty];
    lit = lamp.ask(question(tx, ty), held?.kind ?? chosen);
  }

  /* ---------------------------------------------------------------- doing it */

  /** @returns {{ made: number[] }|false} the answer when it was done */
  function ask(what, sound = 'build', heard = {}) {
    const tick = now();
    const answer = desk.park.ask(what, tick);
    if (answer.ok === false) {
      desk.say('refused', answer.why);
      desk.audio.sfx('no');
      return false;
    }
    desk.hush();
    desk.view.changed(answer.made.length ? answer.made : undefined);
    desk.audio.sfx(sound, heard);
    desk.keep();
    const ready = desk.replan(tick);
    // It was there before now: it ends what it is doing, and the sun hastens to that moment.
    if (what.do === 'move' && answer.made[0] !== what.id) {
      Promise.resolve(ready).then(() => desk.sun.hasten(desk.plan?.stands?.(what.id)[1] ?? 0));
    }
    draw();
    return answer;
  }

  /** Empties the hands and darkens the light. The kind of the strip stays chosen. */
  function drop() {
    held = null;
    last = null;
    face = undefined;
    lit = null;
    pick.forget();
    keyboard.forget();
    lines.trains.close();
    lines.stop();
    scrap.forget();
    dark();
    setMode();
    resume();
  }

  /** @param {string|null} kind */
  function choose(kind) {
    chosen = kind;
    drop();
    draw();
  }

  /** Does what is lit. */
  function commit() {
    // Put down where it was picked up, by the finger or by the nearest place: nothing happens, and no hammering.
    if (held && (!lit.ask || String(lit.middle) === String(find.middleOf(held)))) {
      const it = held;
      drop();
      select(it);
      return;
    }
    const moving = held;
    const what = lit.ask;
    const answer = ask(what);
    if (!answer) {
      // It stays in the hand, so that another place can be tried.
      dark();
      lit = null;
      lightHeld();
      friend.offer(what, (moved) => {
        if (chosen === moved.kind && ask(moved)) choose(null);
      });
      return;
    }
    dark();
    lit = null;
    // Flowers, trees and the like are without end: they stay in the hand for the next one.
    if (moving) drop();
    else if (THINGS[chosen]?.free) return;
    else choose(null);
    // It keeps its buttons: turning it is one tap away.
    select(find.found(answer.made[0]));
  }

  /** Picks up a ride or thing. A giant stays where she is; a train shows its bells and the bin. */
  function lift(what) {
    if (what.train !== undefined) return lines.trains.open(what.train, what.at);
    if (RIDES[what.kind]?.giant) return false;
    pause();
    chosen = null;
    held = what;
    scrap.forget();
    setMode();
    lightHeld();
    desk.audio.sfx('pick');
    draw();
    return true;
  }

  /** What a tap means: it is selected, a train shows its bells. */
  function select(what) {
    if (!what) return false;
    return what.train === undefined ? pick.select(what) : lines.trains.open(what.train, what.at);
  }

  /** What is in the hand turns where it is lit; what is selected turns where it stands. */
  function turn() {
    if (pick.id !== null) {
      pick.turn();
      return;
    }
    const kind = held?.kind ?? chosen;
    if (!last || !kind || !turns(kind)) return;
    face = (face ?? lamp.facing) ? 0 : 1;
    light(...last);
  }

  function onHeld(tx, ty) {
    const there = find.stayOf(held.id);
    return Boolean(there) && find.covers(there.stay, there.ride, tx, ty);
  }

  /** A long press selects what stands there, so that it comes along when the finger goes on. A tile of path gets the bin. */
  function hold(sx, sy) {
    if (chosen) return;
    const at = find.under(sx, sy);
    if (at && 'body' in at) return;
    if (at) {
      select(at);
      return;
    }
    const path = find.pathAt(...desk.painter.toTile(sx, sy));
    if (!path) return;
    pause();
    desk.audio.sfx('pick');
    scrap.show(path.tile);
    setMode();
  }

  /** The key that takes away: what is selected goes, and else what is under the marker is selected. */
  function away(sx, sy) {
    const at = find.under(sx, sy);
    if (at && 'body' in at) return;
    if (at && 'id' in at && at.id === pick.id) pick.remove();
    else if (at) select(at);
    else hold(sx, sy);
  }

  const scrap = createScrap(desk, marks, (tile) => {
    drop();
    ask({ do: 'unpath', tiles: [tile] }, 'remove');
  });
  const pick = createPick(desk, { find, marks, ask, drop, lift });
  const lines = createLines(desk, {
    find, marks, ask: (...what) => Boolean(ask(...what)), pause, resume, dark, tab: () => tab, close: () => { tab = null; choose(null); },
  });
  const lay = lines.lay;

  const keyboard = createKeyboard(desk, marks, {
    inHand: () => Boolean(chosen || held || scrap.open),
    doomed: () => scrap.open,
    drawing,
    /** Enter on what stands there selects it, and Enter once more takes it into the hand. */
    enter(sx, sy) {
      const at = find.under(sx, sy);
      if (!at || 'body' in at) return;
      if ('id' in at && at.id === pick.id) pick.carry();
      else select(at);
    },
    scrap: away,
    remove: () => scrap.take(),
    lay,
    light(tx, ty) {
      if (scrap.open) drop();
      if (chosen || held) light(tx, ty);
    },
    /** @returns {[number, number]|undefined} where it came, so that the marker can stand on it */
    putAt(tx, ty) {
      // Back on the spot it came from, and nothing was lit elsewhere: it is let go.
      if (held && !lit?.ask && onHeld(tx, ty)) {
        drop();
        return undefined;
      }
      light(tx, ty);
      const { middle } = lit;
      commit();
      return middle;
    },
    /** @param {boolean} line whether a line was being drawn */
    letGo(line) {
      if (!held && !scrap.open && !line && chosen) choose(null);
      else drop();
    },
  });

  return {
    get chosen() { return chosen ?? held?.kind ?? null; },
    draw,
    ask,
    /** @param {import('../contracts.js').Tab|null} next */
    tab(next) {
      tab = next;
      choose(null);
    },
    /** @param {string} kind a second tap puts it back */
    item(kind) {
      // Among the rails a card says what the next line draws.
      if (tab === 'track') {
        lines.choose(kind);
        drop();
        draw();
        return;
      }
      pause();
      const again = chosen === kind;
      if (!again) desk.audio.sfx('pick');
      choose(again ? null : kind);
    },
    /** A tap while nothing is chosen. @returns {boolean} false when it is meant for somebody who walks there */
    tap(sx, sy) {
      const free = !chosen && !held && !scrap.open;
      if (free && lines.trains.tap(sx, sy)) return true;
      const at = find.under(sx, sy);
      if (at && 'body' in at) {
        if (pick.id !== null) drop();
        return false;
      }
      if (!at && free && tab !== 'path' && lines.trains.tapRails(sx, sy)) return true;
      if (drawing()) {
        if (!at) lay([desk.painter.toTile(sx, sy)], true);
        return true;
      }
      if (at) return select(at);
      const had = pick.id !== null;
      if (had) drop();
      return had;
    },
    hold,
    grab: pick.grab,
    carry: pick.carry,
    hover(sx, sy, dragged = false) {
      keyboard.hide();
      if (!chosen && !held) return;
      const at = desk.painter.toTile(sx, sy);
      if (held && !dragged && onHeld(...at)) lightHeld();
      else light(...at);
    },
    place(sx, sy, dragged = false) {
      if (scrap.open) {
        if (!dragged && scrap.is(sx, sy)) scrap.take();
        else drop();
        return;
      }
      if (!chosen && !held) return;
      if (!lit) light(...desk.painter.toTile(sx, sy));
      commit();
    },
    /** A stroke in screen pixels, in the tabs of paths and coasters. @param {[number, number][]} points */
    line(points, done) {
      if (drawing()) lay(points.map(([sx, sy]) => desk.painter.toTile(sx, sy)), done);
    },
    /** @param {string} name see `FingerCallbacks.onKey` */
    key: (name) => (name === 'turn' ? turn() : keyboard.key(name)),
    /** The view was pushed, a second finger landed or a finger slid away: nothing stays lit under it. */
    cancel() {
      lines.stop();
      dark();
      lit = null;
      keyboard.hide();
      keyboard.forget();
      if (scrap.open) drop();
      else if (held) lightHeld();
      else if (pick.id !== null) pick.again();
      else if (!chosen) resume();
    },
    undo() {
      lines.stop(true);
      if (held || scrap.open || pick.id !== null || lines.trains.isOpen) drop();
      if (!desk.park.undo()) return;
      desk.view.changed();
      desk.audio.sfx('undo');
      desk.keep();
      desk.replan(now());
      draw();
    },
    close() {
      tab = null;
      paused = null;
      lines.reset();
      keyboard.hide();
      choose(null);
    },
  };
}
