/**
 * @file The coaster (docs/rides/coaster.md): a raised station, and a train of six cars on a track that the child
 * drew. Every coaster has its own show (`of`), made from its track: the cars where the track says, the gates that
 * lift while the train stands, the friend in the booth, and everybody from the entrance over the stairs into a
 * seat and out on the other side. The train is far from its station for most of a round, so its parts are told
 * apart (`far`) and go with their own middle (`middle`).
 */
import { readTrack } from '../../core/coaster/index.js';
import { FAST } from '../../core/coaster/rules.js';
import RIDE from '../../shared/catalog/rides/coaster.js';
import { CARS, CAR_SHAPES, carAt, frontOf } from './coaster-cars.js';
import { CAR, STATION, placeAt, rowAt } from '../../core/coaster/shape.js';
import { wayTo } from './coaster-walk.js';
import { WALK, livePart, movingOf, partList, place, turn01 } from './form.js';
import { drenched, splashing } from '../sky/spray.js';
import { wetPose } from './coaster-wet.js';

const TAU = Math.PI * 2;
const { seat: SEAT } = CAR;
/** The booth on the back platform: at the end where the trains go, seen along the train. */
const BOOTH = [1.45, -0.595];
/** The share of a round in which the gates swing. */
const SWING = 0.03;
/** Arms go up where a car points this far down (of a turn), and go on until it is level again. */
const DOWN = 0.022;

const clamp01 = (u) => Math.max(0, Math.min(1, u));

/** How far open the gates are: while the train stands. */
const open = (k) => (k <= 0 || k >= 1 ? 1 : 1 - clamp01(k / SWING) + clamp01((k - 1 + SWING) / SWING));

/** The gates and the friend: what every station shows, with or without a train. */
function station(list, from, k, calm, dir) {
  const waving = k > 0 && k < 0.2;
  const pose = waving ? (!calm && Math.floor(k * 60) % 2 ? 'v' : 'w') : 'd';
  place(list[from], 'booth-friend', `${pose}0`, BOOTH[0] * dir, BOOTH[1], STATION.platform, 0);
  const lift = open(k) * 0.25;
  for (let i = 0; i < CARS; i++) {
    const hinge = rowAt(i, dir) - STATION.gate.long / 2 - 0.035;
    livePart(list[from + 1 + i], 'coaster-gate', hinge, STATION.gate.at, STATION.platform + STATION.gate.height, 0, 0, lift);
  }
}

/** The station by itself, before there is a track: for what is shown of the ride as a whole. */
function bare() {
  const list = partList(1 + CARS);
  const nobody = [0, 0, 0, 0, 1, 0, 0, 0];
  return {
    kind: 'coaster',
    still: 'e',
    frame: () => 'e',
    loud: () => 0,
    time: (round, t) => clamp01((t - movingOf(round)[0]) / Math.max(1, movingOf(round)[1] - movingOf(round)[0])),
    parts(k, round, calm) {
      station(list, 0, k, calm, 1);
      return list;
    },
    carry: () => nobody,
    rider: () => nobody,
  };
}

/**
 * The show of one coaster.
 * @param {{ x: number, y: number, track: { points: number[] } }} ride
 */
