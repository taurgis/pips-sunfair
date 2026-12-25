/**
 * @file Putting down, moving and taking back. What lights up is what letting go does: the light is a question to
 * `park.can`, and letting go asks `park.ask` exactly that question.
 *
 * In the hand is at most one of these: a kind from the strip (`chosen`), a ride or thing that was picked up
 * (`held`), or, after a long press, what the bin asks a second tap for (`doomed`).
 */
import { t } from '../i18n/index.js';
import { RIDES, THINGS } from '../shared/catalog/index.js';
import { clampTick } from '../shared/clock.js';
import { tileOf } from '../shared/iso.js';
import { createMarks } from '../input/marks.js';
import { cornerOf, createFind, sizeOf } from './building-find.js';
import { createKeyboard } from './building-keys.js';
import { createLines } from './building-lines.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Ask} Ask */
/** @typedef {import('./building-find.js').Found} Found */

/**
 * @param {Desk} desk
 * @param {ReturnType<typeof createMarks>} [marks]
 */
export function createBuilding(desk, marks = createMarks(() => desk.ui.root)) {
  const find = createFind(desk);
  /** @type {import('../contracts.js').Tab|null} */
  let tab = null;
  /** @type {string|null} */
  let chosen = null;
  /** @type {Extract<Found, { id: number }>|null} */
  let held = null;
  /** @type {Found|null} */
  let doomed = null;
  /** What letting go would do, and the middle of the place that it would take. @type {{ ask: Ask|null, middle?: [number, number] }|null} */
  let lit = null;
  /** When building stopped a sun that ran: the tick at which it stood. */
  let paused = null;
  const drawing = () => tab === 'path' || tab === 'track';
  // The sun stands between two ticks while it runs; the park takes and saves whole ones only.
  const now = () => Math.floor(clampTick(desk.t));

  /* ---------------------------------------------------------------- the strip */

  function draw() {
    desk.ui.strip(tab, tab ? find.items(tab) : [], tab === 'track' ? lines.show() : chosen);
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
    if (chosen || held || doomed || lines.trains.isOpen || paused === null) return;
    if (paused === desk.t) desk.sun.run(true);
    paused = null;
  }

  /* ---------------------------------------------------------------- the light */

  function setMode() {
    desk.fingers.mode(chosen || held || doomed ? 'place' : drawing() ? 'draw' : 'look');
  }

  /** The picture of what comes, and the edge of the tiles that it takes. */
  function showGhost(kind, x, y, fits) {
    desk.view.ghost({ kind, x, y, fits });
    const [w, h] = sizeOf(kind);
    marks.lot(() => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => desk.painter.toScreen(u, v)), fits);
  }

  function dark() {
    desk.view.ghost(null);
    marks.lot();
  }

  /** What is picked up, lit where it stands. */
  function lightHeld() {
    const there = held && find.stayOf(held.id);
    if (!there) return;
    showGhost(held.kind, ...cornerOf(there.stay, there.ride), true);
    lit = { ask: null };
  }

  /** The question that the finger asks at this point of the ground. @returns {Ask} */
  function question(tx, ty) {
    if (held) return { do: 'move', id: held.id, x: tx, y: ty };
    if (RIDES[chosen]) return { do: 'ride', kind: chosen, x: tx, y: ty };
    return { do: 'thing', kind: chosen, x: tx, y: ty };
  }

  /** What `what` would do with the friend of the least busy stall moving over, when the bench is empty. */
  function withFriend(what) {
    const from = what.do === 'thing' ? find.lender() : undefined;
    return from === undefined ? null : { ...what, from };
  }

  /** Lights the place where it would come. @param {number} tx in tiles @param {number} ty */
  function light(tx, ty) {
    const what = question(tx, ty);
    const kind = held?.kind ?? chosen;
    let answer = desk.park.can(what);
    // Without a friend the place is still shown: letting go asks whether one may move over.
    if (answer.ok === false && answer.why === 'no-friend') answer = desk.park.can(withFriend(what) ?? what);
    if (answer.ok && answer.lot) showGhost(kind, answer.lot.x, answer.lot.y, true);
    else {
      const [w, h] = sizeOf(kind);
      showGhost(kind, Math.round(tx - w / 2), Math.round(ty - h / 2), answer.ok);
    }
    if (answer.ok === false && answer.where) marks.over(answer.where, (u, v, high) => desk.painter.toScreen(u, v, high));
    const lot = answer.ok ? answer.lot : undefined;
    lit = { ask: what, ...(lot ? { middle: /** @type {[number, number]} */ ([lot.x + lot.w / 2, lot.y + lot.h / 2]) } : {}) };
  }

  /* ---------------------------------------------------------------- doing it */

  /** @returns {boolean} whether it was done */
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
    desk.replan(tick);
    draw();
    return true;
  }

  /** Empties the hands and darkens the light. The kind of the strip stays chosen. */
  function drop() {
    held = null;
    doomed = null;
    lit = null;
    keyboard.forget();
    lines.trains.close();
    lines.stop();
    marks.bin();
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
      drop();
      return;
    }
    const moving = held;
    const what = lit.ask;
    if (!ask(what)) {
      // It stays in the hand, so that another place can be tried.
      dark();
      lit = null;
      lightHeld();
      offerFriend(what);
      return;
    }
    dark();
    lit = null;
    // Flowers, trees and the like are without end: they stay in the hand for the next one.
    if (moving) drop();
    else if (!THINGS[chosen]?.free) choose(null);
  }

  /** An empty bench: Pip offers the friend with the least to do, with a yes beside his words. */
  function offerFriend(what) {
    const moved = withFriend(what);
    const from = moved && desk.park.state.things.find((thing) => thing.id === moved.from);
    if (!from || desk.park.can(what).ok || !desk.park.can(moved).ok) return;
    desk.ui.say({ key: 'play.refuse.no-friend' }, {
      offer: {
        kind: from.kind,
        onYes() {
          if (chosen === what.kind && ask(moved)) choose(null);
        },
      },
    });
  }

  /** Picks up a ride or thing. A giant stays where she is; a train shows its bells and the bin. */
  function lift(what) {
    if (what.train !== undefined) return lines.trains.open(what.train, what.at);
    if (RIDES[what.kind]?.giant) return false;
    pause();
    chosen = null;
    held = what;
    doomed = null;
    marks.bin();
    setMode();
    lightHeld();
    desk.audio.sfx('pick');
    draw();
    return true;
  }

  function remove() {
    const what = doomed;
    held = null;
    drop();
    if (what.tile !== undefined) ask({ do: 'unpath', tiles: [what.tile] }, 'remove');
    else ask({ do: 'remove', id: what.id }, 'remove');
  }

  /** Shows the bin over it: the next tap on it, or on the bin, takes it away. */
  function doom(what) {
    if (what.tile === undefined && !lift(what)) return;
    if (what.tile !== undefined) {
      pause();
      desk.audio.sfx('pick');
    }
    doomed = what;
    setMode();
    marks.bin({
      at: () => {
        const [x, y] = find.middleOf(what) ?? [0, 0];
        return desk.painter.toScreen(x, y, what.tile === undefined ? (RIDES[what.kind]?.tall ?? 2) : 0.5);
      },
      label: t('input.remove'),
      onRemove: () => doomed === what && remove(),
    });
  }

  /** Whether a tap at this point means what the bin stands for. */
  function onDoomed(sx, sy) {
    if (doomed.tile !== undefined) return tileOf(...desk.painter.toTile(sx, sy)) === doomed.tile;
    const at = find.under(sx, sy);
    return Boolean(at && 'id' in at && at.id === doomed.id);
  }

  function onHeld(tx, ty) {
    const there = find.stayOf(held.id);
    return Boolean(there) && find.covers(there.stay, there.ride, tx, ty);
  }

  /** A long press: the bin comes. */
  function hold(sx, sy) {
    if (chosen || lines.holds(sx, sy)) return;
    const at = find.under(sx, sy);
    if (at && 'body' in at) return;
    if (at && 'train' in at) {
      lines.trains.open(at.train, at.at);
      return;
    }
    const what = at && !('body' in at) ? at : find.pathAt(...desk.painter.toTile(sx, sy));
    if (what) doom(what);
  }

  const lines = createLines(desk, { find, marks, ask, pause, resume, dark, tab: () => tab, close: () => { tab = null; choose(null); } });
  const lay = lines.lay;

  const keyboard = createKeyboard(desk, marks, {
    inHand: () => Boolean(chosen || held || doomed),
    doomed: () => Boolean(doomed),
    drawing,
    under: find.under,
    lift,
    hold,
    remove,
    lay,
    light(tx, ty) {
      if (doomed) drop();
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
      if (!held && !doomed && !line && chosen) choose(null);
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
      const free = !chosen && !held && !doomed;
      if (free && lines.trains.tap(sx, sy)) return true;
      const at = find.under(sx, sy);
      if (at && 'body' in at) return false;
      if (!at && free && tab !== 'path' && lines.trains.tapRails(sx, sy)) return true;
      if (drawing()) {
        if (!at) lay([desk.painter.toTile(sx, sy)], true);
        return true;
      }
      return Boolean(at && !('body' in at)) && lift(/** @type {Extract<Found, { id: number }>} */ (at));
    },
    hold,
    hover(sx, sy, dragged = false) {
      keyboard.hide();
      if (doomed) {
        // A finger that carries it away did not mean the bin. A path tile cannot be carried.
        if (!dragged || !held) return;
        doomed = null;
        marks.bin();
      }
      if (!chosen && !held) return;
      const at = desk.painter.toTile(sx, sy);
      if (held && !dragged && onHeld(...at)) lightHeld();
      else light(...at);
    },
    place(sx, sy, dragged = false) {
      if (doomed) {
        if (!dragged && onDoomed(sx, sy)) remove();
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
    key: (name) => keyboard.key(name),
    /** The view was pushed, a second finger landed or a finger slid away: nothing stays lit under it. */
    cancel() {
      lines.stop();
      dark();
      lit = null;
      keyboard.hide();
      keyboard.forget();
      if (doomed) drop();
      else if (held) lightHeld();
      else if (!chosen) resume();
    },
    undo() {
      lines.stop(true);
      if (held || doomed || lines.trains.isOpen) drop();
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
