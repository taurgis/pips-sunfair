/**
 * @file Where the eyes of the child are on a coaster, as a function of the time of its round: beside Pip in the front
 * car, on the right, just behind and above the seat. Where one looks is more level than the track, so that going up one
 * looks out over the park and not at the sky, and it turns softly, never faster than `TURN` a second. Known before the
 * train leaves, so it can be smoothed over the time to come too. Pure.
 */
import { pointAt } from '../../core/coaster/index.js';
import { FAST, STATION } from '../../core/coaster/rules.js';
import { CAR } from '../../core/coaster/shape.js';
import { sortOf } from '../../core/coaster/sorts.js';
import { carAt, frontOf } from '../rides/coaster-cars.js';
import { beside, goAlong, roundsOf, shareAt } from './turned.js';

/** Samples a second. */
const RATE = 30;
/** So far the eyes are turned to who sits beside the child, radians. */
const TO_PIP = 0.08;
/** The most that the look turns round in a second, in radians. */
export const TURN = (40 * Math.PI) / 180;
const TAU = Math.PI * 2;
/** A slope down from which on they cheer. */
const DROP = (-20 * Math.PI) / 180;
/** Pip's head as the eyes have to keep it: so high over the floor of the seat, so wide to each side, in tiles. */
const HEAD = Object.freeze({ up: 0.3, round: 0.24 });

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** The mean of a little time on both sides of each sample, three times over: soft. `rate`: samples a second. */
export function smooth(list, seconds, rate = RATE) {
  const w = Math.max(1, Math.round((seconds * rate) / 3));
  let now = list;
  for (let pass = 0; pass < 3; pass++) {
    const out = new Float64Array(now.length);
    const at = (i) => now[clamp(i, 0, now.length - 1)];
    let sum = 0;
    for (let i = -w; i <= w; i++) sum += at(i);
    for (let i = 0; i < now.length; i++) {
      out[i] = sum / (2 * w + 1);
      sum += at(i + w + 1) - at(i - w);
    }
    now = out;
  }
  return now;
}

/** No step between two samples larger than `most`, seen forwards and backwards, so that it also starts early. */
export function limit(list, most) {
  const forward = Float64Array.from(list);
  for (let i = 1; i < list.length; i++) forward[i] = forward[i - 1] + clamp(list[i] - forward[i - 1], -most, most);
  const back = Float64Array.from(list);
  for (let i = list.length - 2; i >= 0; i--) back[i] = back[i + 1] + clamp(list[i] - back[i + 1], -most, most);
  return forward.map((v, i) => (v + back[i]) / 2);
}

/**
 * A place in the car: `aside` to its left, `up` and `ahead`, as the car is turned, sloped and leaning.
 * @param {number[]} car x, y, height, turn, pitch, roll (`carAt`) @param {{ x: number, h: number, y: number }} out
 */
export function inCar(car, aside, up, ahead, out) {
  const turn = car[3] * TAU;
  const pitch = car[4] * TAU;
  const roll = car[5] * TAU;
  const x1 = aside * Math.cos(roll) - up * Math.sin(roll);
  const y1 = aside * Math.sin(roll) + up * Math.cos(roll);
  const y2 = y1 * Math.cos(pitch) - ahead * Math.sin(pitch);
  const z2 = y1 * Math.sin(pitch) + ahead * Math.cos(pitch);
  out.x = car[0] + x1 * Math.cos(turn) + z2 * Math.sin(turn);
  out.h = car[2] + y2;
  out.y = car[1] - x1 * Math.sin(turn) + z2 * Math.cos(turn);
  return out;
}

/** The seats in the front row of the front car: Pip sits left, the child right. @param {{ sort?: string }} track */
export const seatsOf = (track) => Object.freeze({ child: -CAR.seat.aside, pip: CAR.seat.aside, up: CAR.seat.up, ahead: sortOf(track).ahead[0] });
/** Those of a coaster. */
export const SEATS = seatsOf({});

