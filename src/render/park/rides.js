/**
 * @file The rides of the park on the screen: the ride itself at a moment of its round, the parts that move by
 * themselves, and where each rider is, from the door to the seat and back. All from the plan and the exact time.
 */
import { EAST, RIDES, specOf } from '../../shared/catalog/index.js';
import { endOf, startOf } from '../rides/form.js';
import { SHOWS } from '../rides/index.js';
import { createFeet } from './feet.js';
import { sketchShow } from './show.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../../contracts.js').Park} Park */

const PICKED = 2;
/** Drawn the other way round, with x and y changed places: what looks east. */
const ROUND = 256;
/** Rides that may stand in the park at once, with room to spare. */
const POOLS = 64;

/** The tick at which something goes; what stays to the end of the day (tick 1200) never does. */
export const lasting = (to) => ((to ?? 1200) >= 1200 ? 1201 : to);

/** The round of a ride that is going on at tick t, or -1. */
function roundAt(rounds, t) {
  let low = 0;
  let high = rounds.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (rounds[middle].from > t) high = middle - 1;
    else if (rounds[middle].to <= t) low = middle + 1;
    else return middle;
  }
  return -1;
}

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {ReturnType<typeof import('./models.js').createModels>} models
 */
export function createRideDrawing(painter, models) {
  /** kind → show */
  const shows = new Map();
  /** ride id → what is known of that ride, and its live parts of this frame */
  const stands = new Map();
  /** The same in a list, which a frame goes through without making anything new. */
  let standing = [];
  /** Where a rider is, for the crowd: see `rider`. */
  const at = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  /** Soft light round the rides that the painter does not light and that name no lamps, 5 numbers each. */
  const pools = new Float32Array(5 * POOLS);
  let lit = pools.subarray(0, 0);
  let count = 0;

  /** The rides are the lights of the evening, also before their models name their bulbs. */
  function pool(ride, spec) {
    if (count >= POOLS || models.of(ride.kind)?.lamps?.length) return;
    const i = 5 * count++;
    pools[i] = ride.x + spec.cx;
    pools[i + 1] = 1;
    pools[i + 2] = ride.y + spec.cy;
    pools[i + 3] = Math.max(spec.w, spec.h) * 0.6 + 0.8;
    pools[i + 4] = 1;
  }

  function showOf(kind) {
    const known = shows.get(kind);
    if (known) return known;
    const own = SHOWS[kind];
    const model = models.of(kind);
    // A show with live parts needs a painter that can draw them.
    const made = own && (painter.live || !own.parts) ? own : model && sketchShow(kind, RIDES[kind], model);
    if (made) shows.set(kind, made);
    return made;
  }

  /** @param {Park} park @param {DayPlan|null} plan */
  function show(park, plan) {
    stands.clear();
    for (const ride of park?.state.rides ?? []) {
      const rounds = plan?.rounds(ride.id) ?? [];
      const spec = specOf(ride);
      if (!spec) continue;
      const there = plan?.stands && plan.input.rides.some((other) => other.id === ride.id) ? plan.stands(ride.id) : null;
      stands.set(ride.id, {
        ride, spec, rounds,
        riders: rounds.map((round) => round.seats.reduce((n, visitor) => n + (visitor >= 0 ? 1 : 0), 0)),
        // What stands till the end of the day is still there at its last tick, under the evening card.
        from: there?.[0] ?? ride.opens, to: lasting(there?.[1] ?? ride.until),
        x: ride.x + spec.cx, y: ride.y + spec.cy, how: 0, round: ride.face === EAST ? ROUND : 0, paint: ride.paint ?? 0,
        // How far the feet of its riders have gone.
        feet: createFeet(),
        // What `painter.live` gets: the live parts and riders, `count` of them, and where each part of the show went.
        list: [], count: 0, map: [],
        // Far outside the screen: what moves on it is not worked out.
        unseen: false,
      });
    }
    standing = [...stands.values()];
  }

  /** The next free part in the list of a ride; the list and its parts are used again in every frame. */
  const next = (stand) => (stand.list[stand.count++] ??= {
    model: '', frame: '', x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, live: true,
    paint: undefined, on: undefined, joins: undefined,
  });

  /**
   * The parts of a ride: pictures at once, what is live into the ride's list. The list of the show is used again
   * by the next ride of this kind, so it is copied, and `on` and `joins` follow their parts to the new places.
   */
  function gather(stand, all) {
    const { map, x, y, how, paint } = stand;
    let live = 0;
    for (let i = 0; i < all.length; i++) map[i] = all[i].live ? live++ : undefined;
    for (let i = 0; i < all.length; i++) {
      const part = all[i];
      if (!part.live) {
        const [u, v] = how & ROUND ? [part.y, part.x] : [part.x, part.y];
        painter.put(painter.id(part.model, part.frame), x + u, part.height, y + v, 0, how, part.paint ?? paint);
        continue;
      }
      const copy = next(stand);
      copy.model = part.model;
      copy.frame = part.frame;
      copy.x = part.x;
      copy.y = part.y;
      copy.height = part.height;
      copy.turn = part.turn;
      copy.pitch = part.pitch ?? 0;
      copy.roll = part.roll ?? 0;
      copy.paint = part.paint;
      copy.on = map[part.on];
      copy.joins = map[part.joins];
    }
  }

  /**
   * A rider who sits on a ride with its own show is drawn from their shape, with the parts of the ride.
   * `who` has the name of their shape for every way of sitting.
   * @param {{ model: string, sit: string, straddle: string, slide?: string, hold?: string, up?: string, paint: number }} who
   */
  function seated(stand, look, seat, who) {
    const part = next(stand);
    part.model = who.model;
    part.frame = (look.sits && who[look.sits]) || (at[5] ? who.straddle : who.sit);
    part.x = at[0];
    part.y = at[1];
    part.height = at[2];
    part.turn = at[3];
    part.pitch = at[7] ?? 0;
    part.roll = at[8] ?? 0;
    part.paint = who.paint;
    part.on = look.on ? stand.map[look.on(seat)] : undefined;
    part.joins = undefined;
  }

  /** The ride that is about to be put down, gathered like one that stands there. */
  const held = { x: 0, y: 0, how: 0, paint: 0, list: [], count: 0, map: [] };

  return {
    show,
    /**
     * Puts a ride that is about to be put down, whole and at rest: what turns is not in its still picture.
     * @param {string} kind @param {number} x @param {number} y its first tile @param {number|undefined} face
     * @returns {boolean} false for a kind that is no ride
     */
    hold(kind, x, y, face, how, calm) {
      const spec = specOf({ kind, face });
      const look = spec && showOf(kind);
      if (!look) return false;
      if (face === EAST) how |= ROUND;
      Object.assign(held, { x: x + spec.cx, y: y + spec.cy, how, count: 0 });
      const frame = look.frame(-1, -1, calm, 0);
      if (frame) painter.put(painter.id(kind, frame), held.x, 0, held.y, 0.5, how, 0);
      if (look.parts) gather(held, look.parts(-1, -1, calm, 0));
      if (held.count) painter.live?.(held.x, held.y, how, 0, held.list, held.count);
      return true;
    },
    /**
     * Puts every ride that stands there at tick t.
     * @param {number} t @param {boolean} calm @param {number} [picked] id of the chosen one
     * @param {string|null} [away] a kind that is drawn elsewhere now, such as a giant who is getting up
     * @param {import('./view.js').InView} [inView] without it everything is drawn
     */
    put(t, calm, picked, away, inView) {
      count = 0;
      for (let n = 0; n < standing.length; n++) {
        const stand = standing[n];
        const { ride, spec } = stand;
        stand.count = 0;
        if (t < stand.from || t >= stand.to || ride.kind === away) continue;
        const look = showOf(ride.kind);
        if (!look) continue;
        stand.how = (ride.id === picked ? PICKED : 0) | stand.round;
        const i = roundAt(stand.rounds, t);
        let k = -1;
        if (i >= 0) {
          const round = stand.rounds[i];
          if (look.time) k = look.time(round, t);
          else {
            const start = startOf(round), end = endOf(round);
            k = Math.max(0, Math.min(1, (t - start) / (end - start)));
          }
        }
        const frame = look.frame(k, i, calm, t);
        if (frame) painter.put(painter.id(ride.kind, frame), stand.x, 0, stand.y, 0, stand.how, stand.paint);
        stand.unseen = Boolean(look.parts && inView && !inView.ride(stand.x, stand.y));
        if (stand.unseen) continue;
        if (look.parts) {
          // The fifth: how many of the seats are taken in this round, for what a ride shows under or about them.
          gather(stand, look.parts(k, i, calm, t, i < 0 ? undefined : stand.riders[i]));
        }
        // The painter lights every ride that has live parts by itself; one of still pictures only would stay dark.
        if (!stand.count) pool(ride, spec);
      }
    },
    /** Sends what was gathered of each ride. Call it after everybody who rides has had `rider`. */
    flush() {
      for (let n = 0; n < standing.length; n++) {
        const stand = standing[n];
        if (stand.count) painter.live?.(stand.x, stand.y, stand.how, stand.paint, stand.list, stand.count);
      }
    },
    /** The light of the rides that were put last, for `painter.frame`. */
    glows() {
      if (lit.length !== 5 * count) lit = pools.subarray(0, 5 * count);
      return lit;
    },
    /**
     * Where the rider of `where` is at tick t: x, y from the middle of the ride, height, turn (0 looks to +y), 1 while
     * they walk, 1 when the seat is astride, and 1 when they are drawn with the ride: then the crowd leaves them out.
     * After the pitch and the roll, for who walks: at 9 the ground their feet have covered, at 10 whether they get on
     * just now, or stand and wait.
     * @param {import('../../contracts.js').Whereabouts} where
     * @param {Parameters<typeof seated>[3]|null} [who] who it is, so that they can be drawn with the ride
     */
    rider(where, t, calm, who) {
      const stand = stands.get(where.ride);
      const round = stand?.rounds[where.round];
      if (!round || stand.unseen) return null;
      const look = showOf(stand.ride.kind);
      if (!look?.rider) return null;
      const seat = look.rider(where.seat, round, t, where.round, calm);
      for (let i = 0; i < 5; i++) at[i] = seat[i];
      const seats = models.of(stand.ride.kind)?.seats?.['0'];
      at[5] = seats?.[where.seat % seats.length]?.[4] === 'straddle' ? 1 : 0;
      at[7] = seat[5] ?? 0;
      at[8] = seat[6] ?? 0;
      at[6] = who && painter.live && look === SHOWS[stand.ride.kind] && !seat[4] ? 1 : 0;
      // Only now: these ask the show again, which writes over `seat`.
      at[9] = at[4] ? stand.feet.far(look, where.seat, round, t, where.round, calm) : 0;
      at[10] = at[4] && stand.feet.moves(look, where.seat, round, t, where.round, calm, at[0], at[1], at[2]) ? 1 : 0;
      if (at[6]) seated(stand, look, where.seat, who);
      if (stand.round) {
        const x = at[0];
        at[0] = at[1];
        at[1] = x;
        at[3] = (1.25 - at[3]) % 1;
        at[8] = -at[8];
      }
      return at;
    },
    forget() {
      shows.clear();
      stands.clear();
      standing = [];
    },
  };
}
