/**
 * @file The giraffe of the giraffe slide: the tower of the ride. It looks to +x. A real giraffe stands for a long
 * time without moving its legs; what moves is its head, its ears and its eyelids
 * (docs/research/movement.md). The head is apart, round the top of the neck, so that it can turn.
 * Shape and measures: the drawing in docs/rides/giraffe-slide.md.
 */
import * as THREE from 'three';
import { INK, at, ball, both, cyl, group, mesh, nub, paintFlat, rod, tube } from '../../kit/index.js';
import { MID, NECK_FOOT, NECK_TOP } from '../../../src/render/rides/giraffe-slide-way.js';

const COAT = '#ffd84d';
const PATCH = '#c9803f';
/** The soft edge of a patch, and the pale of muzzle and belly. */
const EDGE = '#f0b566';
const PALE = '#ffe9bd';
const HOOF = '#5b3a22';
const HAIR = '#8a5a34';

/* ------------------------------------------------------------------ the patches */

/** The back under the saddle: its middle, and how far it reaches along, up and to the sides. */
export const BACK = { centre: [MID - 0.48, 1.25, 0], radii: [0.73, 0.36, 0.37] };

/** A patch on the back: how far along, -1 the tail to 1 the chest, how far round from the top, and how large. */
const ON_BACK = [[-0.66, 62, 0.17], [-0.42, 112, 0.16], [-0.2, 58, 0.19], [0.12, 108, 0.17], [0.36, 52, 0.17], [0.62, 100, 0.15], [-0.82, 115, 0.11]];
/** A patch on the neck: how far up, how far round from the front, and how large. */
const ON_NECK = [[0.2, 100, 0.16], [0.42, 55, 0.13], [0.54, 140, 0.13], [0.71, 80, 0.12], [0.88, 115, 0.09]];

const neckPath = () => [NECK_FOOT, [MID + 0.22, 2.1, 0], NECK_TOP];
const neckRadius = (t) => 0.21 - 0.09 * Math.sqrt(t);

/** Where every patch lies, with its size: both flanks, not quite alike. */
function patches() {
  const { centre, radii } = BACK;
  const curve = new THREE.CatmullRomCurve3(neckPath().map((p) => new THREE.Vector3(...p)));
  return [-1, 1].flatMap((side) => [
    ...ON_BACK.map(([u, round, r]) => {
      const a = (round * side * Math.PI) / 180;
      const x = u + (side > 0 ? 0 : 0.09);
      const out = Math.sqrt(1 - x * x);
      return [centre[0] + radii[0] * x, centre[1] + radii[1] * out * Math.cos(a), centre[2] + radii[2] * out * Math.sin(a), r];
    }),
    ...ON_NECK.map(([t, round, r]) => {
      const up = t + (side > 0 ? 0 : 0.07);
      const p = curve.getPoint(up);
      const a = (round * Math.PI) / 180;
      return [p.x + neckRadius(up) * Math.cos(a), p.y, neckRadius(up) * Math.sin(a) * side, r];
    }),
  ]);
}
/** The patches at the top of the four legs. */
const ON_LEGS = [[MID - 0.02, 0.98, 0.29, 0.1], [MID + 0.18, 1.0, -0.29, 0.09], [MID - 0.98, 1.0, 0.32, 0.12], [MID - 0.76, 0.98, -0.31, 0.11]];
let spots;

/** The colour at a place on the coat: a patch with a wavy, soft edge, or the yellow. */
function coatAt(x, y, z) {
  spots ??= [...patches(), ...ON_LEGS];
  const wave = 0.16 * Math.sin(x * 37 + y * 11) * Math.sin(y * 29 + z * 31) + 0.1 * Math.sin(z * 43 - x * 19 + y * 23);
  let near = 9;
  for (const [a, b, c, r] of spots) near = Math.min(near, Math.hypot(x - a, y - b, z - c) / r);
  if (near + wave > 1.04) return COAT;
  return near + wave > 0.86 ? EDGE : PATCH;
}

/** The coat: flat patches, painted triangle by triangle. */
function coat(geometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = flat.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const colour = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const mid = [0, 1, 2].map((a) => (p.getComponent(i, a) + p.getComponent(i + 1, a) + p.getComponent(i + 2, a)) / 3);
    colour.set(coatAt(...mid));
    for (let v = 0; v < 3; v++) colours.set([colour.r, colour.g, colour.b], (i + v) * 3);
  }
  flat.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return flat;
}

const smooth = (c, r, seg = [56, 40]) => ball(c, r, COAT, { seg });

/* ------------------------------------------------------------------ the body */

/** A part of a leg: a round bar from `a` to `b`, `r0` thick at the start and `r1` at the end. */
const limb = (a, b, r0, r1) => tube({ path: [a, b], steps: 24, ring: 24, radius: (t) => r0 + (r1 - r0) * t, color: (t, th, out) => out.set(COAT) });

const hoof = (x, z) => [cyl(0.062, 0.078, 0.1, HOOF, [x + 0.01, 0.05, z], 12), cyl(0.05, 0.062, 0.06, '#8d563d', [x, 0.12, z], 12)];

/** A front leg: straight down, with a knob of a knee half way. */
function front(x, z) {
  return [
    coat(limb([x - 0.02, 1.24, z * 0.85], [x + 0.005, 0.66, z], 0.125, 0.064)),
    limb([x + 0.005, 0.66, z], [x, 0.13, z], 0.052, 0.046),
    nub([x + 0.02, 0.66, z], [0.074, 0.086, 0.07], COAT),
    ...hoof(x, z),
  ];
}

