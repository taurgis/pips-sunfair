/**
 * @file Riding along in the park train: the child gets on where it stops next and rides one round, on the
 * back bench of the first basket, with Pip on the bench ahead who points at what comes by (train-pip.js).
 */
import { readTrain } from '../../core/train/index.js';
import { TRAIN } from '../trains/numbers.js';
import { RAIL } from '../trains/way.js';
import { boxesOf, createFigure, PIECES } from './figure.js';
import { moment } from './pip.js';
import { createPipWear } from './feast-pip.js';
import { isWorn, trainRoomSteps } from './feast-room.js';
import { createTrainPip } from './train-pip.js';
import { createTrainSeat } from './train-seat.js';
import { sightsOf } from './world.js';
import { VISITORS, WARM_BIT } from './who.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** Ticks that the child sits before the train leaves. */
const SEATED = 5;
const OWN = 0.14;
/** A lamp of a path that stands nearer to the rails than this is left out: the basket would go through it. */
const LAMP = 0.46;
/** What grows a crown, and so much more room than straight along for where the basket swings out in a bend. */
const CROWNS = /^(tree2?|pink|(snow|stone)?pine|spruce|willow|palm)$/;
const BEND = 0.16;

/**
 * The visits of the timetable between which the child rides: from the next departure once round the loop, or to the
 * far end of a line and back, so that they get off where they got on.
 * @param {import('../../contracts.js').TrainDay} day @param {number} stops @param {boolean} closed @param {number} t
 */
export function trip(day, stops, closed, t) {
  const { visits } = day;
  const legs = Math.max(1, closed ? stops : 2 * (stops - 1));
  let i = visits.findIndex((visit, n) => visit.to - SEATED >= t && n + legs < visits.length && visits[n + legs].from <= day.to);
  if (i < 0) i = Math.max(0, visits.length - 1 - legs);
  const end = visits[Math.min(visits.length - 1, i + legs)];
  return { from: visits[i].to - SEATED, to: Math.min(day.to, end.from + 2) };
}

/**
 * How near the rails a tree of each model may stand: so far its crown reaches at the height of the basket, and the
 * basket half as wide as its cloth; 0 for what is no tree.
 * @param {any} shapes
 */
function crownsOf(shapes) {
  const found = new Map();
  return (model) => {
    let far = found.get(model);
    if (far !== undefined) return far;
    const entry = CROWNS.test(model) ? shapes.find(model, 'e') : null;
    far = 0;
    if (entry) {
      const [at, count] = entry.lods[0];
      const view = new DataView(entry.data.buffer, entry.data.byteOffset + at, count * 12);
      for (let i = 0; i < count; i++) {
        const [x, h, y] = [0, 2, 4].map((k) => view.getInt16(i * 12 + k, true) / 2000);
        if (h > RAIL + TRAIN.basket.rim - 0.1 && h < RAIL + TRAIN.basket.roof.top + 0.1) far = Math.max(far, Math.hypot(x, y));
      }
      if (far) far += TRAIN.basket.roof.side + BEND;
    }
    found.set(model, far);
    return far;
  };
}

/** @returns {import('./index.js').Vehicle|null} */
export function trainRide({ park, plan, world }, id) {
  const train = park.state.trains?.find((one) => one.id === id);
  const day = train && plan.train?.(id);
  if (!day) return null;
  const rails = readTrain(train, park.state.paths);
  let seat = null;
  let course = null;
  let figure = null;
  let moves = null;
  const sights = sightsOf(park, { id: -1 });
  const { line } = rails;
  /** Whether something that stands at (x, y) reaches `far` or less from there to the middle of the rails. */
  const onRails = (x, y, far) => {
    for (let i = 0; i < line.n; i++) if (Math.hypot(x - line.x[i], y - line.y[i]) < far) return true;
    return false;
  };
  const crowned = crownsOf(world.shapes);
  let room = null;
  let wear = null;
  const taken = [{ x: 0, y: 0, h: 0, heading: 0 }, { x: 0, y: 0, h: 0, heading: 0 }];
  const car = new Float32Array(12);
  const poses = new Float32Array(PIECES * 12);
  const pipMoment = moment();

  return {
    get course() { return course; },
    get seconds() { return seat?.seconds ?? 0; },
    get length() { return seat?.seconds ?? 0; },
    /** The train starts without a dive in calm motion: that is the veil of the calm ride. */
    enter(t, calm) {
      room ??= trainRoomSteps(line);
      world.feast?.keepOut(room);
      wear = createPipWear({ park, world }, { tile: rails.stops[0].platform[0] });
      course = trip(day, rails.stops.length, rails.closed, t);
      seat = createTrainSeat({ rails, day, ...course });
      const spot = { x: 0, y: 0, h: 0, heading: 0 };
      moves = createTrainPip(seat.seconds, (sec) => seat.seatAt(seat.seats.pip, sec, spot), sights, seat.side, calm);
    },
    at: (t) => clamp((t - course.from) / (course.to - course.from), 0, 1) * seat.seconds,
    clock: (_sec, now) => now,
    eye: (sec, out, tall) => seat.eye(sec, out, tall),
    frame(sec) {
      seat.seatAt(seat.seats.pip, sec, taken[0]);
      seat.seatAt(seat.seats.child, sec, taken[1]);
    },
    hidden(model, x, h, y) {
      if (world.feast?.hides(model, x, h, y)) return true;
      // What a feast hangs on a lamp goes with the lamp.
      if (model === 'lamp' || model.endsWith('-lamp')) return onRails(x, y, LAMP);
      // A tree whose crown would come into the basket is left out of the ride; in the park it stays.
      const crown = crowned(model);
      if (crown) return onRails(x, y, crown);
      const animal = model.startsWith('train-') ? model.slice(6).replace(/-far$/, '') : model;
      const worn = isWorn(model);
      return (worn || VISITORS.has(animal))
        && taken.some((at) => Math.hypot(x - at.x, y - at.y) < OWN && h - at.h > -0.35 && h - at.h < (worn ? 0.9 : 0.35));
    },
    /* The first basket is the one whose middle is near the child's seat. */
    sitsIn: (model, x, y) => model === 'train-basket' && Math.hypot(x - taken[1].x, y - taken[1].y) < 0.45,
    add(gather, sec, now) {
      const entry = world.shapes.find('pip', 'friend');
      if (!entry) return;
      figure ??= createFigure(boxesOf(entry));
      const at = taken[0];
      const ct = Math.cos(at.heading), st = Math.sin(at.heading);
      car.set([ct, 0, st, at.x, 0, 1, 0, at.h, -st, 0, ct, at.y]);
      moves.at(sec, pipMoment);
      figure.pose(pipMoment, car, now, poses);
      const one = gather.moving.next();
      Object.assign(one, { entry, x: at.x, h: at.h, y: at.y, paint: 0, how: WARM_BIT, poses: PIECES, matrices: poses, model: 'pip' });
      wear?.add(gather, poses, pipMoment.ears, now);
    },
    get own() { return wear?.own; },
    motion: () => null,
  };
}
