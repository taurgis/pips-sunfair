/**
 * @file Riding along in the front car of a coaster or the front half of the ferry, beside Pip: what the ride along (index.js) asks of a way there is
 * to ride. The train sets off with the next round of the day, or by itself when none comes soon.
 */
import { readTrack } from '../../core/coaster/index.js';
import { sortOf } from '../../core/coaster/sorts.js';
import { wetPose } from '../rides/coaster-wet.js';
import { movingOf } from '../rides/form.js';
import { drenched } from '../sky/spray.js';
import { LAYING } from '../track/index.js';
import { createPipWear } from './feast-pip.js';
import { coasterRoomSteps, isWorn } from './feast-room.js';
import { treeRoom } from './coaster-trees.js';
import { boxesOf, createFigure, PIECES } from './figure.js';
import { createPipMoves, moment } from './pip.js';
import { createSeat, inCar, seatsOf } from './seat.js';
import { sightsOf } from './world.js';
import { VISITORS, WARM_BIT } from './who.js';

/** A round that begins no later than so many ticks from now is waited for; else the train does a round of its own. */
const SOON = 120;
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** Pip's walk along the back platform: so far from the middle of the rails, clear of the cars, and of the booth. */
const PLATFORM = 0.47;

/**
 * Where Pip gets into the front car: the way along the back platform, where nobody else walks, from `behind` to `beside`,
 * and his `seat`, in tiles. He hops in from behind, past the booth that stands beside the front car. `home`: the train
 * stands in the station at tick `t`; while it is out on a round he waits on the platform.
 */
export function boardingOf(park, plan, id, t) {
  const ride = park.state.rides.find((one) => one.id === id && one.track);
  if (!ride) return null;
  const home = !plan.rounds(id).map((round) => movingOf(round)).some(([from, to]) => t >= from && t < to);
  const track = readTrack(ride.track);
  const own = seatsOf(track);
  const car = createSeat(track).car(0, [0, 0, 0, 0, 0, 0]);
  const place = (aside, back) => inCar(car, aside, own.up, own.ahead - back, { x: 0, h: 0, y: 0 });
  // The back platform lies towards smaller y (core/coaster/shape.js).
  const side = place(PLATFORM, 0).y < place(-PLATFORM, 0).y ? PLATFORM : -PLATFORM;
  return { home, seat: place(own.pip, 0), beside: place(side, 0.8), behind: place(side, 2.2) };
}