/** A hind leg: the thigh comes back to the hock, the real heel, high up. */
function hind(x, z) {
  return [
    coat(limb([x + 0.06, 1.2, z * 0.85], [x - 0.085, 0.68, z], 0.14, 0.058)),
    limb([x - 0.085, 0.68, z], [x, 0.13, z], 0.052, 0.045),
    nub([x - 0.09, 0.69, z], [0.066, 0.078, 0.062], COAT),
    ...hoof(x, z),
  ];
}

/** Short stiff hairs up the back of the neck. */
function mane() {
  const curve = new THREE.CatmullRomCurve3(neckPath().map((p) => new THREE.Vector3(...p)));
  return Array.from({ length: 17 }, (_, i) => {
    const t = 0.2 + (i / 16) * 0.8;
    const p = curve.getPoint(t);
    return nub([p.x - (0.205 - 0.085 * t), p.y, 0], [0.05, 0.062, 0.028], HAIR, [0, 0, 0.4]);
  });
}

/** Everything of the giraffe that stands still. */
export function giraffeBody() {
  const tail = [[-0.86, 1.33, 0], [-0.94, 1.12, 0], [-0.95, 0.9, 0]];
  return mesh([
    coat(smooth(BACK.centre, BACK.radii)),
    // The shoulders stand higher than the hips.
    coat(smooth([MID - 0.12, 1.36, 0], [0.38, 0.33, 0.31])),
    coat(tube({ path: neckPath(), steps: 90, ring: 48, radius: neckRadius, color: (t, th, out) => out.set(COAT) })),
    ...front(MID - 0.05, 0.2),
    ...front(MID + 0.13, -0.2),
    ...hind(MID - 1.02, 0.21),
    ...hind(MID - 0.8, -0.21),
    ...mane(),
    rod(tail, 0.028, COAT, 16),
    nub([-0.955, 0.8, 0], [0.045, 0.13, 0.045], HAIR),
  ]);
}

/* ------------------------------------------------------------------ the head */

/** An ear like a leaf. `flick`: laid back. */
function ear(side, flick) {
  const tilt = flick ? -0.9 : 0;
  const c = [0.235 * side, 0.21, -0.06 - (flick ? 0.04 : 0)];
  return [
    ball(c, [0.13, 0.055, 0.075], COAT, { rot: [tilt, side * 0.2, side * 0.45], seg: [14, 9] }),
    ball([c[0] - 0.01 * side, c[1] + 0.008, c[2] + 0.036], [0.09, 0.034, 0.05], '#e5aa89', { rot: [tilt, side * 0.2, side * 0.45], seg: [10, 7] }),
  ];
}

/** How much larger the head is than a real one would be on this neck, so that a child finds the face. */
const HEAD = 1.22;

/**
 * A large friendly eye, well to the front, with a spark of light and lashes; shut, a happy curve. It lies in the
 * round of the head from every side: an eye that stands out looks like a frown in the park.
 */
function eye(side, shut) {
  const x = 0.076 * side;
  const lashes = [-1, 0, 1].map((k) =>
    rod([[x + 0.019 * k * side, 0.218 - 0.006 * Math.abs(k), 0.266], [x + (0.004 + 0.025 * k) * side, 0.236 - 0.008 * Math.abs(k), 0.262]], 0.007, INK, 3));
  if (shut) {
    const lid = [[x - 0.038 * side, 0.166, 0.286], [x, 0.194, 0.294], [x + 0.038 * side, 0.166, 0.282]];
    return [rod(lid, 0.012, INK, 8), ...lashes];
  }
  return [
    nub([x, 0.172, 0.25], [0.05, 0.056, 0.038], '#fff8ea'),
    nub([x + 0.004 * side, 0.167, 0.276], [0.036, 0.044, 0.022], INK),
    nub([x + 0.016 * side, 0.186, 0.296], [0.014, 0.016, 0.008], '#ffffff'),
    ...lashes,
  ];
}

/** The two horns of a giraffe: stubs with a dark knob. */
const horn = (side) => [
  rod([[0.07 * side, 0.23, 0.03], [0.085 * side, 0.41, 0]], 0.028, COAT, 4),
  nub([0.085 * side, 0.43, 0], [0.048, 0.048, 0.048], HAIR),
];

/**
 * The head, looking to +z, with the top of the neck in the middle of the model. `shut`: eyes closed.
 * `flick`: -1 or 1, that ear laid back.
 */
export function giraffeHead({ shut = false, flick = 0 } = {}) {
  const made = mesh([
    nub([0, 0, 0], [0.122, 0.13, 0.122], COAT),
    ball([0, 0.13, 0.09], [0.172, 0.165, 0.215], COAT, { seg: [28, 20] }),
    ball([0, 0.065, 0.29], [0.125, 0.102, 0.15], PALE, { seg: [20, 14] }),
    ...both((s) => nub([0.052 * s, 0.11, 0.428], [0.018, 0.016, 0.012], HOOF)),
    // A small smile, turned up at the corners, and a blush.
    rod([[-0.072, 0.055, 0.415], [-0.035, 0.028, 0.437], [0, 0.02, 0.442], [0.035, 0.028, 0.437], [0.072, 0.055, 0.415]], 0.011, HOOF, 16),
    ...both((s) => nub([0.112 * s, 0.085, 0.335], [0.024, 0.026, 0.03], '#ffab9a')),
    ...both((s) => eye(s, shut)),
    ...both((s) => horn(s)),
    ...both((s) => ear(s, flick === s)),
    paintFlat(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 0.6, 1).translate(0, 0.29, 0.09), PATCH),
  ]);
  made.geometry.scale(HEAD, HEAD, HEAD);
  return made;
}

/** The head at a turn round, 0 to 1, as the park sees it: a quarter looks to +x. */
export const headTurned = (turn, how) => group(at(giraffeHead(how), 0, 0, 0, turn * Math.PI * 2));
