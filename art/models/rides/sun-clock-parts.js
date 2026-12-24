/**
 * @file What moves of the Sun Clock (docs/rides/sun-clock.md), each drawn live from its shape: a pine-cone cabin, a
 * piece of its cable, the little gate that folds up, the hand, the pendulum, a door of the balcony and the little bird.
 * All have few triangles.
 */
import * as THREE from 'three';
import { INK, group, mesh, paintFlat, role } from '../../kit/index.js';
import { blade, block, pea, stick } from './hours/low.js';
import { BENCH, CABIN, DOORS, PENDULUM, PIECE } from '../../../src/render/rides/sun-clock-shape.js';

const TAU = Math.PI * 2;
const SCALE = '#a8744d';
const LIGHT = '#c08a55';
const WOOD = '#c98a52';
const CREAM = '#fff6da';
const HAND = '#8e1b1b';

/** A round slab, few sides. */
const disc = (r, h, colour, y, n = 14) => paintFlat(new THREE.CylinderGeometry(r, r, h, n).translate(0, y, 0), colour);
const pointed = (r, h, colour, y, n = 12) => paintFlat(new THREE.ConeGeometry(r, h, n).translate(0, y, 0), colour);

/** The diagonals that have a post: not the one towards who looks, so that no post stands before a face. */
const POSTS = [3, 5, 7];

/** A scale of a pine cone, a pointed diamond of 8 triangles. */
const scale = (size, i) => pea([0, 0, 0], [size, size * 1.15, size * 0.4], i % 2 ? LIGHT : SCALE, 0);

/** A ring of scales round at `r` and `y`, each leaning by `lean`: with the top inward below 0. */
const scales = (n, r, y, size, lean, turned = 0) => Array.from({ length: n }, (_, i) =>
  scale(size, i).rotateX(lean).translate(0, y, r).rotateY(((i + turned) / n) * TAU));

/** A closed shell turned round the middle through [radius, height] from below to above. */
const shell = (profile, colour) => paintFlat(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 8), colour);

/**
 * A cabin, a pine cone on its cable: a closed cap of scales, widest at its rim and pointed at the top, a round bowl of
 * scales below the floor that narrows to a tip, and between them open all round, but for three thin posts. Two benches
 * to walk over stand on the floor, which is at height 0.
 */
function cabin() {
  const posts = POSTS.map((i) => {
    const [s, c] = [Math.sin((i / 8) * TAU), Math.cos((i / 8) * TAU)];
    return stick([[s * CABIN.post, 0, c * CABIN.post], [s * CABIN.post, CABIN.posts, c * CABIN.post]], 0.024, role('trim'), 1);
  });
  const B = CABIN.posts;
  return mesh([
    disc(CABIN.floor, 0.05, WOOD, -0.025, 10),
    ...[-1, 1].map((s) => block(BENCH.width, BENCH.height, BENCH.depth, LIGHT, [s * BENCH.aside, BENCH.height / 2, 0])),
    ...posts,
    // the bowl below the floor
    shell([[0, -CABIN.deep], [0.3, -0.22], [0.55, -0.08], [CABIN.rim, -0.01], [CABIN.floor, 0]], SCALE),
    ...scales(10, CABIN.rim - 0.02, -0.06, 0.08, 0.7),
    ...scales(6, 0.38, -0.17, 0.085, 1.1, 0.5),
    // the cap above the opening, and its underside
    paintFlat(new THREE.CircleGeometry(0.6, 8).rotateX(Math.PI / 2).translate(0, B, 0), SCALE),
    shell([[0.6, B - 0.01], [0.57, B + 0.17], [0.4, B + 0.38], [0, CABIN.top]], SCALE),
    ...scales(8, 0.56, B + 0.06, 0.12, -0.25),
    ...scales(6, 0.46, B + 0.28, 0.12, -0.65, 0.5),
    ...scales(5, 0.26, B + 0.46, 0.1, -0.9),
    pea([0, CABIN.top, 0], [0.06, 0.07, 0.06], '#fff3b0', 0),
  ]);
}

/** A piece of cable, up from its own place: two thin strips crossed, seen from every side, 8 triangles. */
const rope = () => mesh([[0.018, 0], [0, 0.018]].map(([x, z]) => blade([[-x, 0, -z], [x, 0, z], [x, PIECE, z], [-x, PIECE, -z]], INK)));

