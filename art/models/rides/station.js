/**
 * @file The station of the coaster (docs/rides/coaster.md, "The station"): raised, so that the track comes in above
 * the heads, on a deck that is open underneath. A platform on each side at the floor of the cars, stairs up from
 * the entrance and down to the exit, a gate in front of every row, a gabled roof over all of it and the booth at
 * the front end of the back platform. `e`: trains leave to +x, `w`: to -x. The rails are no part of it: the track
 * draws them. The station of the Moon ferry is the same house with its own gates and a moon under its eaves
 * (moon-ferry.js).
 */
import * as THREE from 'three';
import {
  box, cyl, fenceRun, floor, footPoint, frontPoint, glowing, group, lamp, mesh, nub, paintFlat, rim, rod, role, topPoint,
} from '../../kit/index.js';
import { CAR_GAP } from '../../../src/core/coaster/rules.js';
import { STATION, rowAt } from '../../../src/core/coaster/shape.js';
import { LEFT_OUT } from '../../../src/shared/shape.js';

const { platform, edge, front, back, bay, rail, tread, up, down, steps, gate, eaves } = STATION;
/** The deck ends here along the rail, to both sides. */
const END = 1.97;
/** The posts under the front platform and at the ends of its roof stand back from its edge: stairs and gate pass clear. */
const FRONT_POST = front - 0.2;
const RIDGE = eaves + 0.42;
/** The front of the booth's counter: clear of the front car also where the rails already begin to turn. */
const COUNTER = edge + 0.105;
/** The railing turns in at both ends, this far: a car that already turns as it leaves passes well clear. */
const END_IN = -back + 0.08;
const EAVE_Z = 0.78;

/** A board that is tipped round x, its middle at [x, y, z]. */
const board = (w, thick, deep, tilt, [x, y, z], colour) =>
  paintFlat(new THREE.BoxGeometry(w, thick, deep).rotateX(tilt).translate(x, y, z), colour);

/** The two platforms, what everybody stands on, and the bay at the back one. */
const boards = (dir) => [[-back, -edge], [edge, front]].flatMap(([a, b]) => {
  const mid = (a + b) / 2;
  return [
    box(END * 2, 0.05, b - a, 0.012, role('base'), [0, platform - 0.025, mid]),
    box(END * 2, 0.06, b - a - 0.04, 0.012, role('base', 'dark'), [0, platform - 0.07, mid]),
  ];
}).concat(box(bay.half * 2, 0.05, bay.back - back + 0.02, 0.012, role('base'), [bay.x * dir, platform - 0.026, -(bay.back + back - 0.02) / 2]));

/** What carries the platforms, and the beams under the track. */
function frame() {
  const parts = [];
  const under = platform - 0.09;
  for (const x of [-END + 0.07, -0.65, 0.65, END - 0.07]) {
    for (const z of [-back + 0.07, FRONT_POST]) parts.push(cyl(0.04, 0.05, under, role('post'), [x, under / 2, z], 8));
    // the cross beam under the track, below the spine, and a slanting brace at the back
    parts.push(box(0.09, 0.07, back + front - 0.1, 0.02, role('post'), [x, 1.19, (front - back) / 2]));
  }
  for (const x of [-1.3, 1.3]) {
    for (const s of [-1, 1]) {
      parts.push(rod([[x - 0.62 * s, 0.12, -back + 0.07], [x, 0.76, -back + 0.07], [x + 0.62 * s, 1.38, -back + 0.07]], 0.02, role('post', 'dark')));
    }
  }
  return parts;
}

/** The treads of a flight of stairs from the ground at `from` to the platform at `to`, and what carries them. */
function flight({ from, to }) {
  const parts = [];
  const run = (to - from) / steps;
  for (let i = 0; i < steps; i++) {
    const height = (platform * (i + 1)) / steps;
    parts.push(box(Math.abs(run) + 0.015, 0.045, 0.22, 0.01, role('base'), [from + run * (i + 0.5), height - 0.022, tread]));
  }
  const slope = (y0, z) => slopeOf({ from, to }, y0, z);
  parts.push(rod(slope(-0.03, tread - 0.1), 0.025, role('post', 'dark')), rod(slope(-0.03, tread + 0.09), 0.022, role('post', 'dark')));
  return parts;
}

/** A point of the line up a flight, `y0` over it and `z` across. */
const slopeOf = ({ from, to }, y0, z) => [[from, y0, z], [(from + to) / 2, platform / 2 + y0, z], [to, platform + y0, z]];