function showOf(ride) {
  const track = readTrack(ride.track);
  const { dir } = track.station;
  const [mx, my] = [ride.x + RIDE.cx, ride.y + RIDE.cy];
  const frame = dir > 0 ? 'e' : 'w';
  /* The station's friend and gates, then the cars. */
  const FIRST_CAR = 1 + CARS;
  const list = partList(FIRST_CAR + CARS);
  for (let i = 0; i < CARS; i++) Object.assign(list[FIRST_CAR + i], { away: true });
  const car = [0, 0, 0, 0, 0, 0];
  const probe = [0, 0, 0, 0];
  const out = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const seated = [0, 0, 0, 0, 0, 0, 0];
  const ways = { in: [], out: [] };
  /** number of round and seat → the tick at which they get off, as the day says it */
  const left = new Map();

  /**
   * Which car seat `n` is in, and to which side of it: first the far side, seen from the front platform. The cars
   * at the end where the way in comes up fill first: who walks back over the stairs has the others still low below.
   */
  const carOf = (n) => (dir > 0 ? n >> 1 : CARS - 1 - (n >> 1));
  const sideOf = (n) => (n % 2 ? -1 : 1) * dir;

  /** Seat `n` when the train is at `k`: x, y, height, turn, pitch, roll. */
  function seatAt(n, k) {
    carAt(track, carOf(n), k, car);
    const [turn, pitch, roll] = [car[3] * TAU, car[4] * TAU, car[5] * TAU];
    const aside = SEAT.aside * sideOf(n);
    const x1 = aside * Math.cos(roll) - SEAT.up * Math.sin(roll);
    const y1 = aside * Math.sin(roll) + SEAT.up * Math.cos(roll);
    const y2 = y1 * Math.cos(pitch) - SEAT.ahead * Math.sin(pitch);
    const z2 = y1 * Math.sin(pitch) + SEAT.ahead * Math.cos(pitch);
    seated[0] = car[0] - mx + x1 * Math.cos(turn) + z2 * Math.sin(turn);
    seated[1] = car[1] - my - x1 * Math.sin(turn) + z2 * Math.cos(turn);
    seated[2] = car[2] + y2;
    seated[3] = car[3];
    seated[4] = car[4];
    seated[5] = car[5];
    return seated;
  }

  /* The ways go to the seats as the train stands. */
  const wayOf = (side, n) => (ways[side][n] ??= wayTo(side, seatAt(n, -1).slice(0, 4)));

  function carry(n, k, calm) {
    const at = seatAt(n, k);
    for (let i = 0; i < 4; i++) out[i] = at[i];
    out[4] = 0;
    out[5] = at[4];
    out[6] = at[5];
    // arms up over the top and down the drops
    out[7] = !calm && k > 0 && k < 1 && at[4] > DOWN ? 1 : 0;
    // wet through: eyes shut, and then a shake
    const wet = wetPose(drenched(track, k, carOf(n)), calm, n);
    out[3] += wet.turn;
    out[6] += wet.roll;
    out[8] = wet.shut ? 1 : 0;
    if (wet.shut) out[7] = 0;
    return out;
  }

  function walking(at, turned) {
    out[3] = turned;
    out[4] = 1;
    out[5] = out[6] = out[7] = out[8] = 0;
    return at;
  }

  const time = (round, t) => {
    const [start, end] = movingOf(round);
    return clamp01((t - start) / Math.max(1, end - start));
  };

  return {
    kind: 'coaster',
    still: frame,
    frame: () => frame,
    /** How loud: how fast the train is. */
    loud(k) {
      if (k <= 0 || k >= 1) return 0;
      const front = frontOf(track, k);
      return clamp01(track.speed[Math.floor(front / track.step) % track.n] / FAST);
    },
    time,
    parts(k, round, calm) {
      station(list, 0, k, calm, dir);
      const front = frontOf(track, k);
      splashing(track, k, front);
      for (let i = 0; i < CARS; i++) {
        carAt(track, i, k, car, front);
        livePart(list[FIRST_CAR + i], 'coaster-car', car[0] - mx, car[1] - my, car[2], car[3], car[4], car[5], CAR_SHAPES[i]);
      }
      return list;
    },
    /** The middle of the train, from the middle of the ride. */
    middle(k, into) {
      placeAt(track, frontOf(track, k) - 1.55, probe);
      into[0] = probe[0] - mx;
      into[1] = probe[1] - my;
      return into;
    },
    on: (n) => FIRST_CAR + carOf(n),
    /** A new coaster does a round at once, with nobody in it. */
    lap: track.seconds,
    carry: (n, k) => carry(n, k, false),
    /**
     * Where the rider of seat `n` is at tick `t`: x, y, height, turn, 1 while they walk, pitch, roll, 1 with
     * their arms up. They come to the door two ticks after each other. They step out of the exit when the day
     * lets them go (`leaves`): one behind the other, of each car the near one first.
     */
    rider(n, round, t, nth = 0, calm = false, leaves = undefined) {
      const [start, end] = movingOf(round);
      if (t < start) {
        const way = wayOf('in', n);
        const from = round.from + 2 * n + 1;
        const u = clamp01((t - from) / Math.max(1, Math.min(way.length / WALK, start - from)));
        if (u >= 1) return carry(n, -1, calm);
        way.at(u, out);
        return walking(out, out[3]);
      }
      if (t <= end) return carry(n, time(round, t), calm);
      const way = wayOf('out', n);
      const key = nth * 64 + n;
      if (leaves !== undefined) left.set(key, leaves);
      const there = left.get(key) ?? round.to + (n ^ 1);
      const from = Math.max(end, there - way.length / WALK);
      const u = clamp01((t - from) / Math.max(1, there - from));
      // back in the station, they sit until it is their turn
      if (u <= 0) return carry(n, -1, calm);
      way.at(1 - u, out);
      return walking(out, turn01(out[3] + 0.5));
    },
  };
}

/** track of a ride → its show */
const shows = new WeakMap();

export default Object.freeze({
  ...bare(),
  /** The show of this coaster, made once for its track. */
  of(ride) {
    if (!ride?.track) return this;
    let known = shows.get(ride.track);
    if (!known) shows.set(ride.track, (known = showOf(ride)));
    return known;
  },
});
