/**
 * @file Everybody in the park: visitors and friends, where the plan says they are at this very moment, walking in step
 * with the ground, waiting, sitting or riding, with what they carry and what they miss.
 */
import { ANIMALS } from '../../shared/animals.js';
import { HATS, createFrames, fromModel, quarterOf, stepAt } from './frames.js';
import { paintOf } from './looks.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../../contracts.js').Whereabouts} Whereabouts */

/** Bits of `how`. */
const SHADED = 1;
const PICKED = 2;
const RABBIT = ANIMALS.indexOf('rabbit');
/** Tiles of one hop of a rabbit and of one step of a duck. */
const HOP = 0.42;
const WADDLE = 0.16;
const SHEER_ABOVE = 4 | 8;
const HELD = 1 | 8;
/** Ticks that an ice cream or something to drink lasts. */
const EATING = 26;
/** Looking this far ahead tells who moves. */
const AHEAD = 0.2;
const BUBBLES = {
  hungry: 'b.hungry', thirsty: 'b.thirsty', toilet: 'b.wc', paper: 'b.litter', hot: 'b.hot', wet: 'b.wet',
  waiting: 'b.bored', afraid: 'b.bored',
};
/** So long after somebody missed something the picture of it stays over their head. Their posture stays longer. */
const TOLD = 70;
/** Height of a bench's seat above the ground, in tiles. */
const BENCH = 0.16;

