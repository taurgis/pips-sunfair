/**
 * @file The form of a ride (docs/how-to.md, "How to make a ride"): when in a round it moves, how it starts and
 * stops, where its parts are and where somebody is from the door to the seat and back. Pure numbers, so that the
 * park, the ride along and the models in art/ all read the same. Places are in tiles from the middle of the ride:
 * x to the right and down on the screen, y to the left and down. A turn of 0 looks to +y, a quarter to +x.
 */

/** @typedef {import('../../contracts.js').RideShow} RideShow */
/** @typedef {import('../../contracts.js').RideSpec} RideSpec */
/** @typedef {import('../../contracts/picture.js').RidePart} RidePart */

const TAU = Math.PI * 2;

/**
 * Ticks that a ride stands still after the last of its riders came to the door, so that everybody can sit down, and
 * after it stopped, so that everybody can get off. `spec.round` is `GET_ON` + the time it moves + `GET_OFF`.
 */
export const GET_ON = 10;
export const GET_OFF = 10;
/** Walks of one seat that are kept. */
const KEPT = 6;
/** Tiles a tick that somebody walks on a ride. */
export const WALK = 0.5;

export const turn01 = (a) => ((a % 1) + 1) % 1;
/** How far round [x, y] lies from the middle. */
export const angleOf = (x, y) => turn01(Math.atan2(x, y) / TAU);
/** The place on a circle round the middle. */
export const onRing = (a, r) => [Math.sin(a * TAU) * r, Math.cos(a * TAU) * r];
/** The same into `out`: for what is asked in every frame, which makes no new list. */
export function onRingInto(out, a, r) {
  out[0] = Math.sin(a * TAU) * r;
  out[1] = Math.cos(a * TAU) * r;
  return out;
}

/* Pictures of a turning part, from before moving parts were drawn from their shapes (`livePart`). To go when no
   ride uses them. */
const DIRECTIONS = Array.from({ length: 16 }, (_, i) => `d${i}`);
/** The picture of a part that is turned `turn` round, out of the 16 of `directions()` in art/kit. */
export const directionFrame = (turn) => DIRECTIONS[Math.round(turn01(turn) * 16) % 16];

/**
 * The picture of a part that looks the same again after `repeat` of a turn, baked in `names.length` pictures of
 * that piece.
 */
export const spinFrame = (turn, repeat, names) => names[Math.round((turn01(turn) / repeat) * names.length) % names.length];

/* ------------------------------------------------------------------ starting and stopping */

/** The way gone by a speed that rises softly from 0 to 1, after the share `s` of the rise. */
const rise = (s) => s * s * s - (s * s * s * s) / 2;

/**
 * How much of the whole way is done at `k`: from still to full speed in the first `up` of the time, and to a stop
 * in the last `down`. Both are soft, without a jolt.
 */
export function soft(k, up, down) {
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const whole = 1 - (up + down) / 2;
  if (k < up) return (up * rise(k / up)) / whole;
  if (k <= 1 - down) return (k - up / 2) / whole;
  return (whole - down * rise((1 - k) / down)) / whole;
}

/** How fast it goes at `k`, 0 still to 1 full speed. */
export function speedOf(k, up, down) {
  const s = Math.max(0, Math.min(1, k / up, (1 - k) / down));
  return s * s * (3 - 2 * s);
}

/* ------------------------------------------------------------------ a round */

/** The ticks between which a ride moves, in one round of the day plan. */
export function movingOf(round) {
  return [startOf(round), endOf(round)];
}

/** The first of the two: when everybody who came is in their seat. */
export function startOf(round) {
  let riders = 0;
  for (let i = 0; i < round.seats.length; i++) riders += round.seats[i] >= 0 ? 1 : 0;
  return round.from + 2 * riders + GET_ON;
}

/** The second: when it stands still again. */
export const endOf = (round) => round.to - GET_OFF;

/* ------------------------------------------------------------------ getting on and off */

/** Would a walk of `d` turns from `a` go past `avoid`? Ending there is not going past. */
function passes(a, d, avoid) {
  const to = d > 0 ? turn01(avoid - a) : turn01(a - avoid);
  return to > 1e-6 && to < Math.abs(d) - 1e-6;
}

/**
 * The walk from a gate to a seat: onto the step, round the ride on a ring, the shorter way that does not go past
 * `avoid`, and from there onto the seat with a little hop.
 * @param {{ gate: number[], ring: number, floor: number, avoid?: number }} way
 * @param {number[]} seat x, y, height, turn
 */
