/**
 * @file The balloons over the park: those of the plan that hang by now, each over its place or at the edge of the
 * screen with a hand pointing to it, and heard when a new one comes up. One hangs for a place, and it steps beside a
 * ride rather than hang in front of it. One that is helped goes its own way (gladness.js); one that was tapped hangs on
 * while the sun is back before its moment, so that it can be helped there.
 */
import { lotOf } from '../core/park/stays.js';
import { RIDES, THINGS } from '../shared/catalog/index.js';
import { N } from '../shared/iso.js';
import { isCalm } from '../ui/base/calm.js';
import { clearSpot } from '../ui/play/free.js';
import { createGladness } from './gladness.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Balloon} Balloon */

/** So near, in tiles, is the same ride or place. */
const PLACE = 6.5;
/** What a balloon covers round the point of its place, in pixels, and how far it goes to be beside a ride. */
const REACH = { left: 26, right: 34, up: 68, down: 0 };
const ASIDE = 150;
/** So much of a ride's box, at either side, is the grass beside its corners. */
const GRASS = 0.15;

/** The first balloon of each place: the list has the largest first. @param {Balloon[]} list */
export const apart = (list) => list.reduce((kept, one) => {
  if (!kept.some((other) => Math.hypot(other.x - one.x, other.y - one.y) < PLACE)) kept.push(one);
  return kept;
}, /** @type {Balloon[]} */ ([]));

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

/** Balloons at once that nothing helps yet: fewer on a phone. */
const most = () => (Math.min(window.innerWidth, window.innerHeight) < 600 ? 2 : 3);

/** The same balloon in every plan of the day: what was, stays, so the first who missed it stays the first. */
const keyOf = (/** @type {Balloon} */ balloon) => `${balloon.need} ${balloon.first}`;

/** From this tick, 19:00, a stall hardly serves anybody any more that day: a balloon would ask for what nobody can do. */
const LATE = 1100;

/** Whether it hangs at tick t: one that is helped until the first has it. @param {Balloon} balloon @param {number} t */
export const hangs = ({ first, help }, t) => first <= t && t < (help ? help.until : LATE);

/** How long a balloon hops that nothing was done for, in seconds. */
const HOPS = 0.8;

/** Whether this kind helps against that need. */
const helps = (kind, need) => THINGS[kind]?.serves === need || Boolean(THINGS[kind]?.helps?.includes(need));

/**
 * @param {Desk} desk
 * @param {object} parts
 * @param {() => boolean} parts.quiet something lies on the screen that no balloon may cover
 * @param {() => string|null} parts.inHand the kind that is in the hand: then only the balloons that it helps are there
 * @param {(list: Balloon[], quiet: boolean) => Balloon[]} parts.pick which of them are shown (the first days hold some back)
 */
