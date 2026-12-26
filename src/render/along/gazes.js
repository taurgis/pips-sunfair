/**
 * @file Where a child looks from a seat, ride by ride (docs/rides/, "Riding along"): mostly where the seat looks, and
 * now and then at what there is to see. The turning is made soft afterwards (sampled.js). Pure.
 */
import { turnDir } from '../../shared/catalog/index.js';
import { flowerAt, EVENING, SHOW } from '../rides/moonflower-time.js';
import { swing } from '../rides/swing-boat.js';
import { OUT, outFrom, poseAt } from '../rides/sun-clock-hours.js';
import { BALCONY, HOUSE, fromHouse } from '../rides/sun-clock-shape.js';

/**
 * @typedef {{
 *   t: number, k: number, heading: number, x: number, h: number, y: number, calm: boolean,
 *   middle: [number, number], face: number, mate?: { x: number, h: number, y: number }|null
 * }} Seen a moment on a seat: the eyes at [x, h, y], the seat looking to `heading`, radians; `mate`: the seat of one
 * who sits beside
 * @typedef {(seen: Seen, look: { yaw: number, pitch: number }) => void} Gaze
 */

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const soft = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The value of a line of [second, value] points at `u`, soft between them. @param {number[][]} line */
const along = (line, u) => {
  let i = 0;
  while (i < line.length - 2 && u > line[i + 1][0]) i++;
  const [[a, from], [b, to]] = [line[i], line[i + 1]];
  return from + (to - from) * soft(a, b, u);
};

/**
 * Turns the look from where it is toward [x, height, y], as far as `share` says. The way round is counted from `mid`, so
 * that what is about behind it does not pull the eyes now this way round and now that.
 * @param {Seen} seen @param {{ yaw: number, pitch: number }} look
 * @param {{ x: number, h: number, y: number }} at @param {number} share @param {number} aside at most, from `mid`
 */
function toward(seen, look, at, share, aside, high = 0.62, mid = seen.heading) {
  const dx = at.x - seen.x;
  const dy = at.y - seen.y;
  const side = clamp(wrap(Math.atan2(dx, dy) - mid), -aside, aside);
  const now = wrap(look.yaw - mid);
  look.yaw = mid + now + (side - now) * share;
  look.pitch += (clamp(Math.atan2(at.h - seen.h, Math.hypot(dx, dy)), -0.5, high) - look.pitch) * share;
}

/** A place of the ride in the park. */
function inPark(seen, x, y, h) {
  const [dx, dy] = turnDir([x, y], seen.face);
  return { x: seen.middle[0] + dx, h, y: seen.middle[1] + dy };
}

/*
 * The Moonflower, by the seconds of her show: up with the petals as they close, up to the veins of light, the sky
 * through the first crack, out over the park as the benches turn, and to the moth when it comes.
 */
const PITCH = [[0, 0.02], [3, 0.08], [6, 0.4], [9, 0.47], [12, 0.44], [16, 0.24], [21, 0.18], [26, 0.04], [31, -0.04], [44, -0.08], [49, -0.02]];

/** So high above their seat is the face of one beside, in tiles. */
const MATE = 0.24;

/** @type {Gaze} */
function moonflower(seen, look) {
  const u = seen.k * SHOW;
  const eve = seen.t >= EVENING;
  look.yaw = seen.heading;
  look.pitch = eve ? along(PITCH, u) : -0.08;
  // Between the veins and the moth there are petals all round: a look at who sits beside, and at how they like it.
  if (seen.mate) {
    const share = soft(13, 16, u) * (1 - soft(21, 24.5, u));
    toward(seen, look, { x: seen.mate.x, h: seen.mate.h + MATE, y: seen.mate.y }, share, 0.95, 0.2);
  }
  const moth = eve ? flowerAt(u, seen.t, true, seen.calm).moth : null;
  if (!moth) return;
  // It drinks before the heart; while it comes and goes it is high, and the eyes follow only a part of the way.
  const share = soft(27, 30, u) * (1 - soft(41, 44, u)) * 0.85;
  // Never right up at it: it passes over the head, at the top of the picture.
  toward(seen, look, inPark(seen, moth.x, moth.y, moth.height), share, 1.1, 0.24);
}

