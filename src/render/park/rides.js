/**
 * @file The rides of the park on the screen: the ride itself at a moment of its round, the parts that move by
 * themselves, and where each rider is, from the door to the seat and back. All from the plan and the exact time.
 */
import { lasting } from '../../shared/clock.js';
import { RIDES, specOf, turnDir } from '../../shared/catalog/index.js';
import { LATER_RIDE_SETS } from '../../shared/later-sets.js';
import { endOf, startOf } from '../rides/form.js';
import { SHOWS } from '../rides/index.js';
import { createFeet } from './feet.js';
import { createNod } from './nod.js';
import { sketchShow } from './show.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../../contracts.js').Park} Park */

const PICKED = 2;
const SHEER = 16;
/** Rides that may stand in the park at once, with room to spare. */
const POOLS = 64;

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
 * @param {(x: number, y: number) => number} [lift] how high a bridge lies over a place, for the boats that pass under it
 */
export function createRideDrawing(painter, models, lift) {
  /** kind → show */
  const shows = new Map();
  /** ride id → the lap that its train is doing just after it was laid, which the day knows nothing of. */
  const laps = new Map();
  /** ride id → what is known of that ride, and its live parts of this frame */
  const stands = new Map();
  /** The same in a list, which a frame goes through without making anything new. */
  let standing = [];
  /** The id of the ride that is looked into: its roof and walls are half there, so that who is inside is seen. */
  let glass = -1;
  /** Quays that wiggle, and the place where one could stand. */
  const nods = createNod();
  /** The ride that somebody rides along on. */
  let ridden = -1;
  /** Where a rider is, for the crowd: see `rider`. */
  const at = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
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

  /** A ride whose set is not here yet or did not come: nothing of it is drawn but a bandstand on its lot. */
  const waiting = (kind) => !models.of(kind) && (LATER_RIDE_SETS.includes(kind) || models.missed?.(kind));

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

  /** The show of this ride: most kinds have one for all, a coaster has one for each track and a quay one for its way. */
  const showFor = (ride) => {
    const made = showOf(ride.kind);
    const way = made?.of ? made.of(ride, lift) : made;
    return (ride.id === ridden && way?.ridden) || way;
  };

  /** The share of its lap that this train has done at this second of the screen, or -1 when it does none. */
  function lapped(id, seconds) {
    const lap = laps.get(id);
    if (!lap) return -1;
    if (lap.born < 0) lap.born = seconds;
    const k = (seconds - lap.born - lap.wait) / lap.long;
    if (k < 1) return Math.max(0, k);
    laps.delete(id);
    return -1;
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
        ride, spec, rounds, face: ride.face ?? 0,
        riders: rounds.map((round) => round.seats.reduce((n, visitor) => n + (visitor >= 0 ? 1 : 0), 0)),
        // What stands till the end of the day is still there at its last tick, under the evening card.
        from: there?.[0] ?? ride.opens, to: lasting(there?.[1] ?? ride.until),
        x: ride.x + spec.cx, y: ride.y + spec.cy, how: 0, paint: ride.paint ?? 0,
        // How far the feet of its riders have gone.
        feet: createFeet(),
        // What `painter.live` gets: the live parts and riders, `count` of them, and where each part of the show went.
        // What a show says is far from its ride (a train out on its track) goes by itself, with its own middle.
        list: [], count: 0, map: [], far: [], farCount: 0, middle: [0, 0],
        // Far outside the screen: what moves on it is not worked out.
        unseen: false,
      });
    }
    standing = [...stands.values()];
  }

  const part0 = () => ({
    model: '', frame: '', x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, live: true,
    paint: undefined, on: undefined, joins: undefined,
  });

  /** The next free part in a list of a ride; the lists and their parts are used again in every frame. */
  const next = (stand, far) => (far ? (stand.far[stand.farCount++] ??= part0()) : (stand.list[stand.count++] ??= part0()));

  /** Where a part that the show has at (x, y) from the middle lies when the ride looks another way: the show looks south. */
  const turned = (x, y, face) => (face ? turnDir([x, y], face) : null);

  /**
   * The parts of a ride: pictures at once, what is live into the ride's list. The list of the show is used again
   * by the next ride of this kind, so it is copied, and `on` and `joins` follow their parts to the new places.
   */
  function gather(stand, all) {
    const { map, x, y, how, paint, middle, face } = stand;
    let live = 0;
    let away = 0;
    for (let i = 0; i < all.length; i++) map[i] = !all[i].live ? undefined : all[i].away ? away++ : live++;
    for (let i = 0; i < all.length; i++) {
      const part = all[i];
      const round = turned(part.x, part.y, face);
      const dx = round ? round[0] : part.x;
      const dy = round ? round[1] : part.y;
      if (!part.live) {
        painter.put(painter.id(part.model, part.frame, face), x + dx, part.height, y + dy, 0, how, part.paint ?? paint);
        continue;
      }
      const copy = next(stand, part.away);
      copy.model = part.model;
      copy.frame = part.frame;
      copy.x = part.away ? dx - middle[0] : dx;
      copy.y = part.away ? dy - middle[1] : dy;
      copy.height = part.height;
      copy.turn = part.turn + face / 4;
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
    const far = Boolean(look.middle);
    const part = next(stand, far);
    part.model = who.model;
    const shut = at[12] ? who.sit.replace(/sit$/, 'sit-shut') : null;
    part.frame = shut || (look.sits && who[look.sits]) || (at[11] && who.up) || (at[5] ? who.straddle : who.sit);
    part.x = far ? at[0] - stand.middle[0] : at[0];
    part.y = far ? at[1] - stand.middle[1] : at[1];
    part.height = at[2];
    part.turn = at[3];
    part.pitch = at[7] ?? 0;
    part.roll = at[8] ?? 0;
    part.paint = who.paint;
    part.on = look.on ? stand.map[look.on(seat)] : undefined;
    part.joins = undefined;
  }

  /** The ride that is about to be put down, gathered like one that stands there. */
  const held = { x: 0, y: 0, how: 0, paint: 0, face: 0, list: [], count: 0, map: [], far: [], farCount: 0, middle: [0, 0] };

  return {
    show,
    /**
     * Puts a ride that is about to be put down, whole and at rest: what turns is not in its still picture.
     * @param {string} kind @param {number} x @param {number} y its first tile
     * @param {import('../../contracts.js').Face} [face] the way it will look
     * @returns {boolean} false for a kind that is no ride
     */
    hold(kind, x, y, how, calm, face = 0) {
      const spec = specOf({ kind, face });
      const look = spec && showOf(kind);
      if (!look) return false;
      if (waiting(kind)) {
        painter.put(painter.id('bandstand', 'e'), x + spec.cx, 0, y + spec.cy, 0.5, how, 0);
        return true;
      }
      Object.assign(held, { x: x + spec.cx, y: y + spec.cy, how, face, count: 0, farCount: 0 });
      const frame = look.frame(-1, -1, calm, 0);
      if (frame) painter.put(painter.id(kind, frame, face), held.x, 0, held.y, 0.5, how, 0);
      look.middle?.(-1, held.middle);
      if (look.parts) gather(held, look.parts(-1, -1, calm, 0));
      if (held.count) painter.live?.(held.x, held.y, how, 0, held.list, held.count);
      // What is far from the ride goes round a middle of its own, such as the boats of a quay.
      if (held.farCount) painter.live?.(held.x + held.middle[0], held.y + held.middle[1], how, 0, held.far, held.farCount);
      return true;
    },
    /** Somebody rides along on ride `id`, which then goes as `RideShow.ridden` says. @param {number} id */
    rideAlong(id) { ridden = id; },
    /** Ride `id` is drawn half there until told -1. @param {number} id */
    seeThrough(id) { glass = id; },
    nod: nods.nod,
    there: nods.there,

    /**
     * Puts every ride that stands there at tick t.
     * @param {number} t @param {boolean} calm @param {number} [picked] id of the chosen one
     * @param {string|null} [away] a kind that is drawn elsewhere now, such as a giant who is getting up
     * @param {import('./view.js').InView} [inView] without it everything is drawn
     * @param {number} [seconds] the clock of the screen, for a lap
     */
    put(t, calm, picked, away, inView, seconds = 0) {
      count = 0;
      for (let n = 0; n < standing.length; n++) {
        const stand = standing[n];
        const { ride, spec } = stand;
        stand.count = 0;
        stand.farCount = 0;
        if (t < stand.from || t >= stand.to || ride.kind === away) continue;
        if (waiting(ride.kind)) {
          painter.put(painter.id('bandstand', 'e'), stand.x, 0, stand.y, 0.5, ride.id === picked ? PICKED : 0, 0);
          continue;
        }
        const look = showFor(ride);
        if (!look) continue;
        const aside = nods.of(ride.id, seconds, calm);
        stand.how = ride.id === picked || aside !== null ? PICKED : 0;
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
        if (laps.size) {
          const share = lapped(ride.id, seconds);
          if (share >= 0) k = look.lapK ? look.lapK(share) : share;
        }
        const frame = look.frame(k, i, calm, t);
        const how = ride.id === glass ? stand.how | SHEER : stand.how;
        // Only the picture that stands still goes aside: what moves on it stays where it is.
        if (frame) painter.put(painter.id(ride.kind, frame, stand.face), stand.x + (aside ?? 0), 0, stand.y - (aside ?? 0), 0, how, stand.paint);
        look.middle?.(k, stand.middle);
        stand.unseen = Boolean(look.parts && inView && !inView.ride(stand.x, stand.y)
          // A train out on its track can be on the screen while its station is not.
          && !(look.middle && inView.ride(stand.x + stand.middle[0], stand.y + stand.middle[1])));
        if (stand.unseen) continue;
        if (look.parts) {
          // The fifth: how many of the seats are taken in this round, for what a ride shows under or about them.
          gather(stand, look.parts(k, i, calm, t, i < 0 ? undefined : stand.riders[i]));
        }
        // The painter lights every ride that has live parts by itself; one of still pictures only would stay dark.
        if (!stand.count) pool(ride, spec);
      }
      nods.put(painter, seconds, calm);
    },
    /**
     * The train of this ride does a round now, after `wait` seconds in its station; only one that has a track does.
     * @param {import('../../contracts.js').Ride} ride @param {number} wait @returns {number} the seconds it takes, or 0
     */
    lap(ride, wait) {
      const long = showFor(ride)?.lap;
      if (!long) return 0;
      laps.set(ride.id, { born: -1, wait, long });
      return wait + long;
    },
    /** Another park: no train is on a lap. */
    rest() {
      laps.clear();
    },
    /** Sends what was gathered of each ride. Call it after everybody who rides has had `rider`. */
    flush() {
      for (let n = 0; n < standing.length; n++) {
        const stand = standing[n];
        if (stand.count) painter.live?.(stand.x, stand.y, stand.how, stand.paint, stand.list, stand.count);
        if (stand.farCount) {
          const [mx, my] = stand.middle;
          painter.live?.(stand.x + mx, stand.y + my, stand.how, stand.paint, stand.far, stand.farCount, stand);
        }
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
      if (!round || stand.unseen || waiting(stand.ride.kind)) return null;
      const look = showFor(stand.ride);
      if (!look?.rider) return null;
      // Who is still on the ride tells when they get off: their leg began at the door and is `k` of the way.
      const began = round.from + 2 * where.seat + 1;
      const leaves = where.k > 0 && where.k < 1 ? began + (t - began) / where.k : undefined;
      const seat = look.rider(where.seat, round, t, where.round, calm, leaves);
      for (let i = 0; i < 5; i++) at[i] = seat[i];
      const seats = models.of(stand.ride.kind)?.seats?.['0'];
      at[5] = seats?.[where.seat % seats.length]?.[4] === 'straddle' ? 1 : 0;
      at[7] = seat[5] ?? 0;
      at[8] = seat[6] ?? 0;
      at[11] = seat[7] ?? 0;
      // 1 while their eyes are squeezed shut against water.
      at[12] = seat[8] ?? 0;
      // The show has its riders in the ride that looks south. What walks is measured there, and then turned with it.
      const sx = at[0];
      const sy = at[1];
      const way = turned(sx, sy, stand.face);
      if (way) {
        [at[0], at[1]] = way;
        at[3] += stand.face / 4;
      }
      at[6] = who && painter.live && SHOWS[stand.ride.kind] && !seat[4] ? 1 : 0;
      // Only now: these ask the show again, which writes over `seat`.
      at[9] = at[4] ? stand.feet.far(look, where.seat, round, t, where.round, calm) : 0;
      at[10] = at[4] && stand.feet.moves(look, where.seat, round, t, where.round, calm, sx, sy, at[2]) ? 1 : 0;
      if (at[6]) seated(stand, look, where.seat, who);
      return at;
    },
    forget() {
      shows.clear();
      stands.clear();
      standing = [];
    },
  };
}
