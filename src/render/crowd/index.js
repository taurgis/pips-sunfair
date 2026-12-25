/**
 * @file The visitors, where the plan says they are at this very moment, walking in step with the ground, waiting,
 * sitting or riding, with what they carry and what they miss. The friends at their stalls are drawn by friends.js.
 */
import { ANIMALS } from '../../shared/animals.js';
import { lasting } from '../../shared/clock.js';
import { HANDED } from './friends.js';
import { HATS, createFrames, fromModel, guestKind, quarterOf, stepOf } from './frames.js';
import { paintOf, pictureAt, seatShape } from './looks.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../../contracts.js').Whereabouts} Whereabouts */

/** Bits of `how`. */
const SHADED = 1;
const PICKED = 2;
const SHEER_ABOVE = 4 | 8;
const HELD = 1 | 8;
/** Ticks that an ice cream, a bag of chips or something to drink lasts. */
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
const BENCH = 0.075;
/** Where who bought holds it, from where they stand: where the friend's paws left it (friends.js). */
const BOUGHT = Object.freeze({ aside: 0.15, up: 0.085, ahead: -0.03 });
/** The ways of sitting that a ride can ask for (`RideShow.sits`), and riding astride. */
const WAYS_OF_SITTING = Object.freeze(/** @type {const} */ (['sit', 'straddle', 'slide', 'hold', 'up', 'stand']));

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {Pick<ReturnType<import('../sky/index.js').createSky>, 'outdoors'>} [sky] what the weather does with somebody on foot
 */
