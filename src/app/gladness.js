/**
 * @file How the park shows that help came, and that somebody is glad (docs/research/happy.md). A balloon that is helped
 * flies to what was put down; the first who will come there get a heart; and when the first has it, the balloon
 * bursts into hearts. Whoever got what they wanted has a small heart over the head.
 *
 * What happens is in the plan, so a heart is never a guess. The flight and the first hearts run on the clock of the
 * screen, so that a child sees them too while the sun stands still.
 */

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Balloon} Balloon */
/** @typedef {{ x: number, y: number, up: number }} Place in tiles, and how high over the ground */
/** @typedef {{ start: number, from: Place, to: Place, thing: number, until: number, landed: boolean }} Flight */

/** How long the flight takes, and when the first to come look up after that, in seconds. */
const FLIGHT = 0.9;
const NEXT = 0.35;
const PROMISE = 2.2;
/** So many of them. */
const FIRST = 3;
/** How high a balloon hangs, and how high over the straight line it flies, in tiles. */
const HANGS = 1.5;
const ARCH = 0.9;
/** A burst: how many hearts, how long, and how far they go, in pixels. */
const PIECES = 5;
const BURST = 2.4;
const FAR = 46;
/** Hearts over heads at once; those who come off a ride have fewer, as they come in crowds. */
const MOST = 8;
const RIDERS = 4;
/** Ticks that somebody is glad (core/day/sim.js), and how high over them the heart is, in tiles. */
const GLAD = 8;
const OVER = 0.9;
/** Longer ago than this, in ticks, a burst is no longer shown: the sun was turned past it. */
const JUST = 6;

const keyOf = (/** @type {Balloon} */ balloon) => `${balloon.need} ${balloon.first}`;
const last = (values) => Math.max(0, Math.min(1, values));

