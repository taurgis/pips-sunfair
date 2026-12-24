/**
 * @file Where the sun stands and what colour the light has, for every moment of the day. Taken from the first pixel park
 * (docs/reference/park/site/js/light.js). The sun comes up on the right and goes down on the left.
 */

/** @typedef {import('../../contracts.js').Light} Light */

const HALF = Math.SQRT1_2;

/** The hour, the colour of the sky's light, of the sun's light, and how much it is night. */
const KEYS = [
  [8, [0.7, 0.69, 0.82], [0.62, 0.51, 0.33], 0],
  [9.5, [0.66, 0.7, 0.84], [0.44, 0.38, 0.24], 0],
  [12, [0.7, 0.75, 0.86], [0.4, 0.37, 0.24], 0],
  [15.5, [0.7, 0.73, 0.82], [0.42, 0.37, 0.22], 0],
  [17.5, [0.66, 0.6, 0.72], [0.52, 0.34, 0.12], 0.05],
  [18.6, [0.54, 0.44, 0.66], [0.48, 0.2, 0.1], 0.45],
  [19.3, [0.42, 0.4, 0.68], [0.13, 0.08, 0.1], 0.85],
  [20, [0.36, 0.38, 0.66], [0.05, 0.06, 0.11], 1],
  [24, [0.36, 0.38, 0.66], [0.04, 0.05, 0.1], 1],
];

/** A warm day: more yellow in the sun. A rainy sky: greyer and bluer. */
const WARM = [1.2, 1.12, 0.8];
const OVERCAST = [0.86, 0.95, 1.06];

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const blend = (a, b, f) => a + (b - a) * f;

/** The direction to the sun as [x, up, y], for `along` from 0 (morning) to 1 (evening). The bake of the shadows has the same. */
function sunAt(along) {
  const angle = along * Math.PI;
  const side = Math.cos(angle) * 0.95;
  const up = 0.42 + 0.95 * Math.sin(angle);
  const front = 0.42;
  const v = [(side + front) * HALF, up, (front - side) * HALF];
  const length = Math.hypot(v[0], v[1], v[2]);
  return v.map((x) => x / length);
}

/**
 * The light at tick `t`. `weather`: how hard it rains and how wet the ground is, 0 to 1; without it a rainy day rains.
 * @param {import('../../contracts.js').Tick} t
 * @param {import('../../contracts.js').DayKind} [kind]
 * @param {{ rain?: number, wet?: number }} [weather]
 * @returns {Light}
 */
export function lightAt(t, kind = 'plain', weather) {
  const hour = 8 + t / 100;
  let i = 0;
  while (i < KEYS.length - 2 && Number(KEYS[i + 1][0]) <= hour) i++;
  const [h0, sky0, sun0, night0] = /** @type {[number, number[], number[], number]} */ (KEYS[i]);
  const [h1, sky1, sun1, night1] = /** @type {[number, number[], number[], number]} */ (KEYS[i + 1]);
  const f = clamp01((hour - h0) / (h1 - h0));
  const sky = sky0.map((v, k) => blend(v, sky1[k], f));
  const sun = sun0.map((v, k) => blend(v, sun1[k], f));
  const rain = weather?.rain ?? (kind === 'rain' ? 1 : 0);
  for (let k = 0; k < 3; k++) {
    if (kind === 'warm') sun[k] *= WARM[k];
    sun[k] *= 1 - 0.85 * rain;
    sky[k] = blend(sky[k], sky[k] * OVERCAST[k], rain);
  }
  const along = clamp01((hour - 8) / 11.2);
  return { sky, sun, dir: sunAt(along), night: blend(night0, night1, f), along, wet: weather?.wet ?? rain };
}
