/**
 * @file Follow somebody: the view comes close and walks along all day, an arrow stays over their head and a small card
 * says who it is. When the day is worked out anew it walks on with the same one. Who goes home is waved off, and the
 * view goes back to where the child was looking.
 */
import { fromPixel, toPixel } from '../shared/iso.js';
import { createArrow } from '../ui/play/arrow.js';
import { isCalm } from '../ui/base/calm.js';
import { cardOf } from './follow-card.js';

/** @typedef {import('./game.js').Desk} Desk */

/** So far, in tiles, somebody may be from where they just were in the day of before: one step. */
export const STEP = 1;

/** As close as it comes to whoever is followed: twice the zoom of a new visit, as far as the view goes. @param {number} width of the screen */
const closeUp = (width) => (width < 700 ? 1.4 : 1.6);
/** A second takes this much of the way that is left to the new zoom, as an exponent. */
const PACE = 4;
/** On a phone on its side the card stands beside them: half its width, in pixels of the screen. */
const BESIDE_CARD = 156;
/** So long, in seconds, the card says goodbye to who has left the park, before it closes. */
export const BYE = 2.5;

/**
 * Where the middle of the view has to be so that somebody stands a little above the middle of the screen, clear of the
 * card. Somebody high up, on a wheel, is kept in sight up there.
 * @param {import('../contracts.js').Camera} camera @param {[number, number, number?]} spot
 * @param {{ seen?: (x: number, y: number) => number[], back?: (x: number, y: number) => number[] }} [round] a turned view
 * @returns {[number, number]}
 */
export function aim(camera, [x, y, height = 0], { seen = (u, v) => [u, v], back = (u, v) => [u, v] } = {}) {
  const { innerWidth: width, innerHeight: tall } = window;
  const beside = width > tall && tall < 500 ? BESIDE_CARD : 0;
  const [u, v] = seen(x, y);
  const [px, py] = toPixel(u, v, height);
  return /** @type {[number, number]} */ (back(...fromPixel(px + beside / camera.zoom, py + (beside ? 0 : tall * 0.1) / camera.zoom)));
}

