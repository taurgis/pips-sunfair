/**
 * @file Putting down, moving and taking back. What lights up is what letting go does: the light is a question to
 * `park.can`, and letting go asks `park.ask` exactly that question.
 *
 * In the hand is at most one of these: a kind from the strip (`chosen`), a ride or thing that was picked up
 * (`held`), or, after a long press, a tile of path for which the bin asks a second tap (building-scrap.js). What a tap
 * chooses is in building-pick.js.
 */
import { lotOf } from '../core/park/stays.js';
import { RIDES, THINGS } from '../shared/catalog/index.js';
import { createMarks } from '../input/marks.js';
import { freeOf } from '../ui/play/free.js';
import { createAsk } from './building-ask.js';
import { createFind, questionFor } from './building-find.js';
import { createFriend } from './building-friend.js';
import { createKeyboard } from './building-keys.js';
import { createLight } from './building-light.js';
import { createLines } from './building-lines.js';
import { createPick, turnable } from './building-pick.js';
import { createReachLight } from './building-reach.js';
import { createScrap } from './building-scrap.js';
import { firstCart, showTray } from './building-tray.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Face} Face */
/** @typedef {import('./building-find.js').Found} Found */

/** @param {Desk} desk @param {ReturnType<typeof createMarks>} [marks] */
export function createBuilding(desk, marks = createMarks(() => desk.ui.root, () => freeOf(desk.ui?.root))) {
  const find = createFind(desk);
  const friend = createFriend(desk, find);
  const lamp = createLight(desk, marks, friend);
  const { dark } = lamp;
  const reach = createReachLight(desk);
  /** @type {import('../contracts.js').Tab|null} */
  let tab = null;
  /** @type {string|null} */
  let chosen = null;
  /** @type {Extract<Found, { id: number }>|null} */
  let held = null;
  /** The way that the child gave to what is in the hand: then the park does not choose it any more. @type {Face|undefined} */
  let face;
  /** Something in the park is chosen, or was put down: the tray is closed. */
  let folded = false;
  /** Where the light was asked for last. @type {[number, number]|null} */
  let last = null;
  /** @type {import('./building-light.js').Lit|null} */
  let lit = null;
  const drawing = () => tab === 'path' || tab === 'track';
  /* ---------------------------------------------------------------- the strip */
  function draw() {
    showTray(desk, { tab, items: tab ? find.items(tab) : [], picked: drawing() ? lines.show() : chosen, folded });
  }

  /* ---------------------------------------------------------------- the park and the sun */

  const park = createAsk(desk, draw);
  const { ask, pause } = park;
  /** A sun that ran goes on when the hands are empty. */
  const resume = () => park.resume(Boolean(chosen || held || scrap.open || lines.trains.isOpen));

  /* ---------------------------------------------------------------- the light */

  function setMode() {
    desk.fingers.mode(chosen || held || scrap.open ? 'place' : drawing() ? 'draw' : 'look');
  }

  /** What is picked up, lit where it stands. */
  function lightHeld() {
    const there = held && find.stayOf(held.id);
    if (!there) return;
    const { x, y } = lotOf(there.stay);
    lamp.show(held.kind, x, y, true, there.stay.face);
    lit = { ask: null };
  }

  /** Lights the place where it would come. @param {number} tx in tiles @param {number} ty */
  function light(tx, ty) {
    last = [tx, ty];
    lit = lamp.ask(questionFor({ held, chosen, face }, tx, ty), held?.kind ?? chosen);
  }

  /* ---------------------------------------------------------------- doing it */

  /** Empties the hands and darkens the light. The kind of the strip stays chosen. */
  function drop() {
    held = null;
    last = null;
    face = undefined;
    lit = null;
    lamp.left = null;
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
    // Put down where it was picked up, the same way round: nothing happens, no hammering. A turn on the spot is a change.
    const turned = () => face !== undefined && face !== (find.stayOf(held.id).stay.face ?? 0);
    if (held && (!lit.ask || (String(lit.middle) === String(find.middleOf(held)) && !turned()))) {
      const it = held;
      drop();
      select(it);
      return;
    }
    const moving = held;
    const what = lit.ask;
    const answer = ask(what);
    if (!answer) {
      // It stays in the hand, so that another place can be tried: what is moved goes back, what is new stays red.
      if (moving) dark();
      else lamp.left = { at: last, kind: lit.kind, lot: lit.lot };
      lit = null;
      if (moving) lightHeld();
      friend.offer(what, (moved) => {
        folded = true;
        if (chosen === moved.kind && ask(moved)) choose(null);
      });
      return;
    }
    lamp.left = null;
    dark();
    lit = null;
    // Flowers, trees and the like are without end: they stay in the hand for the next one.
    if (moving) drop();
    else if (THINGS[chosen]?.free) return;
    else {
      // Back to watching; on the first morning the rides stay while there are more.
      folded = !firstCart(desk, tab);
      choose(null);
    }
    // It keeps its buttons: turning it is one tap away.
    select(find.found(answer.made[0]));
  }

  function shut() {
    folded = true;
    draw();
  }

  /** Something was chosen in the park: the tray closes. */
  function fold() {
    pick.claim();
    shut();
  }

  /** Picks up a ride or thing. A giant stays where she is; a train shows its bells and the bin. */
  function lift(what) {
    if (what.train !== undefined) return lines.trains.open(what.train, what.at);
    if (RIDES[what.kind]?.giant) return false;
    pause();
    chosen = null;
    held = what;
    folded = true;
    scrap.forget();
    setMode();
    lightHeld();
    desk.audio.sfx('pick');
    draw();
    return true;
  }

  /** What a tap means: it is chosen, a train shows its bells. */
  function select(what) {
    if (!what) return false;
    return what.train === undefined ? pick.select(what) : lines.trains.open(what.train, what.at);
  }

  /** The same for a finger or a key: what it chose closes the tray. */
  function tapped(what) {
    if (!select(what)) return false;
    if (what.train === undefined) { fold(); pick.show(what); }
    return true;
  }

  /** What is in the hand turns where it is lit; what is chosen turns where it stands. */
  function turn() {
    if (pick.id !== null) {
      pick.turn();
      return;
    }
    const kind = held?.kind ?? chosen;
    if (!last || !turnable(kind)) return;
    face = /** @type {Face} */ (((face ?? lamp.facing) + 1) % 4);
    light(...last);
  }

  function onHeld(tx, ty) {
    const there = find.stayOf(held.id);
    return Boolean(there) && find.covers(there.stay, tx, ty);
  }

  /** A long press chooses what stands there, so that it comes along when the finger goes on. A tile of path gets the bin. */
  function hold(sx, sy) {
    // What is in the hand holds on to this finger: it comes along when the finger goes on, and is put down when it leaves.
    if (chosen || held) desk.audio.sfx('pick');
    if (chosen || held || scrap.open || lines.holds(sx, sy)) return;
    const at = find.under(sx, sy);
    if (at && 'body' in at) return;
    if (at) {
      tapped(at);
      return;
    }
    const path = find.pathAt(...desk.painter.toTile(sx, sy));
    if (!path) return;
    pause();
    desk.audio.sfx('pick');
    scrap.show(path.tile);
    setMode();
  }

  /** The key that takes away: what is chosen goes, and else what is under the marker is chosen. @param {[number, number]|null} point */
  function away(point) {
    if (pick.id !== null) {
      pick.remove();
      return;
    }
    if (!point) return;
    const at = find.under(...point);
    if (at && 'body' in at) return;
    if (at) tapped(at);
    else hold(...point);
  }

  const scrap = createScrap(desk, marks, (tile) => {
    drop();
    ask({ do: 'unpath', tiles: [tile] }, 'remove');
  });
  const pick = createPick(desk, { find, marks, ask, drop, lift, chosen: fold });
  const lines = createLines(desk, {
    find, marks, ask: (...what) => Boolean(ask(...what)), pause, resume, dark, tab: () => tab, close: () => { tab = null; choose(null); },
  });
  const lay = lines.lay;

  const keyboard = createKeyboard(desk, marks, {
    inHand: () => Boolean(chosen || held || scrap.open),
    doomed: () => scrap.open,
    drawing,
    /** Enter on what stands there chooses it, and Enter once more takes it into the hand. */
    enter(sx, sy) {
      const at = find.under(sx, sy);
      if (!at || 'body' in at) return;
      if ('id' in at && at.id === pick.id) pick.carry();
      else tapped(at);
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
      if (held && !lit?.ask && onHeld(tx, ty)) return void drop();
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

  /** A step back or forward: what is in the hand is let go first. @param {'undo'|'redo'} way */
  const turnBack = (way) => {
    lines.stop(true);
    if (held || scrap.open || pick.id !== null || lines.trains.isOpen || lamp.left) drop();
    park.step(way);
  };

  return {
    get chosen() { return chosen ?? held?.kind ?? null; },
    get drawing() { return drawing(); }, // the next tap lays path or rails
    /** Something is in the child's hand, or chosen by them. */
    get holds() { return Boolean(chosen || held || scrap.open || lines.trains.isOpen || pick.own); },
    /** On a frame: what it reaches lights up. And lets go of what was only just put down, once nothing was done for a while, or at once. */
    tidy(dt) {
      if (pick.step(dt)) drop();
      const id = held?.id ?? pick.id;
      if (dt !== undefined) reach.step({ kind: chosen ?? held?.kind ?? find.stayOf(id)?.stay.kind, id, hand: Boolean(chosen || held), ...lit });
    },
    draw,
    ask,
    /** @param {import('../contracts.js').Tab|null} next */
    tab(next) {
      [tab, folded] = [next, false];
      find.reorder();
      // The row also closes by itself, when the cart is empty: what was just put down keeps its buttons.
      const [kept, mine] = next === null ? [pick.id, pick.own] : [null, false];
      choose(null);
      if (kept !== null && select(find.found(kept)) && mine) pick.claim();
    },
    /** @param {string} kind a second tap puts it back */
    item(kind) {
      folded = false;
      // Among the rails and on the path tab a card says what the next line draws.
      if (drawing()) {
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
      // A tap anywhere else in the park lets go of what is chosen, and does nothing more.
      const had = pick.id !== null;
      if (at && 'body' in at) {
        if (had) drop();
        return false;
      }
      if (!at && free && !had && tab !== 'path' && lines.trains.tapRails(sx, sy)) return true;
      if (drawing() && !had) {
        if (!at) lay([desk.painter.toTile(sx, sy)], true);
        return true;
      }
      if (at) return tapped(at);
      if (had) {
        drop();
        fold();
      } else if (free && !firstCart(desk, tab)) shut();
      return had;
    },
    hold,
    /** Whether a finger that lands here takes along what is chosen, or what is in the hand. */
    grab: (sx, sy) => pick.grab(sx, sy, held ?? lamp.left ?? undefined),
    get train() { return lines.trains.openId; },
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
      else if (lamp.left) light(...lamp.left.at);
      else if (pick.id !== null) pick.again();
      else if (!chosen) resume();
    },
    undo: () => turnBack('undo'), redo: () => turnBack('redo'),
    close() {
      tab = null;
      folded = true;
      park.forgetPause();
      lines.reset();
      keyboard.hide();
      choose(null);
    },
  };
}
