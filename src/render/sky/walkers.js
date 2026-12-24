/**
 * @file What the weather does with somebody on their feet. Whoever brought an umbrella holds it up while it
 * rains, and makes way with it for others (brollies.js). Ducks and penguins like puddles: a duck paddles with its feet, fast small stamps that make the water
 * jump, and rests; a penguin hops with both feet together and lands with a splash. Walking through, each step
 * splashes. Calm: nobody stamps or hops, and a ring of water lies round their feet.
 */
import { ANIMALS } from '../../shared/animals.js';
import { choose, createCells, FOLDED, OPEN } from './brollies.js';
import { inPuddle } from './puddles.js';

/** @typedef {import('./specks.js').Specks} Specks */
/** @typedef {import('../../contracts.js').Whereabouts} Whereabouts */

/** Bits of `how`: in the shade, and throws no shadow. */
const HOW = 1 | 8;
/** Where the paw holds the handle, above the feet. */
export const PAW = 0.24;
/** Heads that need the long handle (with the ears up). */
const TALL = new Set(['rabbit']);
const LIKES_WATER = new Set(['duck', 'penguin']);
const WATER = [0.93, 0.98, 1];
const DEEP = [0.55, 0.8, 0.96];
const TAU = Math.PI * 2;
/** Seconds of one paddling and resting of a duck, of which so long it paddles; stamps a second. */
const DUCK = { cycle: 2.6, busy: 1.6, stamps: 3.5, lift: 0.025 };
/** Seconds of one hop and rest of a penguin, of which so long in the air. */
const PENGUIN = { cycle: 1.5, air: 0.55, lift: 0.13 };
/** Steps a second of a walking bird, for the splashes. */
const STEPS = 2.6;

/** The frame of umbrella.js: how high (0 to 4), how wide, and the quarter that its holder looks to. */
export function umbrellaFrame(level, wide, quarter) {
  const shade = wide === OPEN ? 'o' : wide === FOLDED ? 'f' : 'h';
  return `${Math.round(level * 2)}${shade}${quarter}`;
}
/** The way that somebody looks, for each quarter. */
const FACING = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Levels that a hand raises or lowers an umbrella in a second. */
const RAISE = 4;

/**
 * When the umbrella of visitor `n` is up: 0 not, 1 half, 2 open. Not all of them in the same moment.
 * @param {number} n @param {[number, number] | null} shower @param {number} t
 */
export function umbrellaUp(n, shower, t) {
  if (!shower) return 0;
  const since = t - shower[0] - (n % 5);
  const left = shower[1] + 1 + (n % 4) - t;
  if (since < 0 || left <= 0) return 0;
  return since < 2 || left < 2 ? 1 : 2;
}

/** Water that jumps from the feet: `age` 0 to 1. */
function splash(specks, x, y, age, seed, big) {
  const fade = 1 - age;
  for (let i = 0; i < 6; i++) {
    const a = i * (TAU / 6) + seed;
    const r = 0.1 + age * 0.2 * big;
    specks.add(x + Math.cos(a) * r, 0.03 + 0.6 * big * age * fade, y + Math.sin(a) * r, 3, i % 2 ? WATER : DEEP, fade);
  }
}

/** A ring on the water, only the side towards the child: the other side lies behind the feet. */
function ripple(specks, x, y, radius, much) {
  for (let i = 0; i < 9; i++) {
    const a = -0.28 * Math.PI + (i / 8) * 1.06 * Math.PI;
    specks.add(x + Math.cos(a) * radius, 0.01, y + Math.sin(a) * radius, 3, i % 2 ? WATER : DEEP, much);
  }
}

/**
 * A bird in the water. @returns {number} how high it is off the ground
 */
export function paddle(specks, animal, n, x, y, walking, seconds, calm) {
  if (calm) {
    ripple(specks, x, y, 0.2, 0.7);
    return 0;
  }
  if (walking) {
    const step = seconds * STEPS + n * 0.37;
    const age = step - Math.floor(step);
    splash(specks, x, y, age, n + Math.floor(step), 0.6);
    return 0;
  }
  if (animal === 'penguin') {
    const at = (seconds + n * 0.53) % PENGUIN.cycle;
    if (at < PENGUIN.air) {
      const u = at / PENGUIN.air;
      return PENGUIN.lift * 4 * u * (1 - u);
    }
    const age = (at - PENGUIN.air) / (PENGUIN.cycle - PENGUIN.air);
    if (age < 0.6) {
      splash(specks, x, y, age / 0.6, n, 1.2);
      ripple(specks, x, y, 0.14 + age * 0.3, 1 - age);
    }
    return 0;
  }
  const at = (seconds + n * 0.71) % DUCK.cycle;
  if (at > DUCK.busy) {
    ripple(specks, x, y, 0.14 + (at - DUCK.busy) * 0.12, 1 - (at - DUCK.busy) / (DUCK.cycle - DUCK.busy));
    return 0;
  }
  const stamp = at * DUCK.stamps;
  const u = stamp - Math.floor(stamp);
  splash(specks, x, y, u, n + Math.floor(stamp), 0.55);
  return DUCK.lift * Math.sin(u * Math.PI);
}

