/**
 * @file The animal of the hour (docs/rides/sun-clock.md): on every hour from 8 to 20 one of thirteen comes out of the
 * left door, goes along the balcony, shows itself in the middle and goes in at the right. It follows the tick alone, so
 * the sun can go back through it. How each one moves is in sun-clock-walkers.js and sun-clock-flyers.js.
 */
import { soft, turn01 } from './form.js';
import { BALCONY, HOUSE, fromHouse } from './sun-clock-shape.js';
import { FLYERS } from './sun-clock-flyers.js';
import { WALKERS } from './sun-clock-walkers.js';

const TAU = Math.PI * 2;
const SECONDS_A_TICK = 0.6;

/** Who comes at 8, 9 and so on until 20 o'clock: each is awake at that hour. */
export const HOURS = Object.freeze(['rooster', 'bee', 'butterfly', 'squirrel', 'lizard', 'tortoise', 'dragonfly', 'duck',
  'swallow', 'rabbit', 'hedgehog', 'bat', 'owl']);
const HOW = { ...WALKERS, ...FLYERS };

/** So many ticks the animal is out. It goes in six ticks before its hour, the first after the gate opened. */
export const OUT = 22;
/** Of its time out: this share to the middle, and as much from the middle; between them it shows itself. */
const GO = 0.36;

/** The smooth step from `a` to `b`. */
export function soft01(a, b, x) {
  const s = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return s * s * (3 - 2 * s);
}

/** The first tick on which the animal of hour `h` (0 is 8 o'clock) is out. */
export const outFrom = (h) => (h === 0 ? 1 : 100 * h - 28);

/** Who is near at tick `t`, and the ticks since it started to come out (negative before). Null when nobody is. */
export function hourAt(t) {
  const h = Math.max(0, Math.min(12, Math.round((t + 17) / 100)));
  const since = t - outFrom(h);
  return since >= -3 && since <= OUT + 3 ? { hour: h, since } : null;
}

/**
 * How far each turns from the child while it shows itself, in turns: from the side where its shape is in its side (a
 * comb and a tail, a great curl, a dome, a bill), not at all where the face or the open wings say who it is.
 */
const SIDE = { rooster: 0.19, bee: 0.19, squirrel: 0.21, lizard: 0.23, tortoise: 0.2, dragonfly: 0.2, duck: 0.19, swallow: 0.04,
  rabbit: 0.17, hedgehog: 0.2, butterfly: 0, bat: 0, owl: 0 };

/* The way along the balcony, [across, front] of the house: out of the left door, round to the front, in at the right. */
const CORNERS = [[-0.93, 0.2], [-0.93, 0.6], [-0.64, 0.88], [0, 1.02], [0.64, 0.88], [0.93, 0.6], [0.93, 0.2]];
/** Points along it (Catmull-Rom through the corners), with the way gone to each. */
const PATH = (() => {
  const at = [];
  for (let i = 0; i + 1 < CORNERS.length; i++) {
    const [a, b, c, d] = [CORNERS[Math.max(0, i - 1)], CORNERS[i], CORNERS[i + 1], CORNERS[Math.min(CORNERS.length - 1, i + 2)]];
    for (let j = 0; j < 8; j++) {
      const u = j / 8;
      const point = [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u
        + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u));
      at.push(point);
    }
  }
  at.push(CORNERS[CORNERS.length - 1]);
  let gone = 0;
  return at.map((p, i) => {
    if (i) gone += Math.hypot(p[0] - at[i - 1][0], p[1] - at[i - 1][1]);
    return [p[0], p[1], gone];
  });
})();
export const WAY = PATH[PATH.length - 1][2];

/** The heading at each point of the way, in turns, without a jump from one point to the next. */
const HEADINGS = PATH.reduce((list, _, i) => {
  const [a, b] = [PATH[Math.max(0, i - 1)], PATH[Math.min(PATH.length - 1, i + 1)]];
  const turns = Math.atan2(b[0] - a[0], b[1] - a[1]) / TAU;
  list.push(i ? turns + Math.round(list[i - 1] - turns) : turns);
  return list;
}, /** @type {number[]} */ ([]));

/** The point of the way `gone` tiles along it: [across, front, heading in turns from the house's front]. */
function onWay(gone) {
  let i = 1;
  while (i < PATH.length - 1 && PATH[i][2] < gone) i++;
  const [a, b] = [PATH[i - 1], PATH[i]];
  const u = b[2] > a[2] ? Math.max(0, Math.min(1, (gone - a[2]) / (b[2] - a[2]))) : 0;
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, turn01(HEADINGS[i - 1] + (HEADINGS[i] - HEADINGS[i - 1]) * u)];
}