/** The little gate of a cabin: a low rail on its hinge, which is the edge of the floor. Its posts point up. */
const flap = () => mesh([
  block(0.035, 0.04, 0.42, role('trim'), [0, 0.17, 0]),
  block(0.03, 0.17, 0.03, role('trim'), [0, 0.085, -0.19]),
  block(0.03, 0.17, 0.03, role('trim'), [0, 0.085, 0.19]),
]);

/** The hand of the dial, on its own middle, pointing up: thick and dark red with a pointed end, to be read from far. */
const hand = () => mesh([
  block(0.1, 0.42, 0.04, HAND, [0, 0.14, 0]),
  blade([[-0.11, 0.33, 0.02], [0, 0.52, 0.02], [0.11, 0.33, 0.02]], HAND),
  pea([0, 0, 0.03], [0.09, 0.09, 0.04], HAND),
]);

/** The pendulum, hanging from its hinge: a rod and a disc with a friendly face. */
const pendulum = () => mesh([
  stick([[0, 0, 0], [0, -PENDULUM.length, 0]], 0.028, '#ffd23e', 1),
  paintFlat(new THREE.CylinderGeometry(0.3, 0.3, 0.09, 12).rotateX(Math.PI / 2).translate(0, -PENDULUM.length, 0), '#ffc53d'),
  pea([0, -PENDULUM.length, 0.04], [0.2, 0.2, 0.04], CREAM),
  ...[-1, 1].flatMap((s) => [
    pea([0.07 * s, -PENDULUM.length + 0.04, 0.09], [0.026, 0.036, 0.018], INK, 0),
    pea([0.12 * s, -PENDULUM.length - 0.045, 0.08], [0.036, 0.022, 0.016], '#ff9dbb', 0),
  ]),
  stick([[-0.05, -PENDULUM.length - 0.06, 0.085], [0, -PENDULUM.length - 0.085, 0.09], [0.05, -PENDULUM.length - 0.06, 0.085]], 0.012, INK, 2),
]);

/** A door of the balcony on its hinge at the origin, reaching to `s` (+1 to the right, -1 to the left). */
const door = (s) => mesh([
  block(DOORS.width, DOORS.height - 0.02, 0.04, role('leaf'), [(s * DOORS.width) / 2, DOORS.height / 2, 0]),
  block(DOORS.width - 0.1, 0.05, 0.012, role('leaf', 'dark'), [(s * DOORS.width) / 2, DOORS.height * 0.72, 0.025]),
  block(DOORS.width - 0.1, 0.05, 0.012, role('leaf', 'dark'), [(s * DOORS.width) / 2, DOORS.height * 0.28, 0.025]),
  pea([s * (DOORS.width - 0.08), DOORS.height * 0.5, 0.035], [0.035, 0.035, 0.025], '#ffd23e', 0),
]);

/** The little bird of the window, its body and its two wings, looking to the front. */
const birdBody = () => mesh([
  pea([0, 0, 0], [0.11, 0.11, 0.14], '#5fc4ee'),
  pea([0, 0.11, 0.07], [0.09, 0.085, 0.085], '#5fc4ee'),
  pea([0, -0.03, 0.08], [0.075, 0.075, 0.07], '#fff8ea'),
  ...[-1, 1].map((s) => pea([0.05 * s, 0.13, 0.14], [0.018, 0.022, 0.012], INK, 0)),
  pointed(0.032, 0.08, '#ff9c3a', 0, 6).rotateX(Math.PI / 2).translate(0, 0.09, 0.18),
  pea([0, 0.03, -0.15], [0.05, 0.02, 0.09], '#3f9fd0', 0),
]);
const birdWing = (s) => mesh([pea([s * 0.08, 0, -0.01], [0.085, 0.02, 0.065], '#3f9fd0')]);

const live = (name, make, keep = 0) => ({ name, set: 'meadow', live: true, outline: false, ride: { big: 3, keep }, frames: {}, shapes: make });
const one = (make) => ({ e: () => group(make()) });

export default [
  live('sun-clock-cabin', one(cabin), 560),
  live('sun-clock-rope', one(rope)),
  live('sun-clock-flap', one(flap)),
  live('sun-clock-hand', one(hand)),
  live('sun-clock-pendulum', one(pendulum)),
  live('sun-clock-door', { left: () => group(door(1)), right: () => group(door(-1)) }),
  live('sun-clock-bird', { body: () => group(birdBody()), wingL: () => group(birdWing(1)), wingR: () => group(birdWing(-1)) }),
];
