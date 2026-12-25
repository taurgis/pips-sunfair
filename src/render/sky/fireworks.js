/**
 * @file The fireworks at the end of the day (docs/reference/themes/, `fireworks`): the reward of every evening.
 * Each rocket follows from the tick alone: turn the sun back and it goes back into the dark. A glowing trail
 * rises, the sparks fly out with a white heart, stand still for a moment, fall and fade, and the park below
 * takes a little of their colour. What bursts when, in which shape and colour, is in fireworks-look.js.
 * They burst high over what is on the screen, clear of the arc and the buttons, so that a child sees them
 * wherever it looks. No flash: small squares, and a light that comes and goes slowly. Calm: the shapes bloom
 * slowly where they are, and nothing flies.
 */
import { rnd } from '../../core/world/noise.js';
import { HEIGHT_PX, TILE_W } from '../../shared/iso.js';
import { COLOURS, FEAST_SHAPES, PROGRAMME, SHAPES, SIZES } from './fireworks-look.js';

/** @typedef {import('./specks.js').Specks} Specks */
/**
 * @typedef {{ x: number, y: number, zoom: number, width: number, height: number, under?: number, buttons?: number }} Seen  the
 * camera and the screen; `under` and `buttons` when what is kept of it has no arc and no buttons
 */
/**
 * What a feast changes (shared/themes/): its colours, taken in turn, the shape of the special rockets and, where that
 * shape has colours of its own, those (of its parts 0, 1 and 2). `middle`: the heart of a burst in place of white.
 * @typedef {{ colours?: number[][], shape?: keyof typeof SHAPES | keyof typeof FEAST_SHAPES, shapeColours?: number[][], middle?: number[] }} Feast
 */

export const ROCKETS = PROGRAMME.length;
export const FIRST = PROGRAMME[0].at;
/** Ticks in one second of a rocket's life, at the speed at which the sun runs by itself. */
const PACE = 1.8;
/** Seconds up, if the rocket does not say, and seconds open. */
const RISE = 1.3;
const OPEN = 4.2;
const riseOf = (rocket) => rocket.rise ?? RISE;
export const LAST_TICK = Math.max(...PROGRAMME.map((rocket) => rocket.at + (riseOf(rocket) + OPEN) * PACE));
/** What the arc takes at the top of the screen and the buttons at its right, in pixels. */
const UNDER = 108;
const BUTTONS = 96;
/** How much of its colour a burst lays over the park below it, and over how many seconds that comes. */
const LIGHT = 0.18;
const LIGHT_COMES = 1;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => clamp01(v) * clamp01(v) * (3 - 2 * clamp01(v));

/** Is it the time of the fireworks: from the first rocket until the last spark is gone? */
export const during = (t) => t >= FIRST && t <= LAST_TICK;

/** How many rockets burst after tick `from` and at or before `to`: a sound for each. */
export function burstsBetween(from, to) {
  if (to <= from || to - from > 30) return 0;
  return PROGRAMME.filter((rocket) => {
    const at = rocket.at + riseOf(rocket) * PACE;
    return at > from && at <= to;
  }).length;
}

/**
 * Where rocket `k` bursts, in pixels of the screen from its top left, and how far it reaches.
 * @param {number} width @param {number} height of the screen
 * @param {number} [under] @param {number} [buttons] what the arc takes at the top and the buttons at the right
 */
export function burstAt(k, width, height, under = UNDER, buttons = BUTTONS) {
  const rocket = PROGRAMME[k];
  const size = Math.min(width, height) * SIZES[rocket.size];
  const low = size + 8;
  const high = Math.max(low, width - buttons - size);
  return { x: low + (high - low) * rocket.across, y: under + size + rocket.high * height * 0.09, size };
}

/** The burst that is being drawn: its place in the park and the size of one square on the screen. */
const place = { x: 0, y: 0, height: 0, unit: 1, zoom: 1, dot: 8, right: /** @type {[number, number]} */ ([1, -1]) };
/** The feast of the frame that is being drawn, if there is one. */
let feast = /** @type {Feast|undefined} */ (undefined);