/** @param {Desk} desk @param {{ calm(): boolean }} options */
export function createGladness(desk, { calm }) {
  let clock = 0;
  /** @type {Map<string, Flight>} */
  const flights = new Map();
  /** The things whose balloon has burst, and at which tick: the others that flew there were in it. @type {Map<number, number>} */
  const done = new Map();
  /** @type {{ at: Place, start: number }[]} */
  let bursts = [];
  /** @type {{ n: number, start: number }[]} */
  let promised = [];
  const spot = /** @type {import('../contracts.js').Whereabouts} */ ({});

  /** When somebody is glad today: after a stall, a ride or the train. In order of time, made once for each plan. */
  const today = { plan: /** @type {Desk['plan']} */ (null), list: /** @type {{ tick: number, n: number, ride: boolean }[]} */ ([]) };
  function glads() {
    if (today.plan === desk.plan) return today.list;
    const list = [];
    for (let n = 0; n < (desk.plan?.count ?? 0); n++) {
      for (const { kind, to } of desk.plan.visitor(n).legs) {
        if (kind === 'stall' || kind === 'ride' || kind === 'train') list.push({ tick: to, n, ride: kind !== 'stall' });
      }
    }
    list.sort((a, b) => a.tick - b.tick || a.n - b.n);
    Object.assign(today, { plan: desk.plan, list });
    return list;
  }

  /** The first of the day that is not before this tick. */
  function from(list, tick) {
    let [low, high] = [0, list.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (list[middle].tick < tick) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  /** A heart over the head of visitor n, so far up in pixels; none when they are out of sight. */
  function over(n, up, size, seen) {
    if (!desk.plan.where(n, desk.t, spot)) return null;
    const [x, y] = desk.painter.toScreen(spot.x, spot.y, OVER + (spot.height ?? 0));
    if (x < 0 || x > window.innerWidth || y < 0 || y > window.innerHeight) return null;
    return { x, y: y - up, size, seen };
  }

  /** Those who are glad now: from a stall first, then from a ride. */
  function heads(still) {
    const list = glads();
    const out = [];
    for (const rides of [false, true]) {
      const room = rides ? Math.min(MOST, out.length + RIDERS) : MOST;
      for (let i = from(list, desk.t - GLAD); i < list.length && list[i].tick <= desk.t && out.length < room; i++) {
        const { tick, n, ride } = list[i];
        if (ride !== rides || !desk.plan.where(n, desk.t, spot) || spot.mood !== 'glad') continue;
        const age = desk.t - tick;
        const heart = over(n, still ? 4 : Math.min(8, age * 1.6), still ? 1 : Math.min(1, 0.4 + age * 0.4), last((GLAD - age) / 2));
        if (heart) out.push(heart);
      }
    }
    return out;
  }

  /** The hearts of a burst: up and out, then gone. In calm motion they stand where they end. */
  function pieces({ at, start }, still) {
    const age = clock - start;
    const [x, y] = desk.painter.toScreen(at.x, at.y, at.up);
    const out = still ? FAR : 12 + FAR * (1 - Math.exp(-age * 2.6));
    const seen = last(Math.min(still ? age * 3 : 1, (BURST - age) / 0.8));
    return Array.from({ length: PIECES }, (_, i) => {
      const middle = i - (PIECES - 1) / 2;
      const angle = middle * 0.55 - Math.PI / 2;
      return { x: x + Math.cos(angle) * out, y: y - 24 + Math.sin(angle) * out - (still ? 0 : age * 9), size: middle ? 0.9 : 1.2, seen };
    });
  }

  function take(/** @type {Balloon} */ balloon) {
    const { help } = balloon;
    /** @type {Flight} */
    const flight = {
      start: clock, from: { x: balloon.x, y: balloon.y, up: HANGS }, to: { x: help.x, y: help.y, up: HANGS + 0.1 }, thing: help.thing, until: help.until,
      landed: false,
    };
    flights.set(keyOf(balloon), flight);
    help.who.slice(0, FIRST).forEach((n, k) => promised.push({ n, start: clock + FLIGHT + k * NEXT }));
    // The sun stands still: the button that lets them come shows itself.
    if (!desk.sun.running && !desk.sun.dragging) desk.ui.nudge?.();
    return flight;
  }

  return {
    forget() {
      flights.clear();
      done.clear();
      bursts = [];
      promised = [];
    },
    /**
     * Where the balloons of now are drawn. One that is helped is on its way, or over what helps it; there two are one.
     * @param {Balloon[]} list
     */
    place(list) {
      for (const [thing, tick] of done) if (desk.t < tick) done.delete(thing);
      const reached = new Set();
      const there = new Set(list.map(keyOf));
      const out = /** @type {{ balloon: Balloon, x: number, y: number, up: number, look?: 'glad' }[]} */ ([]);
      for (const balloon of list) {
        const { help } = balloon;
        if (!help || desk.t < help.from) {
          flights.delete(keyOf(balloon));
          out.push({ balloon, x: balloon.x, y: balloon.y, up: HANGS });
          continue;
        }
        if (done.has(help.thing)) {
          flights.delete(keyOf(balloon));
          continue;
        }
        const flight = flights.get(keyOf(balloon)) ?? take(balloon);
        const gone = calm() ? 1 : last((clock - flight.start) / FLIGHT);
        const eased = 1 - (1 - gone) ** 3;
        flight.to.x = help.x;
        flight.to.y = help.y;
        flight.until = help.until;
        flight.landed = gone >= 1;
        if (flight.landed) {
          if (reached.has(help.thing)) continue;
          reached.add(help.thing);
        }
        const between = (axis) => flight.from[axis] + (flight.to[axis] - flight.from[axis]) * eased;
        out.push({ balloon, x: between('x'), y: between('y'), up: between('up') + Math.sin(gone * Math.PI) * ARCH, look: 'glad' });
      }
      // Whose first has it by now. A balloon that is gone because the sun was turned does not burst.
      for (const [key, flight] of flights) {
        if (there.has(key)) continue;
        flights.delete(key);
        if (desk.t < flight.until || desk.t > flight.until + JUST || done.has(flight.thing)) continue;
        done.set(flight.thing, flight.until);
        bursts.push({ at: flight.to, start: clock });
        desk.audio.sfx('heart', { count: PIECES });
      }
      return done.size ? out.filter(({ balloon, look }) => !look || !done.has(balloon.help.thing)) : out;
    },
    /** On every frame. @param {number} dt seconds @param {boolean} hidden something lies on the screen that no heart may cover */
    draw(dt, hidden) {
      clock += dt;
      bursts = bursts.filter(({ start }) => clock - start < BURST);
      promised = promised.filter(({ start }) => clock - start < PROMISE);
      if (hidden || !desk.plan) {
        desk.ui.hearts?.([]);
        return;
      }
      const still = calm();
      const list = bursts.flatMap((one) => pieces(one, still));
      for (const { n, start } of promised) {
        const age = clock - start;
        if (age < 0) continue;
        const heart = over(n, still ? 12 : 4 + age * 9, still ? 1 : Math.min(1.15, 0.3 + age * 4), last(Math.min(still ? age * 3 : 1, (PROMISE - age) * 2)));
        if (heart) list.push(heart);
      }
      desk.ui.hearts?.([...list, ...heads(still)]);
    },
  };
}
