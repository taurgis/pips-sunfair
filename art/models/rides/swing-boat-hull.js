/**
 * @file The boat of the swing boat (docs/rides/swing-boat.md), with the two rods that it hangs from: a rowing boat
 * with a painted wave, a sea horse at the bow and its tail at the stern (./swing-boat-ends.js), five benches with a
 * bar over the lap, and lamps under its rim. Its own point is the axle, about which it swings. It is drawn live, so it
 * is made of flat faces, and all of them are kept.
 */
import { glowing, group, mesh, role, seat } from '../../kit/index.js';
import {
  ASIDE, AXLE, benchY, BOAT, facing, halfAt, keelY, rimY, ROD, ROWS, sideOf,
} from '../../../src/render/rides/swing-boat.js';
import { barOf, facesOf, gemOf } from './faces.js';
import { ends } from './swing-boat-ends.js';

const WALL = 0.025;
/** The metal of the rods and the bars. */
const IRON = '#415263';
const BULB = glowing('#ffe06b');
/** Where the hull is cut along, closest at the ends. */
const CUTS = [-1.15, -1.1, -0.86, -0.6, -0.3, 0, 0.3, 0.6, 0.86, 1.1, 1.15];
const RIM = 0.04;

/** The cross-section at `x`, on the side `s`: keel, belly and rim, `inset` inwards. [x, height, y] from the axle. */
function section(x, s, inset = 0) {
  const half = halfAt(x) - inset;
  const keel = keelY(x) + inset;
  const rim = rimY(x);
  return [
    [x, keel - AXLE, s * Math.min(0.28, half * 0.74)],
    [x, keel + (rim - keel) * 0.25 - AXLE, s * half],
    [x, rim - AXLE, s * half],
  ];
}

function hull() {
  const outer = [], inner = [], rim = [], keel = [], floor = [];
  for (let i = 0; i + 1 < CUTS.length; i++) {
    const [a, b] = [CUTS[i], CUTS[i + 1]];
    for (const s of [-1, 1]) {
      const [p, q] = [section(a, s), section(b, s)];
      const [u, v] = [section(a, s, WALL), section(b, s, WALL)];
      for (let j = 0; j < 2; j++) {
        outer.push([[p[j], q[j], q[j + 1], p[j + 1]], [0, -0.3, s]]);
        inner.push([[u[j], v[j], v[j + 1], u[j + 1]], [0, 0.3, -s]]);
      }
      rim.push([[p[2], q[2], v[2], u[2]], [0, 1, 0]]);
    }
    keel.push([[section(a, -1)[0], section(b, -1)[0], section(b, 1)[0], section(a, 1)[0]], [0, -1, 0]]);
    floor.push([[section(a, -1, WALL)[0], section(b, -1, WALL)[0], section(b, 1, WALL)[0], section(a, 1, WALL)[0]], [0, 1, 0]]);
  }
  for (const end of [-1, 1]) {
    const x = end * BOAT.reach;
    const corners = [...section(x, -1), ...section(x, 1).reverse()];
    outer.push([corners, [end, 0, 0]]);
    inner.push([[...corners].reverse(), [-end, 0, 0]]);
  }
  return [
    facesOf(outer, role('roof1')), facesOf(inner, role('roof1', 'dark')), facesOf(rim, role('trim')),
    facesOf(keel, role('roof1', 'dark')), facesOf(floor, role('base')),
  ];
}

/** A wave painted along both sides, just outside the planks, halfway up. The lamps are under the rim, out of the way. */
function wave() {
  const faces = [];
  const n = 18;
  for (const s of [-1, 1]) {
    const at = (i, up) => {
      const x = -0.99 + (1.98 * i) / n;
      const [, belly, top] = section(x, s);
      const mid = belly[1] + (top[1] - belly[1]) * 0.28 + (i % 2 ? 0.035 : -0.015);
      return [x, mid + up, s * (halfAt(x) + 0.008)];
    };
    for (let i = 0; i < n; i++) faces.push([[at(i, -0.025), at(i + 1, -0.025), at(i + 1, 0.025), at(i, 0.025)], [0, 0, s]]);
  }
  return facesOf(faces, role('roof2'));
}

/** A bench across the boat for two, its plank, and the bar in front of the lap. */
function bench(x, row) {
  const way = Math.sin(facing(row) * Math.PI * 2);
  const top = benchY(x) - AXLE;
  const [back, front] = [x - way * 0.13, x + way * 0.08];
  const z = halfAt(x) - WALL - 0.004;
  const low = keelY(x) + WALL - AXLE;
  const quad = (a, b, c, d, out) => [[a, b, c, d], out];
  const plank = [
    quad([back, top, -z], [front, top, -z], [front, top, z], [back, top, z], [0, 1, 0]),
    quad([front, top, -z], [front, top - 0.05, -z], [front, top - 0.05, z], [front, top, z], [way, 0, 0]),
    quad([back, top, -z], [back, top - 0.05, -z], [back, top - 0.05, z], [back, top, z], [-way, 0, 0]),
  ];
  const middle = x - way * 0.04;
  const stand = [-1, 1].map((s) => quad([middle, top - 0.05, -z * 0.6], [middle, low, -z * 0.6], [middle, low, z * 0.6],
    [middle, top - 0.05, z * 0.6], [s, 0, 0]));
  const bar = x + way * 0.21;
  const high = top + 0.14;
  const span = halfAt(bar) - WALL - 0.004;
  return [
    facesOf(plank, role('base')), facesOf(stand, role('base', 'dark')),
    barOf([bar, high, -span - 0.01], [bar, high, span + 0.01], 0.015, 4, role('post')),
  ];
}

function lamps() {
  return [-0.99, -0.72, -0.36, 0, 0.36, 0.72, 0.99].flatMap((x) => [-1, 1].map((s) => gemOf([x, rimY(x) - AXLE - 0.04, s * (halfAt(x) + 0.014)], 0.026, BULB)));
}

function rods() {
  const hub = [-0.035, 0.035].map((y) => gemOf([0, 0, y], 0.1, role('trim')));
  return [
    ...[-1, 1].flatMap((s) => {
      const low = [s * ROD.x, ROD.height - AXLE, 0];
      return [barOf([0, 0, 0], low, ROD.r, 4, IRON), gemOf(low, 0.04, IRON)];
    }),
    ...hub,
  ];
}

function boat() {
  const body = mesh([...hull(), wave(), ...ends(), ...ROWS.flatMap(bench), ...lamps(), ...rods()]);
  const seats = ROWS.flatMap((x, row) => [0, 1].map((k) => seat(x, benchY(x) - AXLE, ASIDE * sideOf(k), facing(row))));
  return group(body, ...seats);
}

export default {
  name: 'swing-boat-hull',
  set: 'swing-boat',
  live: true,
  outline: false,
  ride: { keep: 1000 },
  frames: {},
  shapes: { e: boat },
};