/** Rockets that open into a shape, which a feast may change. */
const special = (k) => PROGRAMME[k].shape === 'heart' || PROGRAMME[k].shape === 'star';

/** The first or second colour of rocket `k`, or white for 2. */
function colourOf(k, which) {
  if (feast?.shapeColours && special(k)) return feast.shapeColours[which];
  if (which === 2) return feast?.middle ?? COLOURS.white;
  return feast?.colours?.length ? feast.colours[(k + which) % feast.colours.length] : COLOURS[PROGRAMME[k].colours[which]];
}

function shapeOf(k) {
  const name = (special(k) && feast?.shape) || PROGRAMME[k].shape;
  return SHAPES[name] ?? FEAST_SHAPES[name];
}

function centre(seen, at) {
  const across = (at.x - seen.width / 2) / (TILE_W * seen.zoom);
  place.x = seen.x + across * place.right[0];
  place.y = seen.y + across * place.right[1];
  place.height = seen.height / 2 - at.y;
  place.unit = 1 / (TILE_W * seen.zoom);
  place.zoom = seen.zoom;
  place.dot = Math.max(4.5, Math.min(10, Math.min(seen.width, seen.height) / 85));
}

/** One square with its middle (across, up) pixels from the burst, `size` pixels wide. */
function dot(specks, across, up, size, colour, much) {
  const a = (across - size / 2) * place.unit;
  const [rx, ry] = place.right;
  specks.add(place.x + a * rx, (place.height + up + size / 2) / (HEIGHT_PX * place.zoom), place.y + a * ry, size / place.zoom, colour, much);
}

/** A round soft light `wide` pixels wide and half as high, around (across, up): a negative size (render/gl/). */
function halo(specks, across, up, wide, colour, much) {
  const a = across * place.unit;
  const [rx, ry] = place.right;
  specks.add(place.x + a * rx, (place.height + up) / (HEIGHT_PX * place.zoom), place.y + a * ry, -wide / place.zoom, colour, much);
}

/** Small white twinkles round a spark that is going out, two or three times a second. */
function crackle(specks, i, across, up, t) {
  const beat = Math.floor(t * 1.5);
  if (rnd(i, beat, 31) > 0.3) return;
  const far = place.dot * 2;
  dot(specks, across + (rnd(i, beat, 32) - 0.5) * far, up + (rnd(i, beat, 33) - 0.5) * far, place.dot * 0.55, COLOURS.white, 0.9);
}

/** One open rocket, `v` of its way (0 to 1). */
function burst(specks, k, v, size, t) {
  const rocket = PROGRAMME[k];
  const shape = shapeOf(k);
  const out = size * (1 - (1 - v) ** 4);
  const fall = size * shape.fall * v * v * v;
  const head = place.dot * (v < 0.25 ? 1.25 : 1);
  for (let i = 0; i < shape.sparks.length; i++) {
    const { 0: a, 1: b, 2: which } = shape.sparks[i]; // by number: this runs for every spark in every frame
    const colour = colourOf(k, which);
    // The white heart goes out first.
    const end = which === 2 ? 0.3 + rnd(i, k, 8) * 0.15 : 0.68 + rnd(i, k, 8) * 0.32;
    if (v > end) continue;
    const left = 1 - v / end;
    if (rocket.crackle && which < 2 && left < 0.35) {
      crackle(specks, i + k * 211, a * out, b * out - fall, t);
      continue;
    }
    // The last of it twinkles, slowly: two times a second.
    if (left < 0.3 && (i + Math.floor(t * 1.1)) % 3 === 0) continue;
    for (let j = shape.tail; j >= 1; j--) {
      const w = v - j * (shape.apart + v * 0.014);
      if (w < 0) continue;
      const back = size * (1 - (1 - w) ** 4);
      const down = size * shape.fall * w * w * w + j * j * v * 0.5;
      dot(specks, a * back, b * back - down, place.dot * (0.75 - (j / shape.tail) * 0.3), colour, Math.min(0.75, left * 2) * (1 - j / (shape.tail + 1)));
    }
    dot(specks, a * out, b * out - fall, head, colour, Math.min(1, left * 3));
    // White in the middle while it is young.
    if (v < 0.3) dot(specks, a * out, b * out - fall, head * 0.5, feast?.middle ?? COLOURS.white, (0.3 - v) * 3);
  }
}

