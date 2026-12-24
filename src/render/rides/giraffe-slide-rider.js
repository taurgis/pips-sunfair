/**
 * @file Where a visitor of the giraffe slide is at every moment, from the door to the exit: in the line at the foot
 * of the stairs, up the stairs, over the saddle, sitting down, down the slide, up again, onto the cushion, a
 * moment to watch the others, and out. One after the other. Times are ticks since the round began; the place
 * follows from the time alone and is never rounded to a tick.
 */
import { angleOf, lotOf } from './form.js';
import { MID, SLIDE, STAIRS, TURNING, slideAt, slideHeight, stairHeight } from './giraffe-slide-way.js';
import spec from '../../shared/catalog/rides/giraffe-slide.js';

/** Tiles a tick on foot, and on the stairs (measured along the ground). */
const WALK = 0.5;
const CLIMB = 0.35;
/** The first one starts to climb after this, and then one follows the other: 1.7 s apart. */
const FIRST_CLIMB = 7;
export const BETWEEN = 2.9;
const SITTING = 1.6;
const STANDING = 0.6;
const HOP = 0.6;
/** A sitting figure comes this far above the floor of the slide, so that its back stays out of the slope. */
export const LIFT = 0.015;

/**
 * Sliding: `long` ticks to the end of the turn, starting at `gently` of the even speed and faster below; then it
 * runs out. In the calm version it goes more evenly, so never as fast, and lasts just as long: who is down walks
 * the same way at the same moments in both. A child has to see what happens.
 */
const SLIDING = { long: 4.35, gently: { wild: 0.5, calm: 0.8 } };

/** The way in: from the door to the foot of the stairs. Those who wait stand this far apart. */
const FOOT = [STAIRS.x, 1.48];
const SLOT = 0.36;
/** Where the climbing ends, and the way over the saddle to the slide. */
const UP = -0.62;
const SEAT_AT = -0.08;
const OVER = [[STAIRS.x, UP], [-0.74, -0.63], [-0.3, -0.95], [MID + SEAT_AT, -SLIDE.radius]];
/** Where the slide lets go of somebody, and the cushion. */
const STOP = TURNING + 0.36;
const STOPPED = [MID - 0.36, SLIDE.radius];
const CUSHION = [-0.36, 0.95];
const CUSHION_HIGH = 0.1;
/** How far somebody leans into the bend at full speed, in turns: more in the wild version. */
const LEAN = { wild: 0.032, calm: 0.012 };
/**
 * Where those who are down wait, the first nearest to the exit, and by which way they come from the cushion. The
 * last stays on the cushion. Found by trying: nobody comes nearer to another one or to the ride than a body.
 */
const SPOTS = [[-0.86, 1.51], [-0.7, 1.16], [-0.79, 0.79], [-0.65, 0.43], [-0.23, 0.43], CUSHION];
const VIAS = [[-0.34, 1.02], [-0.46, 0.85], [-0.34, 0.26], [-0.47, 0.5], [-0.39, 0.77]];

const { door, exit } = lotOf(spec);

/** A way over the ground through these points. `at(far, out)` puts x, y and the turn there. */
function path(points) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const length = lengths.reduce((a, b) => a + b, 0);
  return {
    length,
    at(far, out) {
      let left = Math.max(0, Math.min(length, far));
      let i = 0;
      while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
      const [a, b] = [points[i], points[i + 1]];
      const s = lengths[i] ? left / lengths[i] : 1;
      out[0] = a[0] + (b[0] - a[0]) * s;
      out[1] = a[1] + (b[1] - a[1]) * s;
      out[3] = lengths[i] ? angleOf(b[0] - a[0], b[1] - a[1]) : 0.25;
      return out;
    },
  };
}

/** A gate is narrow: through it straight on. */
const INSIDE = 1.45;
const IN = path([door, [door[0], INSIDE], [0.95, FOOT[1]], FOOT]);
const TOP = path(OVER);
const DOWN_TO = VIAS.map((via, i) => path([CUSHION, via, SPOTS[i]]));
/** From a spot along those nearer to the exit, and out. */
const OUT = SPOTS.map((spot, i) => {
  const through = i === SPOTS.length - 1 ? [spot, [-0.55, 1.12], SPOTS[0]] : SPOTS.slice(0, i + 1).reverse();
  return path([...through, [exit[0], INSIDE], exit]);
});

const smooth = (s) => {
  const c = Math.max(0, Math.min(1, s));
  return c * c * (3 - 2 * c);
};

/** When the `n`th one starts to climb, sits down, and starts to slide. */
const climbsAt = (n) => FIRST_CLIMB + BETWEEN * n;
const CLIMBING = (FOOT[1] - UP) / CLIMB;
export const slidesAt = (n) => climbsAt(n) + CLIMBING + TOP.length / WALK + SITTING;

/** The end of the turn from where one sits, and how far the run out goes. */
const TO = TURNING - SEAT_AT;
const RUN = STOP - TURNING;
/** How long a slide lasts, run out included, in ticks. */
const WHOLE = SLIDING.long * (1 + (2 * RUN) / (TO * (2 - SLIDING.gently.wild)));

/** How long the slide and the run out take, and the speed between the two. */
function glide(calm) {
  const gently = calm ? SLIDING.gently.calm : SLIDING.gently.wild;
  const long = WHOLE / (1 + (2 * RUN) / (TO * (2 - gently)));
  const speed = (TO * (2 - gently)) / long;
  return { long, gently, to: TO, speed, out: WHOLE - long };
}
const GLIDES = [glide(false), glide(true)];