/** @param {Desk} desk */
export function createFollow(desk) {
  /** @type {number|null} */
  let who = null;
  /** The day that `person` is from. @type {import('../contracts.js').DayPlan|null} */
  let plan = null;
  /** @type {import('../contracts.js').Visitor|null} */
  let person = null;
  /** What the card shows, to tell when to draw it again. */
  let shown = '';
  const at = /** @type {import('../contracts.js').Whereabouts} */ ({});
  /** The zoom from before, to go back to; and the one that the view is on its way to. */
  let returnTo = /** @type {number|null} */ (null);
  let zoomTo = /** @type {number|null} */ (null);
  /** The zoom as it was left here: another one is a child who pinches, or the game looking elsewhere. */
  let zoomed = 0;
  /** Where the middle of the view was before walking along. @type {[number, number]|null} */
  let stood = null;
  /** The way back there: where to, and where the view was left on the way. @type {{ to: number[], at: number[] }|null} */
  let home = null;
  /** How long who is followed has been out of the park, in seconds. */
  let gone = 0;
  const arrow = createArrow(() => /** @type {Element|null} */ (desk.ui?.root?.parentNode));
  desk.view.mark?.(arrow);

  function towards(zoom) {
    zoomTo = zoom;
    zoomed = desk.camera.value.zoom;
  }

  /** A step of the way to the new zoom; in calm motion there at once. */
  function glide(dt) {
    if (zoomTo === null) return;
    const { value } = desk.camera;
    if (value.zoom !== zoomed) {
      zoomTo = null;
      return;
    }
    const next = isCalm() ? zoomTo : value.zoom + (zoomTo - value.zoom) * (1 - Math.exp(-PACE * dt));
    zoomed = Math.abs(zoomTo - next) < 0.01 ? zoomTo : next;
    value.zoom = zoomed;
    if (zoomed === zoomTo) zoomTo = null;
  }

  /** A step of the way back; in calm motion there at once. A child who pushes the park takes it over. */
  function goBack(dt) {
    if (!home) return;
    const { value } = desk.camera;
    const [x, y] = home.to;
    const [left, top] = home.at;
    if (value.x !== left || value.y !== top) {
      home = null;
      return;
    }
    const part = 1 - Math.exp(-PACE * dt);
    const there = isCalm() || Math.hypot(x - value.x, y - value.y) < 0.05;
    desk.camera.centre(there ? x : value.x + (x - value.x) * part, there ? y : value.y + (y - value.y) * part);
    home = there ? null : { to: home.to, at: [value.x, value.y] };
  }

  /** Whether who is followed has been through the gate, and is gone for today. */
  function hasLeft() {
    const legs = person?.legs;
    return Boolean(legs?.length) && desk.t >= legs[legs.length - 1].to;
  }

  /** The card closes by itself, and the view shows the park again. */
  function seeOff() {
    const to = stood;
    follow(null);
    const { value } = desk.camera;
    if (to) home = { to, at: [value.x, value.y] };
  }

  const same = (other) => other.animal === person?.animal && other.look % 3 === person.look % 3;

  /** The card was made for this: nothing on it changes between two ticks. */
  let made = '';

  /** Draws the card, when something on it changed. */
  function card() {
    if (who === null) return;
    const key = `${who} ${Math.floor(desk.t)} ${plan ? 1 : 0}`;
    if (key === made) return;
    made = key;
    const mood = plan?.where(who, desk.t, at)?.mood ?? null;
    const next = person
      ? cardOf(plan, person, desk.t, mood === 'glad' ? null : mood)
      : { n: who, book: [], done: 0, now: { key: 'play.say.watching' } };
    const text = JSON.stringify(next);
    if (text === shown) return;
    shown = text;
    desk.ui.guest(next);
  }

  function meet(n) {
    plan = desk.plan;
    person = n !== null && plan && n < plan.count ? plan.visitor(n) : null;
  }

  /** @param {number|null} n @param {number|null} [from] the zoom to go back to, when not the one of now */
  function follow(n, from = null) {
    if (n !== null) {
      if (who === null) {
        returnTo = from ?? desk.camera.value.zoom;
        stood = [desk.camera.value.x, desk.camera.value.y];
      }
      towards(Math.max(desk.camera.value.zoom, closeUp(window.innerWidth)));
    } else if (returnTo !== null) {
      towards(returnTo);
      returnTo = null;
    }
    who = n;
    home = null;
    gone = 0;
    desk.view.follow(n);
    if (n === null) arrow(null);
    meet(n);
    shown = '';
    made = '';
    if (n === null) desk.ui.guest(null);
    else card();
    desk.buttons();
  }

  /** How far somebody of the new day is from where the followed one just was. */
  function far(next, n, spot) {
    const found = next.where(n, desk.t, at);
    return found ? Math.hypot(found.x - spot[0], found.y - spot[1]) : Infinity;
  }

  /**
   * The day is worked out anew. What was stays, so the followed one is where they just were, under their number or,
   * when others came in before them, another one.
   */
  function again() {
    const next = /** @type {import('../contracts.js').DayPlan} */ (desk.plan);
    const before = plan?.where(/** @type {number} */ (who), desk.t, at);
    const spot = before ? [before.x, before.y] : null;
    let found = who !== null && who < next.count && same(next.visitor(who)) ? who : null;
    if (spot && (found === null || far(next, found, spot) > STEP)) {
      let near = STEP;
      for (let n = 0; n < next.count; n++) {
        const distance = far(next, n, spot);
        if (distance <= near && same(next.visitor(n))) [found, near] = [n, distance];
      }
    }
    if (found === null) {
      follow(null);
      return;
    }
    who = found;
    made = '';
    meet(found);
    desk.view.follow(found);
  }

  return {
    get who() { return who; },
    /** The zoom that closing the card goes back to. */
    get from() { return returnTo; },
    follow,
    /** Lets go and is back at the zoom from before at once, for who takes the view over next. */
    leave() {
      follow(null);
      if (zoomTo !== null) desk.camera.value.zoom = zoomTo;
      zoomTo = null;
    },
    tap(sx, sy) {
      const hit = desk.view.hit(sx, sy);
      if (hit.kind === 'visitor') follow(hit.n);
      else if (who !== null) follow(null);
    },
    /** @param {number} [dt] seconds since the last one */
    step(dt = 0) {
      glide(dt);
      goBack(dt);
      if (who === null) return;
      if (desk.plan !== plan && desk.plan) {
        if (person) again();
        else meet(who);
        if (who === null) return;
      }
      card();
      gone = hasLeft() ? gone + dt : 0;
      if (gone >= BYE) {
        seeOff();
        return;
      }
      const spot = desk.view.spotOf(who, desk.t);
      if (spot) desk.camera.centre(...aim(desk.camera.value, spot, desk.painter));
    },
  };
}