/** On its way up from the foot of the screen: a bright head in a little glow, and a long trail that falls behind. */
function climb(specks, k, u, rise, high) {
  const colour = colourOf(k, 0);
  for (let i = 14; i >= 0; i--) {
    const f = (u - i * 0.055) / rise;
    if (f < 0) continue;
    const across = Math.sin(f * 7 + k) * 4 + (i ? (rnd(i, k, 14) - 0.5) * i * 0.7 : 0);
    const up = -high * (1 - f) * (1 - f);
    if (i === 0) {
      halo(specks, across, up, place.dot * 7, colour, 0.35 * smooth(u * 2));
      dot(specks, across, up, place.dot * 1.3, COLOURS.white, 1);
    } else dot(specks, across, up, place.dot * (1 - i / 22), i < 3 ? COLOURS.gold : colour, 0.9 * (1 - i / 16));
  }
}

/** How strong the light of a burst is `s` seconds after it opened: it comes slowly and goes slowly. */
const lightOf = (s) => smooth(s / LIGHT_COMES) * smooth((OPEN * 0.85 - s) / (OPEN * 0.5));

/** The park under the bursts takes a little of their colour; many together no more than one. */
function lights(specks, t, seen) {
  let all = 0;
  for (const rocket of PROGRAMME) all += lightOf((t - rocket.at) / PACE - riseOf(rocket));
  if (all <= 0) return;
  for (let k = 0; k < ROCKETS; k++) {
    const rocket = PROGRAMME[k];
    const one = lightOf((t - rocket.at) / PACE - riseOf(rocket));
    if (one <= 0) continue;
    const at = burstAt(k, seen.width, seen.height, seen.under, seen.buttons);
    centre(seen, at);
    halo(specks, 0, -at.size * 1.05, at.size * 3.8, colourOf(k, 0), (LIGHT * one) / Math.max(1, all));
  }
}

/** The shape where it bursts, blooming slowly and going slowly, without a way up or a fall. */
function still(specks, k, u, size) {
  const rocket = PROGRAMME[k];
  const rise = riseOf(rocket);
  const much = smooth(u / (rise + 0.6)) * smooth((rise + OPEN - u) / 1.8);
  for (const [a, b, which] of shapeOf(k).sparks) {
    const colour = colourOf(k, which);
    dot(specks, a * size * 0.85, b * size * 0.85, place.dot, colour, much * 0.9);
  }
}

/**
 * Puts the sparks of tick `t`.
 * @param {Specks} specks @param {number} t @param {Seen} seen @param {boolean} calm @param {Feast} [dressed]
 */
export function fireworks(specks, t, seen, calm, dressed) {
  place.right = specks.right;
  if (t < FIRST || t > LAST_TICK) return;
  feast = dressed;
  lights(specks, t, seen);
  for (let k = 0; k < ROCKETS; k++) {
    const rocket = PROGRAMME[k];
    const u = (t - rocket.at) / PACE;
    const rise = riseOf(rocket);
    if (u < 0 || u > rise + OPEN) continue;
    const at = burstAt(k, seen.width, seen.height, seen.under, seen.buttons);
    centre(seen, at);
    if (calm) still(specks, k, u, at.size);
    else if (u < rise) climb(specks, k, u, rise, seen.height - at.y);
    else burst(specks, k, (u - rise) / OPEN, at.size, t);
  }
}
