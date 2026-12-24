/**
 * @file A small fireworks at the end of the day (docs/reference/themes/, `fireworks`). Each rocket follows from
 * the tick alone: turn the sun back and it goes back into the dark. Sparks fly out, stand still for a moment,
 * fall and fade, in four shapes one after the other: a double ball, a willow, a heart and a star, and all four
 * at the end. They burst above the middle of what is on the screen, clear of the arc and the buttons, so that
 * a child sees them wherever it looks. No flash: small squares that light nothing. Calm: the shapes fade in
 * and out where they are, and nothing flies.
 */
import { rnd } from '../../core/world/noise.js';
import { HEIGHT_PX, TILE_W } from '../../shared/iso.js';

/** @typedef {import('./specks.js').Specks} Specks */
/** @typedef {{ x: number, y: number, zoom: number, width: number, height: number }} Seen  the camera and the screen */

export const ROCKETS = 22;
/** The first rocket leaves at this tick, and so many ticks later the next. All are gone before the day ends. */
export const FIRST = 1100;
const APART = 4.2;
/** The last four leave nearly together. */
const FINALE = ROCKETS - 4;
/** Ticks in one second of a rocket's life, at the speed at which the sun runs by itself. */
const PACE = 1.8;
/** Seconds up, and seconds open. */
const RISE = 1.2;
const OPEN = 4.2;
export const LAST_TICK = FIRST + FINALE * APART + 3 * 1.5 + 2 + (RISE + OPEN) * PACE;
/** What the arc takes at the top of the screen and the buttons at its right, in pixels. */
const UNDER = 108;
const BUTTONS = 96;

const COLOURS = [[1, 0.82, 0.3], [1, 0.45, 0.5], [0.5, 0.85, 1], [0.8, 0.62, 1], [0.6, 1, 0.65]];
const GOLD = [1, 0.84, 0.42];
const TAU = Math.PI * 2;

/** `n` points round a shape, as [across, up, which colour] with a reach of about 1. */
const around = (n, at, colour = 0) => Array.from({ length: n }, (_, i) => [...at((i + (colour ? 0.5 : 0)) / n), colour]);
const circle = (far) => (f) => [Math.cos(f * TAU) * far, Math.sin(f * TAU) * far];
const heart = (f) => {
  const a = f * TAU;
  return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
};
/** A star of five points: along its ten sides. */
const star = (f) => {
  const side = Math.floor(f * 10);
  const corner = (k) => [Math.sin((k / 10) * TAU) * (k % 2 ? 0.46 : 1.1), Math.cos((k / 10) * TAU) * (k % 2 ? 0.46 : 1.1)];
  const [a, b] = [corner(side), corner(side + 1)];
  return [a[0] + (b[0] - a[0]) * (f * 10 - side), a[1] + (b[1] - a[1]) * (f * 10 - side)];
};

/** The shapes: their sparks, how much they fall, how long their tails are, and their colour if it is their own. */
export const SHAPES = [
  { name: 'ball', sparks: [...around(28, circle(1)), ...around(16, circle(0.55), 1)], fall: 0.55, tail: 4 },
  { name: 'willow', sparks: around(22, circle(0.85)), fall: 1.5, tail: 9, colour: GOLD },
  { name: 'heart', sparks: around(36, heart), fall: 0.3, tail: 2 },
  { name: 'star', sparks: around(40, star), fall: 0.3, tail: 2 },
];

/** When rocket `k` leaves. */
export const launchOf = (k) => (k < FINALE ? FIRST + k * APART : FIRST + FINALE * APART + (k - FINALE) * 1.5) + rnd(k, 1, 6) * 2;

/** How many rockets burst after tick `from` and at or before `to`: a sound for each. */
export function burstsBetween(from, to) {
  let n = 0;
  if (to <= from || to - from > 30) return 0;
  for (let k = 0; k < ROCKETS; k++) {
    const at = launchOf(k) + RISE * PACE;
    if (at > from && at <= to) n++;
  }
  return n;
}

/**
 * Where rocket `k` bursts, in pixels of the screen from its top left, and how large. The finale spreads over
 * the whole width.
 * @param {number} width @param {number} height of the screen
 */