/** How long the slide lasts, run out included. */
export const slideTime = (calm) => GLIDES[calm ? 1 : 0].long + GLIDES[calm ? 1 : 0].out;

/** How far along the slide somebody is, `s` ticks after they let go. */
export function slid(s, calm) {
  const { long, gently, to, speed, out } = GLIDES[calm ? 1 : 0];
  if (s <= 0) return SEAT_AT;
  if (s < long) {
    const u = s / long;
    return SEAT_AT + to * (gently * u + (1 - gently) * u * u);
  }
  const v = Math.min(out, s - long);
  return TURNING + speed * (v - (v * v) / (2 * out));
}

/** How fast somebody goes `s` ticks after they let go, 1 at the bottom of the turn. */
export function slideSpeed(s, calm) {
  const { long, gently, out } = GLIDES[calm ? 1 : 0];
  if (s <= 0 || s >= long + out) return 0;
  return s < long ? (gently + 2 * (1 - gently) * (s / long)) / (2 - gently) : 1 - (s - long) / out;
}

/**
 * Somebody on the slide `s` ticks after they let go (before that: sitting at the top), into `out`: x, y, height,
 * turn, 0 for sitting, then the pitch of the slope under them and the roll with which they lean into the bend.
 */
export function onSlide(s, calm, out) {
  const d = slid(s, calm);
  slideAt(d, out);
  out[2] += LIFT;
  out[4] = 0;
  out[5] = Math.atan((slideHeight(d - 0.03) - slideHeight(d + 0.03)) / 0.06) / (2 * Math.PI);
  const inBend = smooth(d / 0.5) * smooth((TURNING - d) / 0.5);
  out[6] = (calm ? LEAN.calm : LEAN.wild) * inBend * slideSpeed(s, calm);
  return out;
}

/** How many ticks after the round began the `n`th one stands on the floor of their waiting place. */
const downAt = (n, calm) => slidesAt(n) + slideTime(calm) + STANDING + HOP;

/** How far along the line at the foot of the stairs the `n`th one is. */
function lined(n, s) {
  let ahead = 0;
  for (let m = 0; m < n; m++) ahead += 1 - smooth((s - climbsAt(m)) / 2.4);
  return Math.min(WALK * (s - (2 * n + 1)), IN.length - SLOT * ahead);
}

/** On the stairs, over the saddle and sitting down. */
function goingUp(n, s, out) {
  const climbed = s - climbsAt(n);
  if (climbed < CLIMBING) {
    out[0] = STAIRS.x;
    out[1] = FOOT[1] - CLIMB * climbed;
    out[2] = stairHeight(out[1]);
    out[3] = 0.5;
    return out;
  }
  TOP.at(WALK * (climbed - CLIMBING), out);
  out[2] = SLIDE.top;
  const sat = s - (slidesAt(n) - SITTING);
  if (sat > 0) {
    // They stand, turn to the way down, and sit.
    out[3] = 0.25;
    out[4] = sat < SITTING / 2 ? 1 : 0;
    out[2] += out[4] ? 0 : LIFT;
  }
  return out;
}

/** Off the slide, over the cushion and to the place where they watch. */
function gettingUp(n, s, calm, out) {
  const up = s - (slidesAt(n) + slideTime(calm));
  if (up < STANDING) {
    [out[0], out[1]] = STOPPED;
    out[2] = SLIDE.end + LIFT * (1 - smooth(up / STANDING));
    out[3] = 0.75;
    return out;
  }
  const u = Math.min(1, (up - STANDING) / HOP);
  if (u < 1) {
    // Not slowing down at the end: they walk on at once.
    out[0] = STOPPED[0] + (CUSHION[0] - STOPPED[0]) * u;
    out[1] = CUSHION[1];
    out[2] = SLIDE.end + (CUSHION_HIGH - SLIDE.end) * u + 0.1 * 4 * u * (1 - u);
    out[3] = 0.75;
    return out;
  }
  const way = DOWN_TO[n];
  const far = WALK * (up - STANDING - HOP);
  if (way && far < way.length) way.at(far, out);
  else {
    [out[0], out[1]] = SPOTS[n];
    out[3] = angleOf(MID - out[0], SLIDE.radius - out[1]);
  }
  // A step down from the cushion.
  out[2] = CUSHION_HIGH * (1 - smooth((Math.hypot(out[0] - CUSHION[0], out[1] - CUSHION[1]) - 0.1) / 0.16));
  return out;
}

/**
 * Where the `n`th rider of a round is `s` ticks after it began, into `out`: x, y, height, turn, and 1 on foot or 0
 * sitting, then pitch and roll, which only somebody on the slide has. `end`: how many ticks the round lasts; at `end + n` they are at the exit.
 */
export function riderAt(n, s, end, calm, out) {
  const leaves = end + n - OUT[n].length / WALK;
  out[4] = 1;
  out[5] = out[6] = 0;
  if (s >= leaves && s >= downAt(n, calm)) {
    OUT[n].at(WALK * (s - leaves), out);
    out[2] = n === SPOTS.length - 1 ? CUSHION_HIGH * (1 - smooth((WALK * (s - leaves) - 0.1) / 0.16)) : 0;
    return out;
  }
  if (s < climbsAt(n)) {
    const far = Math.max(0, lined(n, s));
    IN.at(far, out);
    out[2] = 0;
    // In the line they look to the stairs.
    if (far >= IN.length - 1e-6) out[3] = 0.5;
    return out;
  }
  if (s < slidesAt(n)) return goingUp(n, s, out);
  const gone = s - slidesAt(n);
  if (gone < slideTime(calm)) return onSlide(gone, calm, out);
  return gettingUp(n, s, calm, out);
}
