/**
 * @file What the stalls share: the measures that keep a friend and a visitor apart, the little gate that lets the
 * friend through the counter, curved walls, shutters, scalloped edges and lamps.
 *
 * A stall model stands in the middle of its tile and looks at +z. The day (core/day/stalls.js) puts the friend at
 * z = 0.25 and whoever buys at z = 0.75, so the counter is between 0.38 and 0.50, at most 0.30 high, and the friend
 * walks in through the gate in its middle (docs/rides/stalls.md). Nothing at the height of a body passes z = 0.52.
 */
import * as THREE from 'three';
import { LEFT_OUT, LIT } from '../../../src/shared/shape.js';
import { ball, box, cyl, group, mesh, nub, glowing, paintFlat } from '../../kit/index.js';

/** The top of a counter. */
export const COUNTER = 0.3;
/** Half the width of the gate in the counter. */
export const GATE = 0.17;
/** Where the front of a counter stands. */
export const FRONT = 0.46;

/** Every triangle a second time the other way round, so that a thin surface shows from both sides. */
export function bothFaces(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const names = Object.keys(g.attributes);
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const { array, itemSize } = g.attributes[name];
    const twice = new array.constructor(array.length * 2);
    twice.set(array);
    for (let i = 0; i < array.length; i += itemSize * 3) {
      for (let k = 0; k < itemSize; k++) {
        const flip = name === 'normal' ? -1 : 1;
        twice[array.length + i + k] = array[i + k] * flip;
        twice[array.length + i + itemSize + k] = array[i + itemSize * 2 + k] * flip;
        twice[array.length + i + itemSize * 2 + k] = array[i + itemSize + k] * flip;
      }
    }
    out.setAttribute(name, new THREE.BufferAttribute(twice, itemSize));
  }
  return out;
}

/** Flat faces instead of rounded ones, as a roof of boards has them. */
export function facets(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.computeVertexNormals();
  return g;
}

/**
 * A solid piece of a ring from angle `a0` to `a1` (turns from +z towards +x), between radius `inner` and `outer`,
 * from height `y` up by `h`.
 */
export function arc(inner, outer, a0, a1, y, h, colour) {
  const shape = new THREE.Shape();
  const n = Math.max(2, Math.ceil((a1 - a0) * 40));
  const at = (r, a) => [Math.sin(a * Math.PI * 2) * r, -Math.cos(a * Math.PI * 2) * r];
  shape.moveTo(...at(outer, a0));
  for (let i = 1; i <= n; i++) shape.lineTo(...at(outer, a0 + ((a1 - a0) * i) / n));
  for (let i = n; i >= 0; i--) shape.lineTo(...at(inner, a0 + ((a1 - a0) * i) / n));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2).translate(0, y, 0);
  return paintFlat(g, colour);
}

/** Half round flaps along a ring, hanging down from height `y`: `colours` take turns. */
export function scallops(radius, y, n, colours, a0 = 0, a1 = 1) {
  return Array.from({ length: n }, (_, i) => {
    const a = (a0 + ((i + 0.5) * (a1 - a0)) / n) * Math.PI * 2;
    const width = (Math.PI * radius * (a1 - a0)) / n;
    return ball([Math.sin(a) * radius, y, Math.cos(a) * radius], [width * 1.04, 0.065, 0.022], colours[i % colours.length], {
      rot: [0, a, 0],
    });
  });
}

/** Half round flaps along a straight edge from [x0, z0] to [x1, z1]. */
export function flaps([x0, z0], [x1, z1], y, n, colours) {
  const along = Math.atan2(z0 - z1, x1 - x0);
  const width = Math.hypot(x1 - x0, z1 - z0) / n / 2;
  return Array.from({ length: n }, (_, i) => {
    const s = (i + 0.5) / n;
    return ball([x0 + (x1 - x0) * s, y, z0 + (z1 - z0) * s], [width * 1.08, 0.065, 0.022], colours[i % colours.length], {
      rot: [0, along, 0],
    });
  });
}

/**
 * The little gate in the middle of a counter, `open` 0 shut to 1 wide open. It turns on a post at its left and goes
 * inwards, so that it never comes near whoever stands in front.
 */
