/**
 * @file The hawkmoth that visits the Moonflower (docs/rides/moonflower.md), after the tobacco hawkmoth: a stout furry
 * body with rings on its sides, long narrow forewings that reach well past small hindwings, feathered antennae and a
 * tongue as long as itself that it unrolls before a flower. Asleep
 * it has its wings laid back over its body like a tent, as hawkmoths rest by day. It looks to +z and is about 1.1 long and
 * 2.1 across.
 */
import { INK, ball, both, donut, group, mesh, nub, rod, tube } from '../../kit/index.js';
import { TONGUE_SHAPES, tongueName } from '../../../src/render/rides/moonflower-tongue.js';

const TAU = Math.PI * 2;
const FUR = '#8f6bd0';
const DEEP = '#6a6fc0';
const BELLY = '#ffb9c6';
const WHITE = '#fff8ea';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [12, 8], ...extra });

function trunk() {
  return [
    big([0, 0, 0.1], [0.14, 0.135, 0.19], FUR),
    // The long abdomen with its pale rings, the mark of the kind.
    big([0, -0.015, -0.22], [0.12, 0.11, 0.3], BELLY),
    ...[0, 1, 2].map((k) => donut(0.112 - k * 0.022, 0.02, k % 2 ? WHITE : DEEP, [0, -0.012, -0.16 - k * 0.11], [0, 0, 0], TAU, 12)),
    // Head with two large dark eyes.
    big([0, 0.025, 0.33], [0.095, 0.09, 0.09], FUR),
    ...both((s) => nub([0.07 * s, 0.045, 0.37], [0.045, 0.048, 0.045], INK)),
    ...both((s) => nub([0.082 * s, 0.07, 0.4], [0.013, 0.013, 0.013], WHITE)),
    ...both((s) => rod([[0.035 * s, 0.09, 0.37], [0.13 * s, 0.2, 0.48], [0.23 * s, 0.21, 0.55]], 0.016, WHITE, 6)),
    // Legs, drawn up in flight.
    ...both((s) => [0.2, 0.08].map((z) => rod([[0.07 * s, -0.09, z], [0.12 * s, -0.17, z + 0.03], [0.1 * s, -0.19, z - 0.04]], 0.012, DEEP, 4))).flat(),
  ];
}

const body = () => group(mesh(trunk()));

/** How long the tongue is, and in how many straight stretches it is drawn. */
const LENGTH = 0.85;
const STRETCHES = 18;

/**
 * The tongue when `open` of it is unrolled: that much reaches down and forward into a flower, and the rest is still a
 * coil at its end, which rolls along as it opens.
 */
function tongue(open) {
  const path = [[0, -0.03, 0.42]];
  let [, y, z] = path[0];
  const step = LENGTH / STRETCHES;
  for (let i = 0; i < STRETCHES; i++) {
    const s = (i + 0.5) * step;
    const straight = open * LENGTH;
    // The unrolled part bends ever more downward; in the coil it turns ever tighter.
    const rolled = Math.max(0, s - straight);
    const way = -0.35 - 1.2 * (Math.min(s, straight) / LENGTH) - rolled * (12 + (8 * rolled) / LENGTH);
    z += Math.cos(way) * step;
    y += Math.sin(way) * step;
    path.push([0, y, z]);
  }
  // Three sides are round enough for something so thin, and it has many shapes.
  return group(mesh([tube({ path, steps: STRETCHES, ring: 3, radius: () => 0.018, color: (t, th, out) => out.set('#c79bf0') })]));
}

/** The two wings of the side `s` (1 the one toward +x), from the shoulder: a long forewing and a small hindwing behind. */
function wings(s) {
  return mesh([
    ball([0.45 * s, 0.01, 0.02], [0.46, 0.016, 0.14], FUR, { seg: [12, 5], rot: [0, 0.3 * s, 0] }),
    ball([0.76 * s, 0.02, -0.08], [0.22, 0.016, 0.075], '#5fc4ee', { seg: [10, 5], rot: [0, 0.42 * s, 0] }),
    nub([0.4 * s, 0.03, 0.03], [0.07, 0.016, 0.055], '#ffe08a'),
    ball([0.25 * s, -0.012, -0.19], [0.24, 0.014, 0.115], BELLY, { seg: [10, 5], rot: [0, 0.6 * s, 0] }),
    // The pale sweep behind the forewing: what the eye sees of a wing that beats 25 times a second.
    ball([0.5 * s, -0.02, -0.14], [0.36, 0.008, 0.13], '#e3ecf2', { seg: [10, 4], rot: [0, 0.5 * s, 0] }),
  ]);
}

/** Asleep, head up, its belly to a wall at its back. */
function resting() {
  const folded = mesh([
    ...trunk().slice(0, 9),
    // The wings laid back along the body in the shape of a tent, grey-violet as bark in shade.
    ...both((s) => ball([0.11 * s, 0.075, -0.14], [0.14, 0.035, 0.43], DEEP, { seg: [10, 6], rot: [0, 0.2 * s, -0.5 * s] })),
    ...both((s) => nub([0.14 * s, 0.11, -0.08], [0.04, 0.02, 0.11], '#8595ae', [0, 0.2 * s, -0.5 * s])),
    // Antennae laid back, and no eyes to see: a line for each closed lid.
    ...both((s) => rod([[0.05 * s, 0.09, 0.34], [0.13 * s, 0.12, 0.18], [0.18 * s, 0.1, 0.02]], 0.013, WHITE, 6)),
    ...both((s) => nub([0.07 * s, 0.05, 0.415], [0.038, 0.008, 0.01], WHITE)),
  ]);
  // Its belly to the wall: head up, its back toward the child.
  folded.rotation.x = -Math.PI / 2 + 0.3;
  return group(folded);
}

const live = (name, shapes, keep = 60) => ({ name, set: 'garden', outline: false, live: true, frames: {}, shapes, ride: { big: 1.4, keep } });

export default [
  live('moth', { e: body, rest: resting }),
  live('moth-tongue', Object.fromEntries(Array.from({ length: TONGUE_SHAPES }, (_, i) => [tongueName(i), () => tongue(i / (TONGUE_SHAPES - 1))])), 40),
  live('moth-wing', { l: () => group(wings(1)), r: () => group(wings(-1)) }),
];
