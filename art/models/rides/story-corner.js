/**
 * @file The story corner (docs/rides/story-corner.md): what stands still. The boards with a low fence before them, two
 * lamps at their foot, the painted board behind with its curtains and valance, and the fence round the lot.
 *
 * The painted board is a cut-away: it is made of faces that look to the front only, and the painter draws no face from
 * behind. So from the two sides where it would hide the stage it is not there, and only its two posts and the low
 * skirt along the back stand.
 */
import * as THREE from 'three';
import {
  ball, box, cone, cyl, floor, footPoint, frontPoint, glowing, group, mesh, postPoint, rim, rod, role, topPoint,
} from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';
import { CUT_PART } from '../../../src/shared/shape.js';
import { RIDES } from '../../../src/shared/catalog/rides/index.js';
import { lotOf } from '../../../src/render/rides/form.js';
import { BOARD, RAIL, STAGE } from '../../../src/render/rides/story-corner-stage.js';
import { gate, run } from './form.js';
import { faceOf } from './story-corner-flat.js';

const spec = RIDES['story-corner'];
const { half, deep, floor: up } = STAGE;

/** The painted board: a frame, the sky, two hills, a curtain at each side and a scalloped valance along its top. */
function board() {
  const top = up + BOARD.top;
  const outline = (inset) => {
    const w = half - 0.02 - inset;
    const h = top - inset;
    const cut = 0.34;
    return [[-w, up], [w, up], [w, h - cut], [w - cut, h], [-w + cut, h], [-w, h - cut]];
  };
  const hill = (cx, r, colour, z) => faceOf(Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI;
    return [cx + Math.cos(a) * r, up + 0.02 + Math.sin(a) * r * 0.82];
  }), z, colour);
  const curtain = (s) => {
    const x = (d) => s * (half - 0.08 - d);
    return faceOf([[x(0), up], [x(0.2), up], [x(0.14), up + 0.5], [x(0.07), up + 0.62], [x(0.2), up + 0.82], [x(0.34), top - 0.12], [x(0), top - 0.34]],
      BOARD.y + 0.03, role('roof1'));
  };
  const scallops = Array.from({ length: 8 }, (_, i) => {
    const w = (2 * (half - 0.4)) / 8;
    const cx = -half + 0.4 + w * (i + 0.5);
    const hang = Array.from({ length: 7 }, (__, k) => {
      const a = (k / 6) * Math.PI;
      return [cx + Math.cos(a) * w * 0.5, top - 0.16 - Math.sin(a) * 0.1];
    });
    return faceOf([[cx - w * 0.5, top - 0.05], ...hang.reverse(), [cx + w * 0.5, top - 0.05]], BOARD.y + 0.036, role(i % 2 ? 'roof2' : 'roof1'));
  });
  return [
    faceOf(outline(0), BOARD.y, role('trim', 'dark')),
    faceOf(outline(0.07), BOARD.y + 0.008, '#9fdcf5'),
    hill(-0.85, 0.62, '#8cc56b', BOARD.y + 0.016),
    hill(1.0, 0.5, '#9bd07a', BOARD.y + 0.022),
    hill(0.2, 0.78, '#79b85c', BOARD.y + 0.019),
    curtain(-1), curtain(1),
    ...scallops,
  ];
}

/** What carries the board, seen from all sides: two posts with a knob, and a low skirt along the back of the stage. */
function carry() {
  const top = up + BOARD.top - 0.3;
  return [
    ...[-1, 1].flatMap((s) => [
      cyl(0.03, 0.036, top, role('post'), [s * (half - 0.01), top / 2, BOARD.y - 0.02], 8),
      ball([s * (half - 0.01), top + 0.03, BOARD.y - 0.02], [0.048, 0.048, 0.048], role('trim'), { seg: [8, 6] }),
    ]),
    ...Array.from({ length: 14 }, (_, i) => box((half * 2) / 14 - 0.012, 0.2, 0.03, 0.008, role(i % 2 ? 'base' : 'car2'),
      [-half + ((i + 0.5) * half * 2) / 14, 0.1, BOARD.y - 0.02])),
  ];
}

function boards() {
  return [
    box(half * 2, up - 0.008, deep * 2, 0.02, role('base', 'dark'), [0, (up - 0.008) / 2, 0]),
    ...Array.from({ length: 10 }, (_, i) => box(half * 2 - 0.02, 0.01, (deep * 2) / 10 - 0.012, 0.004, role('base'),
      [0, up - 0.004, -deep + ((i + 0.5) * deep * 2) / 10])),
  ];
}

/** Two lamps at the foot of the stage. */
const lamps = () => [-1, 1].flatMap((s) => {
  const x = s * (half + 0.08);
  const z = deep + 0.02;
  return [
    cyl(0.022, 0.028, 0.34, role('post'), [x, 0.17, z], 8),
    paintFlat(new THREE.SphereGeometry(0.058, 8, 6).translate(x, 0.39, z), glowing('#ffe48a')),
    cone(0.085, 0.065, role('roof2'), [x, 0.475, z], 8),
  ];
});

/** The fence round the lot, open at the front at the two gates, and the low one before the stage. */
function fences() {
  const { left, right, back, front, door, exit } = lotOf(spec);
  const cut = (x) => Math.max(left, Math.min(right, x));
  return group(
    run([left, back], [right, back]),
    run([right, back], [right, front]),
    run([left, back], [left, front]),
    run([cut(exit[0] + 0.2), front], [cut(door[0] - 0.2), front]),
    run([-half + 0.05, RAIL], [half - 0.05, RAIL]),
    gate(door, front, 'in'),
    gate(exit, front, 'out'),
  );
}

/** Points for a theme: along the top of the board, on its posts and at the feet. */
function points() {
  const top = up + BOARD.top;
  const z = BOARD.y + 0.05;
  return group(
    rim([[-half + 0.1, top - 0.3, z, 0], [-half + 0.45, top, z, 0], [0, top, z, 0], [half - 0.45, top, z, 0], [half - 0.1, top - 0.3, z, 0]]),
    topPoint(0, top + 0.02, BOARD.y, 0.3),
    frontPoint(0, top - 0.12, z),
    postPoint(half - 0.01, top - 0.6, BOARD.y),
    postPoint(-half + 0.01, top - 0.6, BOARD.y),
    footPoint(half - 0.1, deep),
    footPoint(-half + 0.1, deep),
  );
}

/** The painted board as a part of its own, which throws no shadow where it is not seen. */
function cloth() {
  const made = mesh(board());
  made.userData.part = CUT_PART;
  return made;
}

function still() {
  return group(
    floor(mesh(boards())),
    cloth(),
    mesh([...carry(), ...lamps(), rod([[-half, 0.02, deep], [0, 0.02, deep], [half, 0.02, deep]], 0.012, role('trim'), 4)]),
    fences(),
    points(),
  );
}

export default { name: 'story-corner', set: 'story-corner', casts: true, ride: { big: 3 }, frames: { e: still } };