export function createHanging(desk, { quiet, inHand, pick }) {
  const gladness = createGladness(desk, { calm: isCalm });
  /** The balloons of the plan, gathered once for each plan and size of screen: that goes through every trouble. */
  const gathered = { plan: /** @type {Desk['plan']} */ (null), most: 0, list: /** @type {Balloon[]} */ ([]) };
  /** Those that have hung in this park. One that was helped before anybody saw it does not come up any more. @type {Set<string>} */
  const hung = new Set();
  /** What hangs now, as it was handed to the screen. @type {Balloon[]} */
  let shown = [];
  /** The one that was tapped. @type {Balloon|null} */
  let asked = null;
  /** The things of the last plan, and a balloon that hops because the newest of them does nothing for it. */
  let things = /** @type {Set<number>|null} */ (null);
  const hop = { key: '', left: 0 };
  /** Where they were drawn last, as places in the park: there they stay while the sun rolls back. */
  let placed = /** @type {ReturnType<typeof gladness.place>} */ ([]);

  function all() {
    const many = most();
    if (gathered.plan !== desk.plan || gathered.most !== many) {
      Object.assign(gathered, { plan: desk.plan, most: many, list: desk.plan?.balloons(many) ?? [] });
      if (asked && desk.plan) {
        const help = desk.plan.answer?.(asked, asked.lead);
        asked = { ...asked, help: help ?? undefined };
      }
      news();
    }
    return gathered.list;
  }

  /** Something was put down: where it helps nobody, the nearest balloon that it was meant for says where it is. */
  function news() {
    const today = (desk.plan?.input.things ?? []).filter((thing) => thing.opens > 0);
    const fresh = things && today.find((thing) => !things.has(thing.id));
    things = new Set(today.map((thing) => thing.id));
    if (!fresh || !shown.length) return;
    const [x, y] = [(fresh.tile % N) + 0.5, Math.floor(fresh.tile / N) + 0.5];
    if ([...gathered.list, ...(asked ? [asked] : [])].some((one) => one.help?.thing === fresh.id)) return;
    const [nearest] = shown.filter((one) => !one.help && helps(fresh.kind, one.need))
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    if (nearest) Object.assign(hop, { key: keyOf(nearest), left: HOPS });
  }

  /** The tapped one hangs on until its own moment has come, or until the first of it has what they wanted. */
  function waiting() {
    if (!asked) return [];
    const { help, lead, first } = asked;
    if (desk.t < lead - 1 || desk.t >= (help ? help.until : first)) asked = null;
    return asked ? [asked] : [];
  }

  /** Those of this moment: a balloon that is helped only until the first has it. */
  function now() {
    const list = all().filter((one) => hangs(one, desk.t) && (!one.help || hung.has(keyOf(one))));
    return apart([...waiting(), ...list.filter((one) => one.help), ...list.filter((one) => !one.help)]);
  }

  /** A grown-up can switch the balloons off; on the free island they are off until switched on. */
  const wanted = () => (desk.island.free ? desk.state().save.freeBalloons === true : desk.state().save.balloons !== false);

  return {
    /** Another park: what hung in the last one does not count. */
    forget() {
      hung.clear();
      shown = [];
      placed = [];
      asked = null;
      things = null;
      gladness.forget();
    },
    /** What hangs now, in the order of the screen: `balloon-0` is the first. */
    get shown() { return shown; },
    /** A balloon was tapped, and the sun is back before its moment. @param {Balloon} balloon */
    ask(balloon) {
      asked = { ...balloon, help: undefined };
      hung.add(keyOf(balloon));
    },
    /** On every frame. @param {number} dt seconds */
    draw(dt) {
      const hidden = !wanted() || quiet();
      const kind = inHand();
      const { rolling } = desk.sun;
      // A new balloon and another's new place wait until the picture is where the day is.
      if (hidden || !rolling) {
        const list = pick(hidden ? [] : now(), hidden);
        placed = gladness.place(kind ? list.filter((one) => one.help || helps(kind, one.need)) : list);
      }
      shown = placed.map(({ balloon }) => balloon);
      for (const balloon of shown) {
        const key = keyOf(balloon);
        if (!hung.has(key) && desk.sun.running) desk.audio.sfx('balloon');
        hung.add(key);
      }
      if (hop.left > 0) hop.left -= dt;
      const rides = shown.length ? rideBoxes(desk) : [];
      desk.ui.balloons(placed.map(({ balloon, x: u, y: v, up, look }) => {
        const [x, y] = desk.painter.toScreen(u, v, up);
        // The play screen moves it where no button is (ui/play/balloons.js).
        const off = x < 0 || x > window.innerWidth || y < 0 || y > window.innerHeight;
        const at = /** @type {[number, number]} */ ([x, y]);
        const how = look ?? (kind ? 'wanted' : hop.left > 0 && hop.key === keyOf(balloon) ? 'here' : undefined);
        return { balloon, at: off || look ? at : aside(at, rides), edge: off, ...(how ? { look: how } : {}) };
      }));
      gladness.draw(dt, quiet() || rolling);
    },
  };
}