/**
 * Where the animal of the hour is, `since` ticks after it started to come out: along the way, its heading (to the front
 * while it shows itself), how much it shows itself (0 to 1) and how fast it goes (0 to 1).
 */
export function poseAt(since) {
  const f = Math.max(0, Math.min(1, since / OUT));
  const share = f < 0.5 ? soft(f / GO, 0.2, 0.2) / 2 : 0.5 + soft((f - 1 + GO) / GO, 0.2, 0.2) / 2;
  const gone = share * WAY;
  const [across, front, heading] = onWay(gone);
  const show = soft01(GO - 0.04, GO + 0.08, f) * (1 - soft01(1 - GO - 0.08, 1 - GO + 0.04, f));
  const turned = (((heading + 0.5) % 1) - 0.5) * (1 - show);
  const moving = f < 0.5 ? soft01(0, 0.04, f) * (1 - soft01(GO - 0.05, GO, f)) : soft01(1 - GO, 1 - GO + 0.05, f) * (1 - soft01(0.96, 1, f));
  return { f, gone, across, front, heading: turn01(turned), show, moving };
}

/* The body that the parts of an animal hang on: where its origin is and how it stands. */
const body = { model: '', x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, add: null };

/** How far a part's `soles` ([side, up, forward] of its joint) would go under the floor of the balcony from `height`. */
function under(soles, height, pitch, roll) {
  const [p, r] = [pitch * TAU, roll * TAU];
  const [cp, sp, cr, sr] = [Math.cos(p), Math.sin(p), Math.cos(r), Math.sin(r)];
  let deep = 0;
  for (const [x, y, z] of soles) deep = Math.max(deep, BALCONY - (height + cp * sr * x + cp * cr * y - sp * z));
  return deep;
}

/**
 * A part of the animal at [side, up, forward] of the origin of its body, turned `yaw`, `pitch` and `roll` from it.
 * Sides: + is the animal's left. A part with `soles` is lifted as far as they would go into the floor.
 */
function bone(shape, side, up, forward, pitch = 0, roll = 0, yaw = 0, soles = null) {
  const t = body.turn * TAU;
  const p = body.pitch * TAU;
  const r = body.roll * TAU;
  const [ct, st, cp, sp, cr, sr] = [Math.cos(t), Math.sin(t), Math.cos(p), Math.sin(p), Math.cos(r), Math.sin(r)];
  // the same turns as the painter makes (render/gl/live-poses.js): first the roll, then the pitch, then the turn
  const x = (ct * cr + st * sp * sr) * side + (-ct * sr + st * sp * cr) * up + st * cp * forward;
  const height = cp * sr * side + cp * cr * up - sp * forward;
  const y = (-st * cr + ct * sp * sr) * side + (st * sr + ct * sp * cr) * up + ct * cp * forward;
  const at = body.height + height;
  const lift = soles ? under(soles, at, body.pitch + pitch, body.roll + roll) : 0;
  body.add(body.model, shape, body.x + x, body.y + y, at + lift, body.turn + yaw, body.pitch + pitch, body.roll + roll);
}

/** What a mover gets: the moment and `bone`. */
const me = {
  seconds: 0, since: 0, pose: null, calm: false, side: 0, bone,
  /** Puts the body: `up` above the balcony, turned as the way goes and `yaw`, tipped `pitch`, leaning `roll`. */
  stand(up, pitch = 0, roll = 0, yaw = 0, aside = 0) {
    const { across, front, heading } = me.pose;
    const a = heading * TAU;
    [body.x, body.y] = fromHouse(across + Math.cos(a) * aside, front - Math.sin(a) * aside);
    body.height = BALCONY + up;
    body.turn = HOUSE + heading + yaw + me.side * me.pose.show;
    body.pitch = pitch;
    body.roll = roll;
    return me;
  },
};

/**
 * Puts the animal of the hour, if one is out, and says how far the left and the right door are open (0 to 1).
 * @param {number} t @param {boolean} calm @param {Function} add as `add` of sun-clock.js
 */
export function hourParts(t, calm, add) {
  const now = hourAt(t);
  if (!now) return [0, 0];
  const { since } = now;
  const left = soft01(-3, 0, since) * (1 - soft01(8, 11, since));
  const right = soft01(11, 14, since) * (1 - soft01(OUT, OUT + 3, since));
  if (since < 0 || since > OUT) return [left, right];
  const name = HOURS[now.hour];
  me.pose = poseAt(since);
  me.calm = calm;
  me.since = since;
  me.seconds = since * SECONDS_A_TICK;
  me.side = SIDE[name];
  body.model = `hour-${name}`;
  body.add = add;
  HOW[name](me);
  return [left, right];
}
