/**
 * @file The way over the giraffe slide, in tiles from the middle of the ride (docs/rides/giraffe-slide.md and its
 * drawing): the stairs behind the tail, the saddle on the back and the slide round the front legs. The model in
 * art/ is built on these numbers and the visitors move on them, so that nobody floats beside the slide. The giraffe
 * looks to +x; the yard is at +y. A turn of 0 looks to +y, a quarter to +x.
 */
import { angleOf } from './form.js';

/** x of the middle of the half turn: the front legs. */
export const MID = 0.29;

/** Where the neck of the giraffe starts and ends, x, height, y: the head turns round the top. */
export const NECK_FOOT = [MID + 0.07, 1.25, 0];
export const NECK_TOP = [MID + 0.37, 3.05, 0];

export const STAIRS = Object.freeze({
  /** The middle of the stairs, and how wide the treads are. */
  x: -1.22, width: 0.42,
  /** Where the first riser stands, and the twelve steps of 45 degrees up to the top at `high`. */
  foot: 1.3, steps: 12, high: 1.7,
  /** The landing at the top goes on to here. */
  landing: -0.86,
});
export const RISER = STAIRS.high / STAIRS.steps;

/** The saddle on the back: the platform. */
export const SADDLE = Object.freeze({ left: -1, right: 0.26, back: -1.18, front: 0.35, high: STAIRS.high });

export const SLIDE = Object.freeze({
  /** Half a turn of this radius, then the flat end. */
  radius: 0.95, flat: 0.45,
  top: STAIRS.high, end: 0.2,
  /** The floor and the walls of the trough, to each side of the way. */
  floor: 0.17, side: 0.235, wall: 0.14,
});

/** The length of the half turn. */
export const TURNING = Math.PI * SLIDE.radius;
/** Over this far, the slope comes and goes. */
const ROUND = 0.15;
const SLOPE = (SLIDE.top - SLIDE.end) / (TURNING - ROUND);

/** The height of the floor of the slide, `d` tiles along it from where the half turn begins. */
export function slideHeight(d) {
  if (d <= 0) return SLIDE.top;
  if (d < 2 * ROUND) return SLIDE.top - (SLOPE * d * d) / (4 * ROUND);
  if (d < TURNING - ROUND) return SLIDE.top - SLOPE * (d - ROUND);
  if (d >= TURNING + ROUND) return SLIDE.end;
  const e = d - (TURNING - ROUND);
  return SLIDE.top - SLOPE * (TURNING - 2 * ROUND) - SLOPE * e + (SLOPE * e * e) / (4 * ROUND);
}

/**
 * The way along the slide at `d`, into `out`: x, y, height of the floor, turn. Before 0 it lies straight on the
 * saddle, after the half turn straight along the flat end.
 */
export function slideAt(d, out) {
  if (d <= 0) {
    out[0] = MID + d;
    out[1] = -SLIDE.radius;
    out[3] = 0.25;
  } else if (d < TURNING) {
    const a = d / SLIDE.radius;
    out[0] = MID + SLIDE.radius * Math.sin(a);
    out[1] = -SLIDE.radius * Math.cos(a);
    out[3] = angleOf(Math.cos(a), Math.sin(a));
  } else {
    out[0] = MID - (d - TURNING);
    out[1] = SLIDE.radius;
    out[3] = 0.75;
  }
  out[2] = slideHeight(d);
  return out;
}

/**
 * How high the floor of somebody is on the stairs at `y`: on a tread, or on the way up to the next one. Each step
 * is a small hop: it stays low just past a riser and is up when the middle comes over the next one.
 */
export function stairHeight(y) {
  const run = STAIRS.foot - y;
  const q = run / RISER + 1;
  const i = Math.floor(q);
  if (i < 0) return 0;
  const s = Math.max(0, Math.min(1, (q - i - 0.25) / 0.75));
  return Math.min(STAIRS.high, RISER * (i + s * s * (3 - 2 * s)));
}