export function walk({ gate, ring, floor, avoid }, seat) {
  const a = angleOf(gate[0], gate[1]);
  const b = angleOf(seat[0], seat[1]);
  let d = turn01(b - a + 0.5) - 0.5;
  if (avoid !== undefined && passes(a, d, avoid)) d += d > 0 ? -1 : 1;
  const on = onRing(a, ring);
  const off = onRing(b, ring);
  const first = Math.hypot(on[0] - gate[0], on[1] - gate[1]);
  const round = Math.abs(d) * TAU * ring;
  const last = Math.hypot(seat[0] - off[0], seat[1] - off[1]) + Math.max(0, seat[2] - floor);
  const length = first + round + last;
  return {
    length,
    /** Where somebody is at the share `u` of the walk, into `out`: x, y, height, turn. */
    at(u, out) {
      let far = Math.max(0, Math.min(1, u)) * length;
      if (far < first) {
        const s = far / first;
        out[0] = gate[0] + (on[0] - gate[0]) * s;
        out[1] = gate[1] + (on[1] - gate[1]) * s;
        out[2] = floor * Math.min(1, s * 2);
        out[3] = angleOf(on[0] - gate[0], on[1] - gate[1]);
        return out;
      }
      far -= first;
      if (far < round) {
        const at = a + d * (far / round);
        out[0] = Math.sin(at * TAU) * ring;
        out[1] = Math.cos(at * TAU) * ring;
        out[2] = floor;
        out[3] = turn01(at + (d > 0 ? 0.25 : -0.25));
        return out;
      }
      const s = last ? (far - round) / last : 1;
      out[0] = off[0] + (seat[0] - off[0]) * s;
      out[1] = off[1] + (seat[1] - off[1]) * s;
      out[2] = floor + (seat[2] - floor) * s + Math.sin(s * Math.PI) * 0.08;
      out[3] = s > 0.6 ? seat[3] : angleOf(seat[0] - off[0], seat[1] - off[1]);
      return out;
    },
  };
}

/* ------------------------------------------------------------------ the lot */

/** The gates of a ride, the fence at its front and the place of the booth, from its facts. */
export function lotOf(spec) {
  const from = ([x, y]) => [x - spec.cx, y - spec.cy];
  return {
    door: from(spec.door),
    exit: from(spec.exit),
    left: -spec.cx + 0.03,
    right: spec.w - spec.cx - 0.03,
    back: -spec.cy + 0.03,
    front: spec.front - spec.cy + 0.04,
    /** At the back on the right: seen, and hiding nothing. It looks to the middle. */
    booth: /** @type {[number, number]} */ ([spec.w - spec.cx - 0.22, -spec.cy + 0.22]),
    boothTurn: 0.875,
  };
}

/** A list of `n` parts that is filled again at every moment. */
export const partList = (n) =>
  Array.from({ length: n }, () => ({ model: '', frame: '', x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, live: false }));

/**
 * A part that is a picture: it keeps one look at one place, such as the friend in the booth.
 * @param {RidePart} part
 */
export function place(part, model, frame, x, y, height, turn) {
  part.model = model;
  part.frame = frame;
  part.x = x;
  part.y = y;
  part.height = height;
  part.turn = turn;
  part.pitch = 0;
  part.roll = 0;
  part.live = false;
  return part;
}

/**
 * A part that moves, drawn from its shape at exactly this place and turn (`Painter.live` and the ride along).
 * `roll` and `pitch` are 0 to 1 round, as in `RidePart`; `shape`: the name of the shape in the model.
 * @param {RidePart} part
 */
export function livePart(part, model, x, y, height, turn, pitch = 0, roll = 0, shape = 'e') {
  place(part, model, shape, x, y, height, turn);
  part.pitch = pitch;
  part.roll = roll;
  part.live = true;
  return part;
}

/** The friend in the booth, who waves as the ride sets off. Every ride has this part. */
export function friendPart(part, lot, k, calm) {
  const n = Math.round(lot.boothTurn * 8) % 8;
  const waving = k > 0 && k < 0.2;
  const pose = waving ? (!calm && Math.floor(k * 60) % 2 ? 'v' : 'w') : 'd';
  return place(part, 'booth-friend', `${pose}${n}`, lot.booth[0], lot.booth[1], 0.04, lot.boothTurn);
}