export function gate(open, panel, top) {
  const leaf = group(
    mesh([
      box(GATE * 2 - 0.02, 0.22, 0.03, 0.01, panel, [GATE - 0.01, 0.15, 0]),
      box(GATE * 2 - 0.02, 0.028, 0.06, 0.01, top, [GATE - 0.01, COUNTER - 0.016, 0]),
      nub([GATE * 2 - 0.07, 0.2, 0.022], [0.016, 0.016, 0.012], '#ffd23e'),
    ]),
  );
  leaf.position.set(-GATE + 0.01, 0, FRONT - 0.02);
  leaf.rotation.y = (Math.PI / 2) * open;
  return leaf;
}

/** A roll-down shutter across the front, `down` 0 to 1 of the way from `top` to the counter. */
export function shutter(down, top, half, z, colour, line) {
  const h = (top - COUNTER) * down;
  const slats = Math.max(1, Math.round(h / 0.11));
  return mesh([
    box(half * 2, h, 0.02, 0.006, colour, [0, top - h / 2, z]),
    ...Array.from({ length: slats }, (_, i) => box(half * 2 + 0.004, 0.014, 0.026, 0.004, line, [0, top - ((i + 1) * h) / slats + 0.01, z])),
    box(0.07, 0.03, 0.035, 0.008, '#ffd23e', [0, top - h + 0.03, z + 0.006]),
  ]);
}

/** A small glowing bulb on a short cord. */
export const bulb = (x, y, z) => [
  cyl(0.006, 0.006, 0.05, '#5b7a8c', [x, y + 0.045, z], 5),
  nub([x, y, z], [0.028, 0.034, 0.028], glowing('#ffe08a')),
];

/** The bulbs of a stall as one mesh. The light that they give is a model of its own (stall-light.js). */
export const lights = (bulbs) => mesh(bulbs.flatMap(([x, y, z]) => bulb(x, y, z)));

/** A wooden crate, with slats. */
export const crate = (x, z, y = 0, size = 0.14) => [
  box(size, size * 0.8, size, 0.012, '#c78d5c', [x, y + size * 0.4, z]),
  box(size + 0.012, size * 0.12, size + 0.012, 0.004, '#8a5a34', [x, y + size * 0.62, z]),
  box(size + 0.012, size * 0.12, size + 0.012, 0.004, '#8a5a34', [x, y + size * 0.18, z]),
];

/** A board on a post with a large picture, for who cannot read yet: `picture` is made of shapes round [0, 0, 0]. */
export function board(x, y, z, picture, frame) {
  const g = group(mesh([box(0.15, 0.2, 0.02, 0.008, frame, [0, 0, -0.012]), box(0.12, 0.17, 0.02, 0.006, '#fffaf0', [0, 0, -0.004])]), picture);
  g.position.set(x, y, z);
  return g;
}

/**
 * The pictures of a food stall: `e` as it stands open, then its parts, which are put over it: the gate (`gate0` shut to
 * `gate2`), the shutter half and full down (`shut1`, `shut2`), the lamps (`lit`) and what moves (`move0` on). The ride
 * sees it with the gate shut and the lamps on.
 */
export function stallModel({ name, still, gateOf, shutterOf, lit, moving, count, ride }) {
  const frames = {
    e: still,
    gate0: () => group(gateOf(0)),
    gate1: () => group(gateOf(0.5)),
    gate2: () => group(gateOf(1)),
    shut1: () => group(shutterOf(0.5)),
    shut2: () => group(shutterOf(1)),
    lit,
    ...Object.fromEntries(Array.from({ length: count }, (_, k) => [`move${k}`, () => moving(k / count)])),
  };
  // The shape holds all of it for who sits on a ride and sees it. A picture made from it takes the lamps apart and leaves
  // out what moves (shared/shape.js).
  const marked = (part, made) => Object.assign(group(made), { userData: { part } });
  const shapes = { e: () => group(still(), marked(LEFT_OUT, gateOf(0)), marked(LIT, lit()), marked(LEFT_OUT, moving(0))) };
  // From another side each part is printed from a shape of its own, but for the lamps, which are in the shape of `e`.
  const turned = Object.keys(frames).filter((frame) => frame !== 'e' && frame !== 'lit');
  return { name, set: 'common', frames, shapes, turned, ...(ride ? { ride } : {}) };
}