/** The hand rail at the outer side of the upper half of a flight: over the heads of those who wait in the yard. */
function handRail({ from, to }) {
  const run = (to - from) / steps;
  const low = steps / 2;
  const over = (i) => [from + run * i, (platform * i) / steps + 0.26, rail];
  const parts = [rod([over(low), over((steps + low) / 2), over(steps)], 0.014, role('trim'))];
  for (let i = low + 1; i <= steps; i += 2) {
    const x = from + run * i;
    const height = (platform * i) / steps;
    parts.push(cyl(0.014, 0.016, 0.28, role('post'), [x, height + 0.13, rail], 6));
  }
  return parts;
}

/** Where the posts of the gates stand, between two cars, in a station whose trains go to +x. */
const POSTS = Array.from({ length: 7 }, (_, i) => rowAt(i, 1) + CAR_GAP / 2);

/** The post of each gate. The bar is a part of its own, so that it can open. */
function gatePosts(dir, posts) {
  return posts.flatMap((post) => {
    const x = post * dir;
    return [
      cyl(0.012, 0.015, gate.height + 0.03, role('post'), [x, platform + (gate.height + 0.03) / 2, gate.at], 6),
      nub([x, platform + gate.height + 0.04, gate.at], [0.022, 0.022, 0.022], role('car1')),
    ];
  });
}

/**
 * A bar from `a` to `b` with `sides` faces, open at its ends, of faces that do not touch. The smaller sizes of a shape take
 * away what bends least, and a thin round post ran to a point there; a loose face keeps its corners.
 */
function looseBar(a, b, half, colour, sides = 4) {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const way = to.clone().sub(from);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize());
  const wide = 2 * half * Math.tan(Math.PI / sides) - 0.002;
  return Array.from({ length: sides }, (_, k) => paintFlat(
    new THREE.PlaneGeometry(wide, way.length()).translate(0, 0, half).rotateY((k * 2 * Math.PI) / sides)
      .applyQuaternion(turn).translate(...from.clone().add(to).multiplyScalar(0.5).toArray()),
    colour,
  ));
}

const railPost = (x, z) => looseBar([x, platform, z], [x, platform + 0.3, z], 0.009, role('post'), 3);

/** The runs of the rail along the back platform, round the bay where the friend of the booth stands. */
function alongBack(dir) {
  const [z, out, x] = [-back + 0.01, -bay.back + 0.01, END - 0.04];
  const [a, b] = [bay.x * dir - bay.half + 0.01, bay.x * dir + bay.half - 0.01];
  return [[[-x, z], [a, z]], [[a, z], [a, out]], [[a, out], [b, out]], [[b, out], [b, z]], [[b, z], [x, z]]];
}

/**
 * A rail at the back of the back platform and round both its ends, a good step short of the track: a car that swings
 * out on its way through met a post at the very edge.
 */
function railing(dir) {
  const parts = [];
  const z = -back + 0.01;
  for (const [[x0, z0], [x1, z1]] of alongBack(dir)) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.32));
    // Where the next run begins stands its first post.
    for (let i = 0; i < n + (x1 === END - 0.04 ? 1 : 0); i++) parts.push(...railPost(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n));
    parts.push(...looseBar([x0, platform + 0.3, z0], [x1, platform + 0.3, z1], 0.014, role('trim')));
  }
  const inner = END_IN;
  for (const x of [-END + 0.04, END - 0.04]) {
    parts.push(...looseBar([x, platform + 0.3, z], [x, platform + 0.3, inner], 0.013, role('trim')));
    parts.push(...railPost(x, inner));
  }
  return parts;
}

/** The railing as a shape holds it: who rides along sees it, a picture of another side draws it as a run of fence. */
function railingRuns(dir) {
  const [z, inner, x] = [-back + 0.01, END_IN, END - 0.04];
  return group(Object.assign(group(mesh(railing(dir))), { userData: { part: LEFT_OUT } }),
    ...alongBack(dir).map(([a, b]) => fenceRun(a, b, platform)), fenceRun([-x, z], [-x, inner], platform), fenceRun([x, z], [x, inner], platform));
}