export function burstAt(k, width, height) {
  const size = Math.min(width, height) * (0.15 + rnd(k, 5, 6) * 0.05);
  const low = size + 8;
  const high = Math.max(low, width - BUTTONS - size);
  const across = k < FINALE ? rnd(k, 2, 6) : (k - FINALE + 0.5) / 4;
  return { x: low + (high - low) * across, y: UNDER + size + rnd(k, 4, 6) * height * 0.14, size };
}

const shade = [0, 0, 0];
const place = { x: 0, y: 0, unit: 1, zoom: 1 };

/** One square at (across, up) pixels from the burst, `size` pixels wide. */
function dot(specks, across, up, size, colour, much) {
  const a = across * place.unit;
  specks.add(place.x + a, (place.height + up) / (HEIGHT_PX * place.zoom), place.y - a, size / place.zoom, colour, much);
}

/** One open rocket, `v` of its way (0 to 1). */
function burst(specks, k, v, size, t) {
  const shape = SHAPES[k % SHAPES.length];
  const out = size * (1 - (1 - v) ** 4);
  const fall = size * shape.fall * v * v * v;
  for (let i = 0; i < shape.sparks.length; i++) {
    const [a, b, second] = shape.sparks[i];
    const colour = shape.colour ?? COLOURS[(k + second) % COLOURS.length];
    const end = 0.66 + rnd(i, k, 8) * 0.34;
    if (v > end) continue;
    const left = 1 - v / end;
    // The last of it twinkles, slowly: two times a second.
    if (left < 0.4 && (i + Math.floor(t * 1.1)) % 3 === 0) continue;
    // White for a moment, then its colour.
    for (let c = 0; c < 3; c++) shade[c] = v < 0.07 ? (c === 2 ? 0.92 : 1) : colour[c];
    dot(specks, a * out, b * out - fall, v < 0.3 ? 8 : 6, shade, Math.min(0.95, left * 2.8));
    for (let j = 1; j <= shape.tail; j++) {
      const w = v - j * (0.018 + v * 0.028);
      if (w < 0) break;
      const back = size * (1 - (1 - w) ** 4);
      dot(specks, a * back, b * back - size * shape.fall * w * w * w, 4, colour, Math.min(0.7, left * 2) * (1 - j / (shape.tail + 1.5)));
    }
  }
}

/** On its way up from the middle of the screen. */
function rocket(specks, k, u, high) {
  for (let i = 0; i < 7; i++) {
    const f = Math.max(0, u - i * 0.05) / RISE;
    dot(specks, Math.sin(f * 9 + k) * 3, -high * (1 - f) * (1 - f), i ? 4 : 7, [1, 0.88 - i * 0.05, 0.6 - i * 0.06], 0.9 - i * 0.12);
  }
}

/**
 * Puts the sparks of tick `t`.
 * @param {Specks} specks @param {number} t @param {Seen} seen @param {boolean} calm
 */
export function fireworks(specks, t, seen, calm) {
  if (t < FIRST || t > LAST_TICK) return;
  for (let k = 0; k < ROCKETS; k++) {
    const u = (t - launchOf(k)) / PACE;
    if (u < 0 || u > RISE + OPEN) continue;
    const at = burstAt(k, seen.width, seen.height);
    const across = (at.x - seen.width / 2) / (TILE_W * seen.zoom);
    Object.assign(place, {
      x: seen.x + across, y: seen.y - across, height: seen.height / 2 - at.y, unit: 1 / (TILE_W * seen.zoom), zoom: seen.zoom,
    });
    const v = Math.max(0, u - RISE) / OPEN;
    if (calm) {
      // The shape is there at once, comes up softly and goes softly.
      const much = Math.min(1, u / 1.8, (RISE + OPEN - u) / 1.8);
      const shape = SHAPES[k % SHAPES.length];
      for (const [a, b, second] of shape.sparks) {
        dot(specks, a * at.size * 0.85, b * at.size * 0.85, 6, shape.colour ?? COLOURS[(k + second) % COLOURS.length], much * 0.85);
      }
    } else if (u < RISE) rocket(specks, k, u, seen.height - at.y);
    else burst(specks, k, v, at.size, t);
  }
}