/** @param {import('../../contracts.js').Painter} painter @param {Specks} specks */
export function createWalkers(painter, specks) {
  /** Set each frame. */
  const now = { shower: /** @type {[number, number] | null} */ (null), t: 0, wet: 0, seconds: 0, calm: false };
  const ids = new Map();
  const idOf = (frame) => {
    let id = ids.get(frame);
    if (!id) {
      id = painter.id('umbrella', frame);
      if (id) ids.set(frame, id);
    }
    return id;
  };
  /** Made once and filled anew in every frame. */
  const pool = /** @type {any[]} */ ([]);
  const holders = /** @type {any[]} */ ([]);
  const ears = createCells();
  const posts = createCells();
  const chosen = createCells();
  /** How high each visitor holds theirs as it is drawn, on the way to what was chosen. */
  const shown = new Map();
  let drawnAt = { t: -100, seconds: 0 };

  function hold(n, name, where, height, up) {
    const quarter = Math.round(where.turn * 4) & 3;
    const one = pool[holders.length] ?? (pool[holders.length] = {});
    [one.fx, one.fy] = FACING[quarter];
    Object.assign(one, { n, x: where.x, y: where.y, quarter, height, sits: where.doing === 'sit' ? 1 : 0 });
    Object.assign(one, { tall: TALL.has(name), half: up === 1, level: 0, wide: OPEN });
    holders.push(one);
  }

  return {
    now,
    forget() {
      ids.clear();
      shown.clear();
    },
    /** Before the first one of a frame. */
    begin() {
      holders.length = 0;
      ears.clear();
      posts.clear();
    },
    /** What stands in the way of an umbrella today. @param {{ x: number, y: number, r: number, top: number }} post */
    post: (post) => posts.add(post),
    /**
     * For each visitor on foot, before they are put.
     * @param {number} animal in `ANIMALS` @param {number} n @param {number} x @param {number} height @param {number} y
     * where they are drawn @param {Whereabouts} where @param {number | boolean} umbrella did they bring one?
     * @returns {number} how much higher they are drawn
     */
    outdoors(animal, n, x, height, y, where, umbrella) {
      const name = ANIMALS[animal];
      /* `play`: the mouse in the raincoat jumps in it. */
      if (now.wet > 0 && (where.doing === 'play' || (LIKES_WATER.has(name) && where.doing !== 'sit')) && inPuddle(x, y, now.wet)) {
        return paddle(specks, name, n, x, y, where.doing === 'walk', now.seconds, now.calm);
      }
      // Ears stick up where a low shade would be.
      if (TALL.has(name)) ears.add({ x: where.x, y: where.y });
      // Under the awning of a stall it is shut.
      if (!umbrella || where.doing === 'stall') return 0;
      const up = umbrellaUp(n, now.shower, now.t);
      // Where the plan has them, without the sway of a walk: that is what keeps them apart.
      if (up) hold(n, name, where, height + PAW, up);
      return 0;
    },
    /** When everybody has had their turn: the umbrellas make way for each other and are put. */
    finish() {
      // The one who holds it is also in `ears`, at the same place: `choose` passes over that one.
      choose(holders, ears.cells, posts.cells, chosen);
      const jumped = now.calm || Math.abs(now.t - drawnAt.t) > 4;
      const step = Math.max(0, now.seconds - drawnAt.seconds) * RAISE;
      drawnAt = { t: now.t, seconds: now.seconds };
      for (const one of holders) {
        const had = jumped ? undefined : shown.get(one.n);
        const level = had === undefined ? one.level : had + Math.max(-step, Math.min(step, one.level - had));
        shown.set(one.n, level);
        const id = idOf(umbrellaFrame(level, one.wide, one.quarter));
        if (id) painter.put(id, one.x, one.height, one.y, 0, HOW, one.n % 6);
      }
    },
  };
}
