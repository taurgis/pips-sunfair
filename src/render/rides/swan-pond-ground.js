/**
 * @file The ground of the swan pond (docs/rides/swan-pond.md), as numbers that the movement and the model both
 * read: the water, the boats' way round it, the landing stage, the walk along the bank and a boat's two seats.
 * Places are in tiles from the middle of the ride, as in form.js.
 */
import { turn01 } from './form.js';
import { BESIDE } from '../../shared/seats.js';

const TAU = Math.PI * 2;
const signed = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

/** A boat: from the tail to the breast, its widest, and the height of the wings at the seats. */
export const BOAT = Object.freeze({ back: -0.545, front: 0.555, half: 0.38, rim: 0.24 });
/** The two seats of a boat, from its middle: this far to each side and this far back. */
export const SEAT = Object.freeze({ aside: BESIDE / 2, back: -0.07, height: 0.06 });

/** The water, uneven at the edge. */
const WATER = Object.freeze({ x: 0, y: -0.03, a: 2.11, b: 1.09 });

/** How far the water goes at angle `a` (0 to 1 round, 0 to +y) as [x, y]. */
export function shore(a, grow = 0) {
  const wave = 1 + 0.012 * Math.sin(a * TAU * 5) + 0.008 * Math.sin(a * TAU * 11 + 1);
  return [
    WATER.x + signed(Math.sin(a * TAU), 2.7) * (WATER.a + grow) * wave,
    WATER.y + signed(Math.cos(a * TAU), 2.7) * (WATER.b + grow) * wave,
  ];
}

/* ------------------------------------------------------------------ the boats' way: a bean, clockwise */

const WAY = Object.freeze({ y: -0.06, a: 1.56, b: 0.6, dip: 0.09 });
const STEPS = 480;

function bean(phi) {
  const x = -signed(Math.sin(phi * TAU), 2.6) * WAY.a;
  const c = signed(Math.cos(phi * TAU), 2.6);
  /* The back side is pushed in: a bean, so that it looks steered. */
  const dip = c < 0 ? WAY.dip * Math.exp(-((x / 0.75) ** 2)) : 0;
  return [x, WAY.y + c * WAY.b + dip];
}

const points = Array.from({ length: STEPS + 1 }, (_, i) => bean(i / STEPS));
const along = [0];
for (let i = 1; i <= STEPS; i++) along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
/** The length of a lap in tiles. */
export const LAP = along[STEPS];

/** Where the way is at the share `u` of a lap, into `out`. */
export function wayAt(u, out = [0, 0]) {
  const far = turn01(u) * LAP;
  let low = 0;
  let high = STEPS;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (along[mid] <= far) low = mid;
    else high = mid;
  }
  const s = (far - along[low]) / (along[high] - along[low] || 1);
  out[0] = points[low][0] + (points[high][0] - points[low][0]) * s;
  out[1] = points[low][1] + (points[high][1] - points[low][1]) * s;
  return out;
}

const bow = [0, 0];
const stern = [0, 0];
/** The way a boat looks at `u`: from a point behind it to one in front, so that the bow turns first. */
export function headingAt(u) {
  wayAt(u + 0.42 / LAP, bow);
  wayAt(u - 0.42 / LAP, stern);
  return turn01(Math.atan2(bow[0] - stern[0], bow[1] - stern[1]) / TAU);
}

/** The share of a lap that lies in front, `x` from the middle: where the boat at the stage rests. */
function frontAt(x) {
  let best = 0;
  for (let i = 0; i <= STEPS; i++) {
    if (points[i][1] > WAY.y && Math.abs(points[i][0] - x) < Math.abs(points[best][0] - x)) best = i;
  }
  return along[best] / LAP;
}

const STAGE_X = 0.2;
const START = frontAt(STAGE_X);
/** Where the four boats rest, a quarter of a lap apart: 0 at the stage, then left, back and right. */
export const RESTS = Object.freeze([0, 1, 2, 3].map((i) => turn01(START + i / 4)));

/** The landing stage: 1.4 long, just above the water, between the boat and the fence. */
export const STAGE = Object.freeze({ left: STAGE_X - 0.7, right: STAGE_X + 0.7, back: 0.95, front: 1.4, height: 0.2 });

/* ------------------------------------------------------------------ the walk along the bank */

/**
 * The middle of the path round the water, and how round its corners are. The booth stands in the back right one. The
 * path keeps the reach of the widest visitor (0.24) from the fence, so that nobody brushes through it.
 */
const BANK = Object.freeze({ left: -2.21, right: 2.21, front: 1.14, back: -1.21, round: 0.45, booth: 1 });

function arc(cx, cy, r, from, to, out) {
  for (let i = 1; i <= 12; i++) {
    const a = (from + ((to - from) * i) / 12) * TAU;
    out.push([cx + Math.sin(a) * r, cy + Math.cos(a) * r]);
  }
}

/** Round the pond from in front of the door: west along the front, up the left, east along the back, down the right. */
function bankLine() {
  const { left, right, front, back, round: r, booth: big } = BANK;
  const line = [[right, front], [left + r, front]];
  arc(left + r, front - r, r, 0, -0.25, line);
  line.push([left, back + r]);
  arc(left + r, back + r, r, 0.75, 0.5, line);
  line.push([right - big, back]);
  arc(right - big, back + big, big, 0.5, 0.25, line);
  /* The front right corner is square: the door is there. */
  line.push([right, front]);
  return line;
}

/**
 * The corner by the door, rounded off for who walks out: a tick apart, two would come too near each other in a square one.
 * Who walks in keeps it square and so keeps clear of the gate's post.
 */
export function roundedByDoor([x, y], round = 0.3) {
  const [cx, cy] = [BANK.right - round, BANK.front - round];
  const far = x > cx && y > cy ? Math.hypot(x - cx, y - cy) : 0;
  return far > round ? [cx + ((x - cx) * round) / far, cy + ((y - cy) * round) / far] : [x, y];
}

const bank = bankLine();
const gone = [0];
for (let i = 1; i < bank.length; i++) gone.push(gone[i - 1] + Math.hypot(bank[i][0] - bank[i - 1][0], bank[i][1] - bank[i - 1][1]));
export const BANK_LENGTH = gone.at(-1);

/** Where the path round the water is after `s` tiles, into `out`. */
export function bankAt(s, out = [0, 0]) {
  const far = ((s % BANK_LENGTH) + BANK_LENGTH) % BANK_LENGTH;
  let i = 1;
  while (i < bank.length - 1 && gone[i] < far) i++;
  const k = (far - gone[i - 1]) / (gone[i] - gone[i - 1] || 1);
  out[0] = bank[i - 1][0] + (bank[i][0] - bank[i - 1][0]) * k;
  out[1] = bank[i - 1][1] + (bank[i][1] - bank[i - 1][1]) * k;
  return out;
}

/** The place on the path nearest to [x, y], as tiles from its start. */
export function bankNear(x, y) {
  let best = 0;
  let found = Infinity;
  const p = [0, 0];
  for (let s = 0; s < BANK_LENGTH; s += 0.02) {
    bankAt(s, p);
    const d = Math.hypot(p[0] - x, p[1] - y);
    if (d < found) [best, found] = [s, d];
  }
  return best;
}

/** How high somebody stands at [x, y] on the path: up onto the stage and down again. */
export function heightAt(x, y) {
  if (y < STAGE.back) return 0;
  const off = Math.max(STAGE.left - x, x - STAGE.right, 0);
  return STAGE.height * Math.max(0, 1 - off / 0.2);
}