/** @param {import('../../contracts.js').Painter} painter */
export function createCrowd(painter) {
  const frames = createFrames(painter);
  /** @type {DayPlan|null} */
  let plan = null;
  let kind = new Uint8Array(0);
  let friendKind = new Uint8Array(0);
  /** The row of the palette of what each wears. */
  let row = new Uint8Array(0);
  let umbrella = new Uint8Array(0);
  /** For each visitor the ticks at which they got something to eat or drink, two at most. */
  let fed = new Float32Array(0);
  /** For each visitor the tick of their latest trouble before now, filled as the sun goes. */
  let told = new Float32Array(0);
  let heard = 0;
  let last = 0;
  const now = /** @type {Whereabouts} */ ({});
  const soon = /** @type {Whereabouts} */ ({});
  const bubbles = {};
  const gait = [0, 0, 0];
  let followed = -1;
  let held = null;

  /** @param {DayPlan} next */
  function show(next) {
    plan = next;
    const count = next.count;
    kind = new Uint8Array(count);
    umbrella = new Uint8Array(count);
    row = new Uint8Array(count);
    fed = new Float32Array(count * 2).fill(-1e6);
    told = new Float32Array(count).fill(-1e6);
    heard = 0;
    last = 0;
    const food = new Set(next.input.things.filter((thing) => thing.kind === 'icecream' || thing.kind === 'drinks')
      .map((thing) => thing.id));
    for (let n = 0; n < count; n++) {
      const visitor = next.visitor(n);
      kind[n] = Math.max(0, ANIMALS.indexOf(visitor.animal)) * HATS + (visitor.look % HATS);
      umbrella[n] = visitor.umbrella ? 1 : 0;
      row[n] = paintOf(visitor.animal, visitor.look % HATS, n);
      let had = 0;
      for (const leg of visitor.legs) {
        if (leg.kind === 'stall' && food.has(leg.at) && had < 2) fed[n * 2 + had++] = leg.to;
      }
    }
    friendKind = Uint8Array.from(next.friends, (friend, n) => Math.max(0, ANIMALS.indexOf(friend.animal)) * HATS + (n % HATS));
  }

  /** Brings `told` up to t. The troubles are in order of time; turning back starts again. */
  function listen(t) {
    if (t < last) {
      told.fill(-1e6);
      heard = 0;
    }
    last = t;
    const { troubles } = /** @type {DayPlan} */ (plan);
    while (heard < troubles.length && troubles[heard].tick <= t + 1) {
      told[troubles[heard].visitor] = troubles[heard].tick;
      heard++;
    }
  }

  function carried() {
    if (held || !painter.id('carried', 'cone')) return held;
    for (const [need, frame] of Object.entries(BUBBLES)) bubbles[need] = painter.id('balloons', frame);
    held = {
      cone: painter.id('carried', 'cone'), paper: painter.id('carried', 'paper'),
      umbrellas: [painter.id('carried', 'brolr'), painter.id('carried', 'brolb')],
    };
    return held;
  }

  /**
   * A walker without walking pictures yet: a rabbit goes in hops and a duck waddles, in step with the ground.
   * Writes what it adds to the place into `gait`: x, height, y.
   */
  function gaitOf(animal, turn, far, calm) {
    gait[0] = gait[1] = gait[2] = 0;
    if (calm) return;
    if (animal === RABBIT) {
      const u = (far / HOP) % 1;
      gait[1] = 0.09 * 4 * u * (1 - u);
      return;
    }
    const sway = Math.sin((far / WADDLE) * Math.PI);
    // Over to the left and the right of the way it goes.
    gait[quarterOf(turn) & 1 ? 0 : 2] = 0.022 * sway;
    gait[1] = 0.018 * Math.abs(sway);
  }

  /** The picture of somebody who is not on a ride, at `now`; `moving` when they cover ground. */
  function standing(set, moving) {
    if (moving) return set.walk ? set.walk[quarterOf(now.turn)][stepAt(now.far)] : set.stand[quarterOf(now.turn)];
    if (now.doing === 'sit') return set.sit[Math.round(((1.25 - now.turn) % 1) * 8) & 7];
    if (now.mood && now.mood !== 'glad') return set.sad || set.stand[quarterOf(now.turn)];
    if (now.mood === 'glad' || now.doing === 'play') return set.cheer || set.stand[quarterOf(now.turn)];
    return set.stand[quarterOf(now.turn)];
  }

  return {
    show,
    /** Somebody who is followed stands out. @param {number|null} n */
    follow(n) {
      followed = n ?? -1;
    },
    /**
     * @param {number} t the exact time of this frame
     * @param {(where: Whereabouts, t: number) => number[]|null} rider where a rider is from the middle of their ride:
     * x, y, height, turn, walking, and then whether astride
     * @param {boolean} rain @param {boolean} calm
     */
    put(t, rider, rain, calm) {
      const all = frames.all;
      if (!all || !plan) return;
      const things = carried();
      listen(t);
      for (let n = 0; n < plan.count; n++) {
        if (!plan.where(n, t, now)) continue;
        const set = all[kind[n]];
        const animal = (kind[n] / HATS) | 0;
        const riding = now.doing === 'ride';
        let x = now.x;
        let y = now.y;
        let height = 0;
        let id = 0;
        if (riding) {
          const at = rider(now, t);
          if (!at) continue;
          x += at[0];
          y += at[1];
          height = at[2];
          if (at[4]) {
            const turn = fromModel(at[3]);
            id = set.walk ? set.walk[quarterOf(turn)][stepAt(t * 0.5)] : set.stand[quarterOf(turn)];
          } else if (at[5]) id = set.straddle[Math.round(at[3] * 16) & 15];
          else id = set.sit[Math.round(at[3] * 8) & 7];
        } else {
          const moving = Boolean(plan.where(n, t + AHEAD, soon))
            && (Math.abs(soon.x - x) > 0.004 || Math.abs(soon.y - y) > 0.004);
          id = standing(set, moving);
          if (now.doing === 'sit' && !moving) height = BENCH;
          if (moving && !set.walk) {
            gaitOf(animal, now.turn, now.far, calm);
            x += gait[0];
            height += gait[1];
            y += gait[2];
          }
        }
        painter.put(id, x, height, y, 0, n === followed ? SHADED | PICKED : SHADED, row[n]);
        if (!things) continue;
        if (!riding) {
          if (rain && umbrella[n]) painter.put(things.umbrellas[n & 1], x, 0.36, y, 0.35, HELD, 0);
          else if ((t >= fed[n * 2] && t < fed[n * 2] + EATING) || (t >= fed[n * 2 + 1] && t < fed[n * 2 + 1] + EATING)) {
            painter.put(things.cone, x + 0.12, 0.2, y + 0.12, 0.3, HELD, 0);
          }
        }
        if (now.mood && now.mood !== 'glad' && t - told[n] < TOLD) painter.put(bubbles[now.mood], x, height + 0.72, y, 3, SHEER_ABOVE, 0);
      }
      for (let n = 0; n < plan.friends.length; n++) {
        if (!plan.friendAt(n, t, now)) continue;
        const moving = Boolean(plan.friendAt(n, t + AHEAD, soon))
          && (Math.abs(soon.x - now.x) > 0.004 || Math.abs(soon.y - now.y) > 0.004);
        const set = all[friendKind[n]];
        let x = now.x;
        let y = now.y;
        let height = 0;
        if (moving && !set.walk) {
          gaitOf((friendKind[n] / HATS) | 0, now.turn, now.far, calm);
          x += gait[0];
          height = gait[1];
          y += gait[2];
        }
        painter.put(standing(set, moving), x, height, y, 0, SHADED, 0);
      }
      if (!things) return;
      const litter = plan.litter;
      for (let i = 0; i < litter.length; i++) {
        const paper = litter[i];
        if (t >= paper.tick && t < (paper.gone ?? 1201)) painter.put(things.paper, paper.x, 0, paper.y, 0, SHADED, 0);
      }
    },
    dispose() {
      plan = null;
    },
  };
}
