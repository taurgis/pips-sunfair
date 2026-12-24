/**
 * @file The rides of the park on the screen: the ride itself at a moment of its round, the parts that move by
 * themselves, and where each rider is, from the door to the seat and back. All from the plan and the exact time.
 */
import { RIDES } from '../../shared/catalog/index.js';
import { movingOf } from '../rides/form.js';
import { SHOWS } from '../rides/index.js';
import { sketchShow } from './show.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../../contracts.js').Park} Park */

const PICKED = 2;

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
  /** ride id → { ride, show, spec, rounds, k, round } */
  const stands = new Map();
  /** The parts of one ride that are drawn live, gathered anew each time. */
  const live = [];
  const at = [0, 0, 0, 0, 0, 0];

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
      const spec = RIDES[ride.kind];
      if (!spec) continue;
      const there = plan?.stands && plan.input.rides.some((other) => other.id === ride.id) ? plan.stands(ride.id) : null;
      stands.set(ride.id, { ride, spec, rounds, from: there?.[0] ?? ride.opens, to: there?.[1] ?? ride.until ?? 1200 });
    }
  }

  /** The ride that is being put: its middle, how it is drawn and in which colours. */
  const here = { x: 0, y: 0, how: 0, paint: 0 };

  /** The parts of a ride: pictures one by one, what is live all at once. */
  function putParts(all) {
    const { x, y, how, paint } = here;
    live.length = 0;
    for (let i = 0; i < all.length; i++) {
      const part = all[i];
      if (part.live) live.push(part);
      else painter.put(painter.id(part.model, part.frame), x + part.x, part.height, y + part.y, 0, how, part.paint ?? paint);
    }
    if (live.length) painter.live?.(x, y, how, paint, live, live.length);
  }

  return {
    show,
    /**
     * Puts every ride that stands there at tick t.
     * @param {number} t @param {boolean} calm @param {number} [picked] id of the chosen one
     */
    put(t, calm, picked) {
      for (const stand of stands.values()) {
        const { ride, spec } = stand;
        if (t < stand.from || t >= stand.to) continue;
        const look = showOf(ride.kind);
        if (!look) continue;
        const x = ride.x + spec.cx;
        const y = ride.y + spec.cy;
        const how = ride.id === picked ? PICKED : 0;
        const paint = ride.paint ?? 0;
        const i = roundAt(stand.rounds, t);
        let k = -1;
        if (i >= 0) {
          const round = stand.rounds[i];
          if (look.time) k = look.time(round, t);
          else {
            const [start, end] = movingOf(round);
            k = Math.max(0, Math.min(1, (t - start) / (end - start)));
          }
        }
        const frame = look.frame(k, i, calm, t);
        if (frame) painter.put(painter.id(ride.kind, frame), x, 0, y, 0, how, paint);
        if (look.parts) {
          here.x = x;
          here.y = y;
          here.how = how;
          here.paint = paint;
          putParts(look.parts(k, i, calm, t));
        }
      }
    },
    /**
     * Where the rider of `where` is at tick t: x, y from the middle of the ride, height, turn (0 looks to +y), 1 while
     * they walk, and 1 when the seat is astride.
     * @param {import('../../contracts.js').Whereabouts} where
     */
    rider(where, t, calm) {
      const stand = stands.get(where.ride);
      const round = stand?.rounds[where.round];
      if (!round) return null;
      const look = showOf(stand.ride.kind);
      if (!look?.rider) return null;
      const seat = look.rider(where.seat, round, t, where.round, calm);
      for (let i = 0; i < 5; i++) at[i] = seat[i];
      const seats = models.of(stand.ride.kind)?.seats?.['0'];
      at[5] = seats?.[where.seat % seats.length]?.[4] === 'straddle' ? 1 : 0;
      return at;
    },
    forget() {
      shows.clear();
      stands.clear();
    },
  };
}