/** @param {import('../../contracts.js').Track} track */
export function createSeat(track) {
  const seconds = track.seconds;
  const { gap, cars } = sortOf(track);
  const own = seatsOf(track);
  /** How far the child's row lies ahead of where a coaster's does: the eyes go with it. */
  const further = own.ahead - CAR.seat.ahead;
  const count = Math.ceil(seconds * RATE) + 1;
  const car = [0, 0, 0, 0, 0, 0];
  const yaws = new Float64Array(count);
  const slopes = new Float64Array(count);
  /** Where the front car points, as `yaws` counts round. */
  const points = new Float64Array(count);
  /** Pieces that go upside down or round and round: there the look goes along with the car (turned.js). */
  const rounds = roundsOf(track);
  const alongs = new Float64Array(count);
  let last = null;
  /** The seconds between which the front car is out from under the station's roof and clear of its posts. */
  let from = 0;
  let shut = seconds;
  for (let i = 0; i < count; i++) {
    const k = i / (count - 1);
    const front = frontOf(track, k);
    if (i < count / 2 && front < STATION + 0.8) from = (i + 1) / RATE;
    if (i > count / 2 && shut === seconds && front > track.n * track.step - 1.2) shut = i / RATE;
    alongs[i] = rounds.length ? shareAt(rounds, front) : 0;
    const a = pointAt(track, front + 0.2);
    const b = pointAt(track, front + 2.4);
    let yaw = Math.atan2(b.x - a.x, b.y - a.y);
    const inside = rounds.some((one) => front > one.from - 2.4 && front < one.to);
    // In a looping the way over the ground turns about: the ordinary look is not asked there, and goes straight on.
    if (inside && last !== null) yaw = last;
    if (last !== null) yaw += Math.round((last - yaw) / TAU) * TAU;
    last = yaws[i] = yaw;
    carAt(track, 0, k, car, front);
    slopes[i] = inside ? 0 : -car[4] * TAU;
    points[i] = car[3] * TAU + Math.round((yaw - car[3] * TAU) / TAU) * TAU;
  }
  // Among the posts of the station one looks where the car goes: turned to the first bend already, the eyes would be out
  // to the side, where a post stands.
  const ahead = smooth(yaws, 1.4).map((v, i) => {
    const free = clamp(Math.min(i / RATE - from, shut - i / RATE) / 1.5, 0, 1);
    return points[i] + (v - points[i]) * free;
  });
  const look = limit(ahead, TURN / RATE);
  const slope = smooth(slopes, 0.6);
  const wide = smooth(slopes, 1.2);

  /** The second at which the front car is at `s` tiles. */
  const secondOf = (s) => {
    let i = 0;
    while (i < count - 1 && frontOf(track, i / (count - 1)) < s) i++;
    return i / RATE;
  };

  const read = (list, sec) => {
    const at = clamp(sec * RATE, 0, count - 1);
    const i = Math.min(count - 2, Math.floor(at));
    return list[i] + (list[i + 1] - list[i]) * (at - i);
  };
  const share = (sec) => clamp(sec / seconds, 0, 1);
  const place = { x: 0, h: 0, y: 0 };

  const spot = { x: 0, h: 0, y: 0 };

  /** Where the eyes are at `sec`, and where they would look if Pip did not count. */
  function sit(sec, out, tall) {
    carAt(track, 0, share(sec), car);
    const t = read(slope, sec);
    const sp = Math.sin(t);
    // Going down it leans along with the car. Going up it stays high and moves back, and over towards Pip, so that the
    // nose of the car does not fill the view and he stays in it.
    const back = (t > 0 ? -0.55 - sp * 0.2 : -0.55 * Math.cos(t) - 0.82 * sp * 0.3) - tall * 0.22;
    // On an upright screen they sit higher, most of all going down: else the side of the car is the lower half of it.
    const raise = tall * (0.1 - 0.2 * Math.max(0, sp) + 0.45 * Math.max(0, -sp));
    const up = (t > 0 ? 0.86 : -0.4 * sp + 0.86 * Math.cos(t)) + raise;
    const aside = own.child + Math.max(0, sp) * 0.22 + tall * ((own.pip - own.child) * 0.34 + 0.1);
    // Behind as one looks, not as the car points: in a sharp bend the eyes swing out, and Pip stays before them.
    inCar([car[0], car[1], car[2], read(look, sec) / TAU, 0, car[5]], aside, up, back + further, place);
    const g = read(wide, sec);
    out.x = place.x;
    out.h = place.h;
    out.y = place.y;
    // A little towards Pip and down over the park, so that going up does not show only sky.
    out.yaw = read(look, sec) + TO_PIP + tall * 0.07 + Math.max(0, g) * 0.3;
    out.pitch = clamp(g > 0 ? g * 0.1 : g * 0.62, -0.5, 0.06) - 0.27;
    return out;
  }

  /** How far the eyes have to turn on, to the left above 0, so that the whole of Pip's head is in a picture `open` wide. */
  function short(sec, at, open) {
    inCar(car, own.pip, own.up + HEAD.up, own.ahead, spot);
    const dx = spot.x - at.x;
    const dy = spot.y - at.y;
    const far = Math.hypot(dx, dy);
    const side = Math.atan2(dx, dy) - at.yaw;
    const level = Math.cos(at.pitch) * open;
    const room = ((spot.h - at.h) * Math.sin(at.pitch) * open - HEAD.round) / (far * Math.hypot(1, level));
    const most = Math.max(0, Math.atan(level) + Math.asin(clamp(room, -1, 1)));
    const off = Math.atan2(Math.sin(side), Math.cos(side));
    return off - clamp(off, -most, most);
  }

  /** The turning for one shape of screen, worked through once and as soft as the rest. */
  const turned = new Map();
  function lookFor(tall, open) {
    const key = `${tall.toFixed(2)} ${open.toFixed(2)}`;
    let list = turned.get(key);
    if (!list) {
      const at = { x: 0, h: 0, y: 0, yaw: 0, pitch: 0 };
      const want = new Float64Array(count);
      for (let i = 0; i < count; i++) {
        const sec = i / RATE;
        sit(sec, at, tall);
        want[i] = at.yaw + short(sec, at, open) * (1 - alongs[i]);
      }
      list = limit(smooth(want, 0.6), TURN / RATE);
      turned.set(key, list);
    }
    return list;
  }

  return {
    seconds,
    open: from,
    shut,
    /** The front car at `sec`: x, y, height, turn, pitch, roll. @param {number[]} out */
    car: (sec, out, back = 0) => carAt(track, back, share(sec), out),
    /** How the train goes at `sec`, for the ear: `speed` of the fastest, `lift` on the chain, `brake` at the end. */
    motion(sec) {
      const long = track.n * track.step;
      const gone = frontOf(track, share(sec)) - (cars - 1) * gap / 2;
      const speed = track.speed[Math.floor((((gone % long) + long) % long) / track.step) % track.n];
      return { speed: clamp(speed / FAST, 0, 1), lift: gone < track.lift.to, brake: gone > long - 1.5, drop: read(slope, sec) < DROP };
    },
    /** How steep the track is under the front car, radians, up above 0. */
    slope: (sec) => read(slope, sec),
    /**
     * @param {number} sec @param {import('./camera.js').Eye} out
     * @param {number} [tall] how much the screen stands upright, 0 to 1: then the eyes are further back and over to Pip
     * @param {number} [open] half the width of the picture at distance 1: the eyes turn so that Pip's head is in it
     * @param {number} [across] looked round by hand, radians, which the eyes that go along need to know
     * @param {number} [lift]
     */
    eye(sec, out, tall = 0, open = 1, across = 0, lift = 0) {
      sit(sec, out, tall);
      out.yaw = read(lookFor(tall, open), sec);
      out.axes = null;
      const much = read(alongs, sec);
      return much > 0 ? goAlong(out, car, much, own.child, inCar, across, lift, tall) : out;
    },
    /** The seconds of `views` still views, spread over the ride: where a piece goes round, one is at its top. */
    stills(views) {
      const list = Array.from({ length: views }, (_, k) => ({ sec: ((k + 0.5) / views) * seconds, round: /** @type {any} */ (null) }));
      for (const round of rounds) {
        const middle = secondOf(round.top + gap * 1.5);
        const free = list.filter((one) => !one.round).sort((a, b) => Math.abs(a.sec - middle) - Math.abs(b.sec - middle))[0];
        if (free) Object.assign(free, { sec: middle, round });
      }
      return list.sort((a, b) => a.sec - b.sec);
    },
    /** The eye beside a piece (`stills`). */
    beside: (round, out) => beside(track, round, out),
  };
}