/*
 * The Sun Clock: on the way up past whoever sits opposite, over the rim toward the front of the house. When the hour
 * strikes the eyes turn right round to the balcony, so far that the animal of the hour and the dial above it are what
 * one sees. The child sits in the left cabin if they can (places.js), where the door of the balcony on that side
 * stands in the way as long as it is open (art of the ride): so the eyes turn as it shuts, to the animal that shows
 * itself.
 */

/** When the eyes begin to turn to the balcony, are there, begin to turn back and are back: ticks since it came out. */
const WATCH = [2, 10, OUT - 4, OUT + 2];
/** So far in front of the middle of the house the eyes must be, in tiles. */
const CORNER = 0.55;

/** @type {Gaze} */
function sunClock(seen, look) {
  const front = (HOUSE - seen.face / 4) * Math.PI * 2;
  look.yaw = seen.heading + clamp(wrap(front - seen.heading), -0.75, 0.75);
  look.pitch = -0.14;
  const since = seen.t - outFrom(clamp(Math.round((seen.t + 17) / 100), 0, 12));
  const [from, on, off, gone] = WATCH;
  // Only from up there: from further down there is nothing of the balcony but the wall of the house.
  const share = soft(from, on, since) * (1 - soft(off, gone, since)) * soft(BALCONY - 1.1, BALCONY - 0.3, seen.h);
  if (share <= 0) return;
  const pose = poseAt(clamp(since, 0, OUT));
  // Only from a seat far enough to the front does one see round the corner of the house; further back it is its wall.
  const ahead = turnDir(/** @type {[number, number]} */ (fromHouse(0, 1)), seen.face);
  if ((seen.x - seen.middle[0]) * ahead[0] + (seen.y - seen.middle[1]) * ahead[1] < CORNER) return;
  const [x, y] = fromHouse(pose.across, pose.front);
  // above the animal, so that the dial is in the picture too
  toward(seen, look, inPark(seen, x, y, BALCONY + 0.85), share, Math.PI, 0.26, front);
}

/*
 * The swing boat: the eyes tip with the boat, so that the ground falls away and the sky comes, and then the other
 * way round. Who looks to the bow goes up as the keel goes to the bow.
 */
/** @type {Gaze} */
function swingBoat(seen, look) {
  const toBow = Math.cos(seen.heading - (0.25 + seen.face / 4) * Math.PI * 2);
  look.yaw = seen.heading;
  look.pitch = -0.1 + Math.sign(toBow) * swing(seen.k, seen.calm) * Math.PI * 2 * 0.7;
}

/*
 * The chair swing: ahead along the way of the chair, and while it flies high they turn their head outward, to see the
 * park go round under them.
 */
/** @type {Gaze} */
function chairSwing(seen, look) {
  const out = soft(0.22, 0.4, seen.k) * (1 - soft(0.62, 0.8, seen.k)) * (seen.calm ? 0.5 : 1);
  // Away from the middle of the ride is -x of the chair (art/models/rides/chair-swing-chair.js).
  look.yaw = seen.heading - 0.2 * out;
  look.pitch = -0.24 - 0.14 * out;
}

/** Any other ride that carries its riders: where its seat looks, a little down. @type {Gaze} */
function any(seen, look) {
  look.yaw = seen.heading;
  look.pitch = -0.1;
}

/** How one looks about on a seat, by the ride. */
/** A lily boat: ahead along the water, down far enough for the two in front. @type {Gaze} */
function lilyBoats(seen, look) {
  look.yaw = seen.heading;
  look.pitch = -0.3;
}

export const GAZES = Object.freeze({
  'chair-swing': chairSwing, 'lily-boats': lilyBoats, moonflower, 'sun-clock': sunClock, 'swing-boat': swingBoat, any,
});
