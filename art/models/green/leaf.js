/**
 * @file What the plants are made of: clumps of leaves, single leaves on their surface, a bed round a stem, and numbers
 * that look thrown but are the same on every bake, so that two versions of a plant differ a little.
 */
import { ball, donut, footPoint, rim, role, topPoint } from '../../kit/index.js';

export const TAU = Math.PI * 2;

/** Numbers from 0 to 1, the same for the same seed. */
export function seeded(seed) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const jitter = (rnd, much) => (rnd() - 0.5) * 2 * much;

/** A ball with few points: a clump of leaves or a flower head. */
export const puff = (c, r, colour, seg = [10, 7]) => ball(c, r, colour, { seg });
/** A leaf, petal or berry: a ball of a few points. */
export const dot = (c, r, colour, rot) => ball(c, r, colour, { seg: [5, 3], ...(rot ? { rot } : {}) });

const SHADES = { light: role('leaf', 'light'), base: role('leaf'), dark: role('leaf', 'dark') };
/** Leaves higher up catch more of the sky. */
export const leafAt = (height, low, high) => (height > high ? SHADES.light : height < low ? SHADES.dark : SHADES.base);

/**
 * Small leaves round a clump, on the half that a child can see, so that it has a ragged edge and is not a smooth ball.
 * @param {number[]} c @param {number[]} r radii of the clump @param {number} n @param {number} size of one leaf
 * @param {() => number} rnd @param {(height: number) => object|string} colour
 */
export function sprigs(c, r, n, size, rnd, colour) {
  return Array.from({ length: n }, (_, i) => {
    // spread evenly from the top down to just below the middle, round the side that faces south-east
    const up = 1 - (1.25 * (i + 0.5)) / n;
    const flat = Math.sqrt(1 - up * up);
    const a = i * 2.39996 + rnd() * 0.6;
    const p = [c[0] + Math.sin(a) * flat * r[0], c[1] + up * r[1], c[2] + Math.cos(a) * flat * r[2]];
    const s = size * (0.8 + rnd() * 0.45);
    return dot(p, [s, s * 0.72, s], colour(p[1] + jitter(rnd, 0.1)), [jitter(rnd, 0.5), a, jitter(rnd, 0.5)]);
  });
}

/** A ring of earth round a stem, with tufts of grass. It also closes the ground that the thing stands on. */
export const bed = (radius, rnd, tufts = 4) => [
  donut(radius, 0.028, '#94643f', [0, 0.04, 0], [Math.PI / 2, 0, 0], TAU, 20),
  ...Array.from({ length: tufts }, (_, i) => {
    const a = (i / tufts) * TAU + rnd();
    return dot([Math.sin(a) * radius * 0.75, 0.06, Math.cos(a) * radius * 0.75], [0.05, 0.07, 0.04], '#7acb66');
  }),
];

/**
 * The points of a tree for a theme (docs/themes.md): a string that winds up the side that is seen, a top, and two places
 * on the ground inside the ring.
 * @param {number[]} crown its middle, and how wide and tall it is: [height, radius, half its height]
 */
export function treePoints([height, radius, half], foot = 0.14) {
  const string = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    const up = height - half * 0.6 + t * half * 1.4;
    const wide = radius * (1 - 0.55 * Math.max(0, t - 0.4));
    const a = TAU / 8 + Math.sin(t * Math.PI * 3) * 1.3;
    return [Math.sin(a) * wide, up, Math.cos(a) * wide, a / TAU];
  });
  return [rim(string), topPoint(0, height + half, 0, 0.4), footPoint(foot, 0), footPoint(0, foot)];
}
