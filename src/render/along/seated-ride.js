/**
 * @file Riding along from a seat of a ride that carries its riders: the child sits beside a real visitor of the next
 * round, and the eyes go where the seat goes.
 */
import { RIDES, specOf, turnDir } from '../../shared/catalog/index.js';
import { SHOWS } from '../rides/index.js';
import { EVENING, SHOW } from '../rides/moonflower-time.js';
import { createLookBack } from './look-back.js';
import { carriedSteps, createCarried } from './carried.js';
import { isWorn, seatRoomSteps } from './feast-room.js';
import { GAZES } from './gazes.js';
import { mateOf, pickRound, pickSeat } from './places.js';
import { VISITORS } from './who.js';
import { createVeins, FLY } from './veins.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** Nobody else is drawn so near to the child's seat, in tiles. */
const OWN = 0.17;

/** @returns {import('./index.js').Vehicle|null} */
export function seatedRide({ park, plan, world }, id) {
  const ride = park.state.rides.find((one) => one.id === id);
  const kinds = ride && SHOWS[ride.kind];
  // A quay has a show of its own, for the way that its boats sail.
  const base = kinds?.of ? kinds.of(ride, world.lift) : kinds;
  // Some go gentler while somebody rides along.
  const show = base?.ridden ?? base;
  if (!show?.carry || !RIDES[ride.kind]) return null;
  if (base.ridden) world.rideAlong(ride.id);
  const spec = specOf(ride);
  /** @type {[number, number]} */
  const middle = [ride.x + spec.cx, ride.y + spec.cy];
  const face = ride.face ?? 0;
  if (!pickRound(plan.rounds(ride.id), show, 0)) return null;
  let course = null;
  let way = null;
  let nth = 0;
  let round = null;
  let seat = 0;
  let calmNow = false;
  /** The way that was worked out last, which one that is, and its room: entering it again keeps both. */
  let made = null;
  let madeFor = '';
  let room = null;
  const own = { x: 0, h: 0, y: 0 };

  const veins = ride.kind === 'moonflower' ? createVeins({ middle, face }) : null;
  const animal = ride.kind === 'sun-clock' ? createLookBack({ middle, face }) : null;

  /** Which round is ridden from tick `now` on, and on which seat of it. */
  function pick(now) {
    const n = pickRound(plan.rounds(ride.id), show, now).nth;
    const of = plan.rounds(ride.id)[n];
    return { nth: n, round: of, seat: pickSeat(ride.kind, of.seats) };
  }

  const wayOf = (of, calm) => ({
    show, middle, face, ...of, mate: mateOf(ride.kind, of.round.seats, of.seat), calm, gaze: GAZES[ride.kind] ?? GAZES.any,
  });

  function keep(of, calm, worked) {
    made = worked;
    madeFor = `${of.nth} ${calm}`;
    room = seatRoomSteps(worked);
  }

  return {
    get course() { return course; },
    get seconds() { return way?.seconds ?? 0; },
    get length() { return way?.seconds ?? 0; },
    /**
     * The way of the eyes is long to work out: these steps do it before `enter`, while the screen goes on.
     * @yields as `carriedSteps`
     */
    *ahead(now, calm) {
      const of = pick(now);
      keep(of, calm, yield* carriedSteps(wayOf(of, calm)));
    },
    enter(now, calm) {
      calmNow = calm;
      const of = pick(now);
      ({ nth, round, seat } = of);
      if (madeFor !== `${nth} ${calm}`) keep(of, calm, createCarried(wayOf(of, calm)));
      way = made;
      course = { from: way.from, to: way.to };
      world.feast?.keepOut(room);
    },
    at(now) {
      return clamp((now - course.from) / (course.to - course.from), 0, 1) * way.seconds;
    },
    clock: (_sec, now) => now,
    eye: (sec, out) => way.eye(sec, out),
    frame(sec) {
      const tick = course.from + (sec / way.seconds) * (course.to - course.from);
      const at = show.carry(seat, show.time(round, tick), tick, nth, calmNow);
      const [x, y] = turnDir([at[0], at[1]], face);
      Object.assign(own, { x: middle[0] + x, h: at[2], y: middle[1] + y });
      animal?.frame(tick, own);
    },
    hidden: (model, x, h, y) => (veins && model === FLY) || Boolean(world.feast?.hides(model, x, h, y))
      // Who sits where the child sits is not drawn, nor their hat, which stands high over the seat.
      || ((VISITORS.has(model) || isWorn(model)) && Math.hypot(x - own.x, y - own.y) < OWN
        && h - own.h > -0.35 && h - own.h < (isWorn(model) ? 0.9 : 0.35)),
    glance: (model, shape) => animal?.turn(model, shape) ?? 0,
    add(_gather, sec) {
      if (!veins) return;
      const tick = course.from + (sec / way.seconds) * (course.to - course.from);
      veins.frame(show.time(round, tick) * SHOW, tick, round.from >= EVENING, calmNow, world.recorder);
    },
    /** The inside of the bud and its lights, drawn beside what the park recorded. */
    get own() { return veins; },
    motion: () => null,
  };
}
