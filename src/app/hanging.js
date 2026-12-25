/**
 * @file The balloons over the park: those of the plan that hang by now, each over its place or at the edge of the
 * screen with a hand pointing to it, and heard when a new one comes up. One hangs for a place, and it steps beside a
 * ride rather than hang in front of it.
 */
import { lotOf } from '../core/park/stays.js';
import { RIDES } from '../shared/catalog/index.js';
import { clearSpot } from '../ui/play/free.js';

/** @typedef {import('./game.js').Desk} Desk */

/** So near, in tiles, is the same ride or place. */
const PLACE = 6.5;
/** What a balloon covers round the point of its place, in pixels, and how far it goes to be beside a ride. */
const REACH = { left: 26, right: 34, up: 68, down: 0 };
const ASIDE = 150;
/** So much of a ride's box, at either side, is the grass beside its corners. */
const GRASS = 0.15;

/** The first balloon of each place: the list has the largest first. @param {import('../contracts.js').Balloon[]} list */
export const apart = (list) => list.reduce((kept, one) => {
  if (!kept.some((other) => Math.hypot(other.x - one.x, other.y - one.y) < PLACE)) kept.push(one);
  return kept;
}, /** @type {import('../contracts.js').Balloon[]} */ ([]));

/** Where the rides stand on the screen. @param {Desk} desk */
function rideBoxes(desk) {
  return (desk.park?.state.rides ?? []).filter((ride) => ride.until === undefined).map((ride) => {
    const { x, y, w, h } = lotOf(ride);
    const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    const points = [0, RIDES[ride.kind]?.tall ?? 2].flatMap((high) => corners.map(([u, v]) => desk.painter.toScreen(u, v, high)));
    const [xs, ys] = [points.map((point) => point[0]), points.map((point) => point[1])];
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const grass = (right - left) * GRASS;
    return { left: left + grass, right: right - grass, top: Math.min(...ys), bottom: Math.max(...ys) };
  });
}

/** Beside the rides that it would hang in front of, where that is not far. @param {[number, number]} at */
function aside(at, rides) {
  const screen = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  const free = clearSpot(at, REACH, screen, rides);
  return Math.hypot(free[0] - at[0], free[1] - at[1]) <= ASIDE ? free : at;
}

/** Balloons at once: fewer on a phone. */
const most = () => (Math.min(window.innerWidth, window.innerHeight) < 600 ? 2 : 3);

/**
 * @param {Desk} desk
 * @param {object} parts
 * @param {() => boolean} parts.quiet something lies on the screen that no balloon may cover
 * @param {(list: import('../contracts.js').Balloon[], quiet: boolean) => import('../contracts.js').Balloon[]} parts.pick
 *   which of them are shown (the first days hold some back)
 */
export function createHanging(desk, { quiet, pick }) {
  /** The balloons of the plan, gathered once for each plan and size of screen: that goes through every trouble. */
  const gathered = { plan: /** @type {Desk['plan']} */ (null), most: 0, list: /** @type {import('../contracts.js').Balloon[]} */ ([]) };
  function all() {
    const many = most();
    if (gathered.plan !== desk.plan || gathered.most !== many) {
      Object.assign(gathered, { plan: desk.plan, most: many, list: desk.plan?.balloons(many) ?? [] });
    }
    return gathered.list;
  }

  /** A grown-up can switch the balloons off; on the free island they are off until switched on. */
  const wanted = () => (desk.island.free ? desk.state().save.freeBalloons === true : desk.state().save.balloons !== false);

  /** The balloons of this park that have been heard coming up. @type {Set<string>} */
  const heard = new Set();

  return {
    /** Another park: what was heard in the last one does not count. */
    forget() {
      heard.clear();
    },
    /** On every frame. */
    draw() {
      const hidden = !wanted() || quiet();
      const shown = pick(hidden ? [] : apart(all().filter((balloon) => balloon.first <= desk.t)), hidden);
      for (const balloon of shown) {
        const key = `${balloon.need} ${balloon.first}`;
        if (!heard.has(key) && desk.sun.running) desk.audio.sfx('balloon');
        heard.add(key);
      }
      const rides = shown.length ? rideBoxes(desk) : [];
      desk.ui.balloons(shown.map((balloon) => {
        const [x, y] = desk.painter.toScreen(balloon.x, balloon.y, 1.5);
        // The play screen moves it where no button is (ui/play/balloons.js).
        const off = x < 0 || x > window.innerWidth || y < 0 || y > window.innerHeight;
        return { balloon, at: off ? /** @type {[number, number]} */ ([x, y]) : aside([x, y], rides), edge: off };
      }));
    },
  };
}