/**
 * Another way to a seat than round a ring, such as along the bank of a pond. It goes from the gate to the seat
 * for both sides: the way out is walked from its end to its start.
 * @callback WayTo
 * @param {'in'|'out'} side from the entrance, or to the exit (`lotOf` says where both are)
 * @param {number[]} seat x, y, height, turn
 * @param {number} n which seat
 * @returns {{ length: number, at(u: number, out: number[]): number[] }} as `walk`
 */

/**
 * A `RideShow` (src/contracts/picture.js) out of what is the ride's own.
 * @param {{
 *   kind: string, still?: string, speed(k: number): number,
 *   parts(k: number, round: number, calm: boolean, t: number): RidePart[],
 *   seat(seat: number, k: number, round: number, calm: boolean, t: number): number[],
 *   on?(seat: number): number,
 *   way: { spec: RideSpec, ring?: number, floor?: number, avoid?: number, path?: WayTo },
 * }} own `seat`: where its seat is, x, y, height, turn, and for a seat that leans its pitch and roll; a new list or one that it uses again.
 * `on`: which of `parts` carries the seat, by its place in the list. `way`: `walk` with
 * `ring`, `floor` and `avoid`, or `path` instead
 * @returns {RideShow}
 */
export function rideShow({ kind, still = 'e', speed, parts, seat, on, way }) {
  const lot = lotOf(way.spec);
  const ways = { in: { ...way, gate: lot.door }, out: { ...way, gate: lot.exit } };
  const out = [0, 0, 0, 0, 0, 0, 0];
  const made = { in: [], out: [] };
  /**
   * The walk of a seat, made only for a place that is new: the last few places are kept, because two rides of one kind
   * are often at two places of their round.
   */
  function walkOf(side, n, at) {
    const kept = (made[side][n] ??= []);
    for (let i = 0; i < kept.length; i++) if (kept[i].x === at[0] && kept[i].y === at[1]) return kept[i].path;
    const to = at.slice(0, 4);
    const path = way.path ? way.path(side, to, n) : walk(/** @type {Parameters<typeof walk>[0]} */ (ways[side]), to);
    if (kept.length >= KEPT) kept.pop();
    kept.unshift({ x: at[0], y: at[1], path });
    return path;
  }
  function carry(n, k, t, round = 0, calm = false) {
    const at = seat(n, k, round, calm, t);
    for (let i = 0; i < 4; i++) out[i] = at[i];
    out[4] = 0;
    out[5] = at[4] ?? 0;
    out[6] = at[5] ?? 0;
    return out;
  }
  function time(round, t) {
    const start = startOf(round), end = endOf(round);
    return Math.max(0, Math.min(1, (t - start) / (end - start)));
  }
  return {
    kind,
    still,
    frame: () => still,
    loud: (k) => (k < 0 ? 0 : speed(k)),
    time,
    parts,
    ...(on && { on }),
    extras(k, put, ride, t) {
      for (const part of parts(k, ride.round, ride.calm, t)) {
        if (part.live) continue; // drawn from its shape, by `Painter.live`
        put(ride.id(part.model, part.frame), ride.x + part.x, part.height, ride.y + part.y, 0, ride.how, ride.paint);
      }
    },
    carry,
    /**
     * Where the rider of seat `n` is at tick `t` of a round that is theirs, and whether they walk (1) or sit (0).
     * They come to the door two ticks after each other (core/day), and leave the exit one tick after each other.
     */
    rider(n, round, t, nth = 0, calm = false) {
      const start = startOf(round), end = endOf(round);
      if (t < start) {
        const at = seat(n, 0, nth, calm, t);
        const path = walkOf('in', n, at);
        const u = Math.max(0, Math.min(1, ((t - (round.from + 2 * n + 1)) * WALK) / path.length));
        if (u >= 1) return carry(n, 0, t, nth, calm);
        path.at(u, out);
        out[4] = 1;
        out[5] = out[6] = 0;
        return out;
      }
      if (t <= end) return carry(n, time(round, t), t, nth, calm);
      const at = seat(n, 1, nth, calm, t);
      const path = walkOf('out', n, at);
      const u = Math.max(0, Math.min(1, ((t - (round.to + n)) * WALK) / path.length + 1));
      if (u <= 0) return carry(n, 1, t, nth, calm);
      path.at(1 - u, out);
      out[3] = turn01(out[3] + 0.5);
      out[4] = 1;
      out[5] = out[6] = 0;
      return out;
    },
  };
}
