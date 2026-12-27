// The instruments that only a feast plays (feast.js), handed to the engine's beside its own: what each
// says is in pips-engine, `audio/music/instruments.js`. `trim`: how loud a built note plays; `seat`: its
// place, middle and width, -1 left to 1 right; `standIn`: the live voice that plays until it is built.

import { bodyGain, knock, mode, thump } from 'pips-engine/audio/music/partials.js';

/**
 * A long wooden box under many strings: `[Hz, how narrow, dB]`, as the engine's bodies.
 *
 * @type {number[][]}
 */
export const BOX = [[210, 3, 4], [330, 4, -4], [430, 4, 4], [690, 4, -3], [900, 2.5, 4], [1400, 4, -3], [2300, 1.4, 6]];

/** @type {Readonly<Record<string, import('pips-engine/audio/music/instruments.js').Instrument>>} */
export const FEAST_INSTRUMENTS = Object.freeze({
  // A hand bell: a clear note and its twelfth, two waves a little apart that shimmer.
  handbell: Object.freeze({
    seconds: 1.4, rate: 24000, trim: 0.32, seat: [0.08, 0.22], standIn: 'bell',
    layers: ({ f, low, cap, random }) => {
      const t = Math.min(2.6 * low ** 0.3, cap * 1.2);
      return [
        (o, sr) => mode(o, sr, f, 0.66, t, { rise: 0.001 }),
        (o, sr) => mode(o, sr, f * 1.0028, 0.24, t, { phase: 2 }),
        (o, sr) => mode(o, sr, f * 3, 0.2, t * 0.6, { phase: random() * 0.4 }),
        (o, sr) => mode(o, sr, f * 2, 0.05, t * 0.5),
        (o, sr) => mode(o, sr, f * 5.04, 0.05, t * 0.14, { phase: random() * 0.4 }),
        (o, sr, rng) => knock(o, sr, rng, { hz: 3800, q: 0.9, level: 0.05, t60: 0.008 }),
      ];
    },
  }),
  // A string plucked near its end with a nail, and its neighbour that hums along.
  zither: Object.freeze({
    seconds: 1.2, rate: 24000, trim: 0.52, seat: [-0.08, 0.22], standIn: 'pluck',
    layers: ({ f, low, cap }) => [
      ...Array.from({ length: 12 }, (_, i) => {
        const k = i + 1;
        const amp = (0.55 * k ** -0.95 * Math.abs(Math.sin(Math.PI * k * 0.11))) / 0.34;
        const t = Math.min(1.8 * low ** 0.4, cap * 1.2) / (1 + 0.22 * (k - 1));
        const wood = bodyGain(BOX, f * k);
        return (o, sr) => mode(o, sr, f * k * (1 + 0.00015 * k * k), amp * wood * Math.exp((-f * k) / 6000), t, { phase: 1.1 * k, rise: 0.0015, after: 0.45 });
      }),
      ...thump(BOX, 0.08),
      (o, sr) => mode(o, sr, f * 1.004, 0.12, Math.min(1.2, cap), { phase: 2, rise: 0.02 }),
      (o, sr, rng) => knock(o, sr, rng, { hz: 3200, q: 0.9, level: 0.1, t60: 0.008 }),
    ],
  }),
  // A wooden xylophone: a hard mallet, the twelfth in the bar, and it is over at once.
  xylo: Object.freeze({
    seconds: 0.55, rate: 24000, trim: 0.58, seat: [-0.18, 0.22], standIn: 'marimba',
    layers: ({ f, low, cap, random }) => {
      const t = Math.min(0.42 * low ** 0.5, cap * 1.2);
      return [
        (o, sr) => mode(o, sr, f, 0.7, t, { rise: 0.001 }),
        (o, sr) => mode(o, sr, f * 3, 0.34, t * 0.4, { phase: random() * 0.4 }),
        (o, sr) => mode(o, sr, f * 6.2, 0.14, t * 0.15, { phase: random() * 0.4 }),
        (o, sr, rng) => knock(o, sr, rng, { hz: 2400, q: 0.9, level: 0.22, t60: 0.012 }),
      ];
    },
  }),
  // Sleigh bells: a strap of small bells, shaken, so three jingles just after each other.
  sleigh: Object.freeze({
    seconds: 0.26, rate: 32000, trim: 0.16, seat: [0.22, 0.12], unpitched: true, standIn: 'shaker',
    layers: ({ random }) => [0, 0.021, 0.047].flatMap((late, n) => [
      ...[2637, 3322, 4186, 5274].map((hz) => (o, sr) => {
        mode(o.subarray(Math.round(late * sr)), sr, hz * (1 + 0.013 * n), 0.2, 0.11 + 0.02 * n, { phase: random() * 6 });
      }),
      (o, sr, rng) => knock(o.subarray(Math.round(late * sr)), sr, rng, { hz: 7600, q: 1.4, level: 0.05, t60: 0.03 }),
    ]),
  }),
  // A small gong, struck softly: the low note is there at once, the higher ones bloom after it.
  gong: Object.freeze({
    seconds: 2.6, rate: 16000, trim: 0.4, seat: [0, 0], standIn: 'bell',
    layers: ({ f, cap }) => [
      ...[[1, 0.6, 1, 0.012], [1.006, 0.3, 0.9, 0.012], [1.48, 0.22, 0.7, 0.08], [2.09, 0.28, 0.62, 0.16], [2.56, 0.16, 0.5, 0.22],
        [3.39, 0.14, 0.4, 0.28], [4.21, 0.08, 0.3, 0.3], [5.93, 0.05, 0.22, 0.3]].map(([ratio, level, share, rise]) =>
        (o, sr) => mode(o, sr, f * ratio, level, Math.min(3.2, cap * 1.3) * share, { phase: ratio * 5, rise })),
      (o, sr, rng) => knock(o, sr, rng, { hz: 260, q: 1.2, level: 0.14, t60: 0.08, rise: 0.004 }),
    ],
  }),
});