export function createCrowd(painter, sky) {
  const frames = createFrames(painter);
  /** @type {DayPlan|null} */
  let plan = null;
  let kind = new Uint8Array(0);
  /** Which animal each is, as a number in `ANIMALS`. */
  let beast = new Uint8Array(0);
  /** The row of the palette of what each wears. */
  let row = new Uint8Array(0);
  let umbrella = new Uint8Array(0);
  /** Who each is when a ride draws them from their shape. */
  let who = [];
  /** For each visitor the ticks at which they got something to eat or drink, two at most, and what it was. */
  let fed = new Float32Array(0);
  let got = new Uint8Array(0);
  /** For each visitor the tick of their latest trouble before now, filled as the sun goes. */
  let told = new Float32Array(0);
  let heard = 0;
  let last = 0;
  const now = /** @type {Whereabouts} */ ({});
  const soon = /** @type {Whereabouts} */ ({});
  const bubbles = {};
  /** While the child holds what helps one need, only that need shows. @type {string|undefined} */
  let only;
  const place = { x: 0, y: 0, height: 0, id: 0 };
  let followed = -1;
  /** Where the followed one was drawn last, and at which tick; `there` is false while they are not. `bubble`: one hangs over their head. */
  const drawn = { there: false, x: 0, y: 0, height: 0, t: 0, bubble: false };
  /** While a portrait is drawn: of whom, whether they are left out to measure what hides them, and how they look at us. */
  let sitter = -1;
  let gone = false;
  let facing = 0;
  let held = null;

  /** @param {DayPlan} next */
  function show(next) {
    plan = next;
    const count = next.count;
    kind = new Uint8Array(count);
    beast = new Uint8Array(count);
    umbrella = new Uint8Array(count);
    row = new Uint8Array(count);
    fed = new Float32Array(count * 2).fill(-1e6);
    got = new Uint8Array(count * 2);
    told = new Float32Array(count).fill(-1e6);
    heard = 0;
    last = 0;
    who = [];
    /** stall → which of the things that are sold it sells */
    const sells = new Map(next.input.things.filter((thing) => HANDED[thing.kind])
      .map((thing) => [thing.id, Object.keys(HANDED).indexOf(thing.kind)]));
    for (let n = 0; n < count; n++) {
      const visitor = next.visitor(n);
      const { guest } = visitor;
      /* A regular guest is a model of its own, always in its own colours. */
      const model = guest ? `guest-${guest}` : visitor.animal;
      const look = guest ? 0 : visitor.look % HATS;
      beast[n] = Math.max(0, ANIMALS.indexOf(visitor.animal));
      kind[n] = guest ? guestKind(guest) : beast[n] * HATS + look;
      umbrella[n] = visitor.umbrella ? 1 : 0;
      row[n] = guest ? 0 : paintOf(visitor.animal, visitor.look % HATS, n);
      who[n] = { model, paint: row[n] };
      for (const way of WAYS_OF_SITTING) who[n][way] = seatShape(visitor.animal, look, way);
      let had = 0;
      for (const leg of visitor.legs) {
        if (leg.kind !== 'stall' || !sells.has(leg.at) || had >= 2) continue;
        got[n * 2 + had] = sells.get(leg.at);
        fed[n * 2 + had++] = leg.to;
      }
    }
  }

  /** The stall visit whose purchase visitor `n` has in their paw at t, or -1. */
  function eating(n, t) {
    const which = fed[n * 2 + 1] >= 0 && t >= fed[n * 2 + 1] ? n * 2 + 1 : n * 2;
    return t >= fed[which] && t < fed[which] + EATING ? which : -1;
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
    held = { bought: Object.values(HANDED).map((what) => painter.id('carried', what)), paper: painter.id('carried', 'paper') };
    return held;
  }

  /** How the posture is asked for; one object, filled for each. */
  const how = { moving: false, calm: false };

  /** The picture of somebody who is not on a ride, at `now`; `moving` when they cover ground. */
  function standing(set, t, n, moving, calm) {
    if (moving) return set.walk ? stepOf(set, quarterOf(now.turn), now.far) : set.stand[quarterOf(now.turn)];
    if (now.doing === 'sit') return set.sit[Math.round(((1.25 - now.turn) % 1) * 8) & 7];
    how.calm = calm;
    return painter.id(set.animal, pictureAt(set.animal, set.look, now, t, n, how));
  }

  /** Where somebody on a ride is and which picture shows them, from `rider`; none when the ride draws them. */
  function onRide(set, at, t, n, calm) {
    place.x = now.x + at[0];
    place.y = now.y + at[1];
    place.height = at[2];
    place.turn = at[3];
    if (at[6]) place.id = 0;
    else if (at[4]) {
      now.turn = fromModel(at[3]);
      // Who waits at a door or on a bank stands, and shifts and looks about as anybody who waits.
      if (!at[10]) place.id = standing(set, t, n, false, calm);
      else place.id = set.walk ? stepOf(set, quarterOf(now.turn), at[9]) : set.stand[quarterOf(now.turn)];
    } else if (at[5]) place.id = set.straddle[Math.round(at[3] * 16) & 15];
    else place.id = set.sit[Math.round(at[3] * 8) & 7];
  }

  /** Puts the picture of visitor `n` at `place`, and for a portrait notes how they look our way. */
  function figure(n) {
    const { x, y, height, id, turn } = place;
    if (n === sitter) facing = Math.cos(2 * Math.PI * (turn + (painter.side ?? 0) / 4 - 0.125));
    if (!id) return;
    /* In a photo nobody is lit up as who is followed is. */
    painter.put(id, x, height, y, 0, n === followed && sitter < 0 ? SHADED | PICKED : SHADED, row[n]);
  }

  return {
    show,
    /** Somebody who is followed stands out. @param {number|null} n */
    follow(n) {
      followed = n ?? -1;
      drawn.there = false;
    },
    /** Where the followed one is on the screen, also on a ride or in a train; null when they are not drawn. */
    drawn: () => (drawn.there ? drawn : null),
    /** @param {number|null} n a portrait of them is drawn: no bubbles, nobody lit up; `left` leaves them out */
    portray(n, left = false) {
      sitter = n ?? -1;
      gone = left;
    },
    /** @param {string} [need] of all bubbles only these; without it all */
    only(need) {
      only = need;
    },
    facing: () => facing,
    /**
     * @param {number} t the exact time of this frame
     * @param {(where: Whereabouts, t: number, who: object|null) => number[]|null} rider where a rider is from the middle
     * of their ride: x, y, height, turn, walking, whether astride, whether the ride draws them, at 9 the ground covered and
     * at 10 whether they get on
     * @param {boolean} rain @param {boolean} calm
     * @param {{ foot(x: number, y: number): boolean }} [inView] says who could be seen; without it everybody is drawn
     * @param {(x: number, y: number) => number} [lift] how high somebody stands on a bridge
     */
    put(t, rider, rain, calm, inView, lift) {
      const all = frames.all;
      if (!all || !plan) return;
      const things = carried();
      listen(t);
      drawn.there = false;
      for (let n = 0; n < plan.count; n++) {
        // Left out of one drawing of a portrait; a rider is left out by not asking the ride for their place.
        if ((gone && n === sitter) || !plan.where(n, t, now)) continue;
        const set = all[kind[n]];
        const riding = now.doing === 'ride' || now.doing === 'train';
        // Who rides goes with the ride (`rider`), and a train is elsewhere than the plan says.
        if (!riding && inView && !inView.foot(now.x, now.y)) continue;
        if (riding) {
          // The followed one too sits in the ride as everybody does: a picture of their own would be behind the gondola.
          const at = rider(now, t, who[n]);
          if (!at) continue;
          onRide(set, at, t, n, calm);
        } else {
          const moving = Boolean(plan.where(n, t + AHEAD, soon))
            && (Math.abs(soon.x - now.x) > 0.004 || Math.abs(soon.y - now.y) > 0.004);
          place.id = standing(set, t, n, moving, calm);
          place.x = now.x;
          place.y = now.y;
          place.height = now.doing === 'sit' && !moving ? BENCH : now.height ?? 0;
          place.turn = 1.25 - now.turn;
        }
        if (!riding && lift) place.height += lift(place.x, place.y);
        if (!riding) place.height += sky?.outdoors(beast[n], n, place.x, place.height, place.y, now, umbrella[n]) ?? 0;
        const { x, y, height } = place;
        if (n === followed) Object.assign(drawn, { there: true, x, y, height, t, bubble: false });
        figure(n);
        if (!things) continue;
        // Who holds an umbrella up has no paw left for what they bought.
        const bought = riding || (rain && umbrella[n]) ? -1 : eating(n, t);
        if (bought >= 0) painter.put(things.bought[got[bought]], x + BOUGHT.aside, BOUGHT.up, y + BOUGHT.ahead, 0.3, HELD, 0);
        if (sitter < 0 && now.mood && (!only || now.mood === only) && now.mood !== 'glad' && t - told[n] < TOLD) {
          painter.put(bubbles[now.mood], x, height + 0.72, y, 3, SHEER_ABOVE, 0);
          if (n === followed) drawn.bubble = true;
        }
      }
      if (!things) return;
      const litter = plan.litter;
      for (let i = 0; i < litter.length; i++) {
        const paper = litter[i];
        if (t >= paper.tick && t < lasting(paper.gone)) painter.put(things.paper, paper.x, lift?.(paper.x, paper.y) ?? 0, paper.y, 0, SHADED, 0);
      }
    },
    dispose() {
      plan = null;
    },
  };
}