/** @returns {import('./index.js').Vehicle|null} */
export function coasterRide({ park, plan, world }, id) {
  const ride = park.state.rides.find((one) => one.id === id && one.track);
  if (!ride) return null;
  const track = readTrack(ride.track);
  const seat = createSeat(track);
  const own = seatsOf(track);
  const { cars, ahead } = sortOf(track);
  const inTheWay = treeRoom(world.shapes, seat);
  let pip = null;
  let figure = null;
  let course = /** @type {{ from: number, to: number }|null} */ (null);
  /** The second of the screen at which the train set off by itself, null before. */
  let left = /** @type {number|null} */ (null);
  let enteredAt = 0;
  /** The still views of the calm ride, and the one that is shown. */
  let stills = /** @type {ReturnType<typeof seat.stills>} */ ([]);
  let shown = /** @type {(typeof stills)[number]|null} */ (null);
  /** Whether the eyes go along with the car just now. */
  let tilted = false;
  const car = [0, 0, 0, 0, 0, 0];
  const behind = [0, 0, 0, 0, 0, 0];
  const pipCar = new Float32Array(12);
  const pipPoses = new Float32Array(PIECES * 12);
  const pipMoment = moment();
  const spot = { x: 0, h: 0, y: 0 };
  /* The seats of the front car and of the two behind it: who sits there is not drawn. */
  const seats = Array.from({ length: 3 * ahead.length * 2 }, () => ({ x: 0, h: 0, y: 0 }));
  /** Puts the seats of car `place` of those three, which stands as `at` says. */
  function seatsIn(place, at) {
    for (let row = 0; row < ahead.length; row++) {
      const n = (place * ahead.length + row) * 2;
      inCar(at, own.pip, own.up, ahead[row], seats[n]);
      inCar(at, own.child, own.up, ahead[row], seats[n + 1]);
    }
  }
  /** What the ride takes up, worked out when the child first gets on: what of a feast would be in it is left out. */
  let room = null;
  let wear = null;
  let calmNow = false;

  /**
   * The round of the day that the child rides in: the one that begins next. The ticks at which its train leaves and
   * comes back, or null when none comes soon: then the train goes empty but for the two of them, as after being laid.
   */
  function courseAt(t) {
    const found = plan.rounds(ride.id).map((round) => movingOf(round)).find(([start]) => start >= t - 2);
    return found && found[0] - t <= SOON ? { from: found[0], to: found[1] } : null;
  }

  return {
    get course() { return course; },
    get seconds() { return seat.seconds + (course ? 0 : LAYING); },
    length: seat.seconds,
    enter(t, calm) {
      calmNow = calm;
      enteredAt = t;
      room ??= coasterRoomSteps(seat);
      world.feast?.keepOut(room);
      wear = createPipWear({ park, world }, ride);
      course = courseAt(t);
      left = null;
      shown = null;
      pip = createPipMoves(seat, sightsOf(park, ride), calm);
    },
    at(t, now) {
      if (course) return clamp((t - course.from) / Math.max(1, course.to - course.from), 0, 1) * seat.seconds;
      return left === null ? 0 : clamp(now - left - LAYING, 0, seat.seconds);
    },
    /** A train that goes by itself is placed by the clock of the screen: for a still view that clock stands. */
    clock: (sec, now, still) => (still && !course ? (left ?? now) + sec : now),
    eye(sec, out, tall, open, across, lift) {
      seat.eye(sec, out, tall, open, across, lift);
      tilted = Boolean(out.axes);
      // Calm: nobody goes upside down. A looping is seen from beside it.
      if (shown?.round) seat.beside(shown.round, out);
    },
    still(k, views) {
      if (stills.length !== views) stills = seat.stills(views);
      shown = stills[k];
      return shown.sec;
    },
    frame(sec) {
      seat.car(sec, car);
      seatsIn(0, car);
      // The car behind is under the eyes: who sits there is not drawn either.
      seat.car(sec, behind, 1);
      seatsIn(1, behind);
      // On top of a looping the heads come together: there those of the third car would be in the way as well.
      if (tilted && cars > 2) seat.car(sec, behind, 2);
      seatsIn(2, behind);
    },
    /** Who sits in the front car is not drawn there: Pip and the child have those seats. */
    hidden(model, x, h, y) {
      if (world.feast?.hides(model, x, h, y) || inTheWay(model, x, h, y)) return true;
      const worn = isWorn(model);
      if (!worn && !VISITORS.has(model)) return false;
      // A hat stands high over where its wearer sits.
      return seats.some((at) => Math.hypot(x - at.x, y - at.y) < 0.24 && h - at.h > -0.35 && h - at.h < (worn ? 0.9 : 0.35));
    },
    add(gather, sec, now) {
      const entry = world.shapes.find('pip', 'friend');
      if (!entry) return;
      figure ??= createFigure(boxesOf(entry));
      seat.car(sec, car);
      inCar(car, own.pip, own.up, own.ahead, spot);
      const turn = car[3] * TAU, pitch = car[4] * TAU, roll = car[5] * TAU;
      const ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
      pipCar.set([ct * cr + st * sp * sr, -ct * sr + st * sp * cr, st * cp, spot.x, cp * sr, cp * cr, -sp, spot.h,
        -st * cr + ct * sp * sr, st * sr + ct * sp * cr, ct * cp, spot.y]);
      pip.at(sec, pipMoment);
      // Splashed, Pip squeezes his eyes shut and shakes his head with his ears flying, like everybody in the train.
      const wet = wetPose(drenched(track, sec / seat.seconds, 0), calmNow, 0);
      if (wet.shut) {
        pipMoment.lids = true;
        pipMoment.turn += wet.turn * TAU * 1.6;
        pipMoment.tilt += wet.roll * TAU;
        pipMoment.ears += Math.abs(wet.turn) * 6;
      }
      figure.pose(pipMoment, pipCar, now, pipPoses);
      const one = gather.moving.next();
      Object.assign(one, { entry, x: spot.x, h: spot.h, y: spot.y, paint: 0, how: WARM_BIT, poses: PIECES, matrices: pipPoses, model: 'pip' });
      wear?.add(gather, pipPoses, pipMoment.ears, now);
    },
    get own() { return wear?.own; },
    /** The child sits: a train that waits for no round sets off. */
    go(now) {
      if (course || left !== null) return;
      left = now;
      world.lap(ride.id);
      world.record(enteredAt, left, false);
    },
    motion: (sec) => (sec > 0 && sec < seat.seconds ? seat.motion(sec) : null),
  };
}