/** A gabled roof along the rail, in stripes, open at both ends. */
function roof() {
  const parts = [];
  const n = 13;
  const wide = (END * 2 + 0.14) / n;
  const tilt = Math.atan2(RIDGE - eaves, EAVE_Z);
  const long = Math.hypot(RIDGE - eaves, EAVE_Z);
  for (let i = 0; i < n; i++) {
    const x = -END - 0.07 + wide * (i + 0.5);
    const colour = role(i % 2 ? 'roof2' : 'roof1');
    for (const s of [-1, 1]) {
      parts.push(board(wide + 0.004, 0.05, long + 0.04, tilt * s, [x, (RIDGE + eaves) / 2, (EAVE_Z / 2) * s], colour));
      // the scallop that hangs from the eaves
      parts.push(nub([x, eaves - 0.02, (EAVE_Z + 0.005) * s], [wide / 2 - 0.02, 0.075, 0.025], colour));
    }
  }
  parts.push(rod([[-END - 0.08, RIDGE + 0.02, 0], [0, RIDGE + 0.02, 0], [END + 0.08, RIDGE + 0.02, 0]], 0.04, role('trim')));
  for (const x of [-END - 0.08, END + 0.08]) parts.push(nub([x, RIDGE + 0.02, 0], [0.065, 0.065, 0.065], role('trim')));
  // the posts: at the back they stand along the platform, at the front only at the two ends, out of everybody's way.
  // Those stand out at the corners above the platform: a car that swings out as it leaves met one, and as it comes
  // back in the eyes of who rides along met the other.
  const hang = eaves + 0.02;
  const post = (x, z) => cyl(0.028, 0.034, hang - platform, role('post'), [x, (hang + platform) / 2, z], 8);
  for (const x of [-END + 0.02, -0.65, 0.65, END - 0.02]) parts.push(post(x, -back + 0.03));
  for (const x of [-END + 0.02, END - 0.02]) {
    parts.push(post(x, front - 0.02), cyl(0.04, 0.05, platform, role('post'), [x, platform / 2, FRONT_POST], 8));
  }
  for (const x of [-1.3, 0, 1.3]) parts.push(nub([x, eaves + 0.06, 0.56], [0.05, 0.055, 0.05], glowing('#ffe08a')));
  return parts;
}

/** The booth of the friend: a counter with a sign, at the end where the trains go. */
function booth(dir) {
  const x = bay.x * dir;
  return [
    box(0.42, 0.24, 0.05, 0.015, role('car1'), [x, platform + 0.12, -COUNTER]),
    box(0.46, 0.035, 0.1, 0.012, role('base'), [x, platform + 0.255, -COUNTER - 0.01]),
    ...[-1, 1].map((s) => box(0.05, 0.24, 0.32, 0.012, role('car1', 'dark'), [x + 0.19 * s, platform + 0.12, -COUNTER - 0.16])),
    nub([x, platform + 0.14, -COUNTER + 0.032], [0.06, 0.06, 0.015], role('trim')),
  ];
}

/**
 * The house of a station. `posts`: where the gates hang (`POSTS`); `more`: what else is built on it.
 * @param {1|-1} dir @param {boolean} [shape] as who rides along sees it @param {{ posts?: number[], more?: any[] }} [own]
 */
export function station(dir, shape = false, { posts = POSTS, more = [] } = {}) {
  const decking = floor(mesh([...boards(dir), ...flight({ from: up.ground, to: up.top }), ...flight({ from: down.ground, to: down.top })]));
  const built = mesh([
    ...frame(),
    ...handRail({ from: up.ground, to: up.top }),
    ...handRail({ from: down.ground, to: down.top }),
    ...gatePosts(dir, posts),
    ...(shape ? [] : railing(dir)),
    ...roof(),
    ...booth(dir),
    ...more,
  ]);
  const edges = (z) => [-END, -END / 2, 0, END / 2, END].map((x) => [x, eaves - 0.06, z]);
  return group(
    decking,
    built,
    ...(shape ? [railingRuns(dir)] : []),
    rim(edges(EAVE_Z)),
    rim(edges(-EAVE_Z)),
    topPoint(-END - 0.08, RIDGE + 0.09, 0),
    topPoint(END + 0.08, RIDGE + 0.09, 0),
    frontPoint(0, eaves - 0.12, EAVE_Z + 0.02),
    footPoint(-0.65, FRONT_POST),
    footPoint(0.65, -back + 0.07),
    lamp(-1.0, eaves - 0.1, 0.2, 1.3),
    lamp(1.0, eaves - 0.1, 0.2, 1.3),
  );
}

/** The bar of a gate, from the post where it turns towards +x. It lifts while the train stands. */
export const bar = (long = gate.long) => mesh([
  box(long, 0.022, 0.016, 0.007, role('car1'), [long / 2, 0, 0]),
  box(long - 0.05, 0.016, 0.012, 0.005, role('roof2'), [long / 2, -0.065, 0]),
  ...[long / 3, long * 2 / 3, long - 0.03].map((x) => box(0.016, 0.07, 0.012, 0.005, role('roof2'), [x, -0.033, 0])),
]);

export default [
  {
    name: 'coaster',
    ride: { big: 4, cap: [5300] },
    set: 'coaster',
    casts: true,
    frames: { e: () => station(1), w: () => station(-1) },
    // Both ways round in 3D too: the booth, the gates and the posts stand by the way the trains go.
    shapes: { e: () => station(1, true), w: () => station(-1, true) },
  },
  { name: 'coaster-gate', set: 'coaster', outline: false, live: true, ride: { keep: 60 }, frames: {}, shapes: { e: () => bar() } },
];
