/**
 * @file What makes the hill after the station of the Moon ferry a boathouse of moles (docs/rides/moon-ferry.md):
 * round windows with light in them, a row of small boots and a mole with a nightcap at the way out, fireflies, and
 * at the top of the lift the moon, which opens an eye when the boat comes in the evening. The windows and boots are
 * triangles laid with the hill (tunnel.js); what glows or stirs is a picture of its own.
 */
import { frameAt } from './frame.js';
import { add } from './ribbon.js';

/** The hill of the boathouse: smaller than that of a tunnel, as wide as the station's lot can bear. */
export const BOATHOUSE = Object.freeze({ wide: 1.3, high: 3.45, inner: 0.78, foot: 0.24, room: 1.38 });

const PANE = '#ffd76a';
const WOOD = '#9a5b34';
const WOOD_INK = '#5d3419';
const BOOTS = ['#d9574c', '#3f7fc4', '#f0b429'];
const SOLE = '#525d73';
/** Windows: [share of the hill's length from the station, across -1 to 1]. */
const WINDOWS = [[0.34, -0.62], [0.66, -0.55], [0.4, 0.62], [0.72, 0.6]];

const panes = (shape) => WINDOWS.map(([share, u]) => [shape.from + (shape.to - shape.from) * share, u]);

/** The windows and the boots, in the piece of rails that holds the middle of the hill. */
export function house(brush, shape) {
  for (const [s, u] of panes(shape)) {
    const side = Math.sign(u);
    const ring = Array.from({ length: 11 }, (_, i) => {
      const w = i / 10 * Math.PI * 2;
      return shape.at(s + Math.cos(w) * 0.2, u + Math.sin(w) * 0.11 * side, 0.05);
    });
    for (let i = 0; i < 10; i++) brush.face(shape.at(s, u, 0.07), ring[i], ring[i + 1], shape.at(s, u, 0.07), PANE, [0, 1, 0]);
    brush.rod(ring, 0.035, WOOD, WOOD_INK, [0, 1, 0], true);
    brush.rod([shape.at(s - 0.2, u, 0.09), shape.at(s + 0.2, u, 0.09)], 0.016, WOOD, null, [0, 1, 0], true);
    brush.rod([shape.at(s, u - 0.11, 0.09), shape.at(s, u + 0.11, 0.09)], 0.016, WOOD, null, [0, 1, 0], true);
  }
  // a row of small boots at the way out, one pair beside the other
  const f = frameAt(shape.line, shape.to);
  for (let k = 0; k < BOOTS.length; k++) {
    for (const pair of [0, 0.075]) {
      const foot = add(add([f.p[0], 0.02, f.p[2]], f.flat, shape.inner + 0.2 + k * 0.2 + pair), f.along, 0.55);
      foot[1] = 0.02;
      const toe = add(foot, f.along, 0.09);
      toe[1] = 0.055;
      brush.rod([add(foot, [0, 0.02, 0]), add(foot, [0, 0.17, 0])], 0.03, BOOTS[k], SOLE);
      brush.rod([add(foot, [0, 0.035, 0]), toe], 0.032, BOOTS[k], SOLE, [0, 1, 0], true);
    }
  }
}

/** Where the lights in the windows are, for their glow on the hill in the evening. */
export const windowLights = (shape) => panes(shape).map(([s, u]) => {
  const [x, h, y] = shape.at(s, u, 0.12);
  return { x, h, y, s, size: 0.7 };
});

/** Where the moon hangs: beside the top of the lift, on the side away from who looks at the park. */
function moonPlace(line) {
  const f = frameAt(line, line.lift.to);
  const away = f.flat[0] + f.flat[2] > 0 ? -1 : 1;
  const foot = add(f.p, f.flat, away * 1.15);
  return { top: add(f.p, [0, -0.2, 0]), foot: add(foot, [0, -0.2, 0]), moon: add(foot, [0, 0.85, 0]) };
}

/** The arm that holds the moon, laid with the piece of rails at the top of the lift. */
export function moonArm(brush, line, from, to) {
  if (!line.shed || line.lift.to < from || line.lift.to >= to) return;
  const { top, foot } = moonPlace(line);
  brush.rod([top, foot, add(foot, [0, 0.45, 0])], 0.045, WOOD, WOOD_INK);
}

/** A number from 0 to 1 that is the same for the same two places. */
const lump = (k, i) => {
  const v = Math.sin(k * 12.9898 + i * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const picture = (model, frame, [x, height, y]) => ({ model, frame, x, height, y });

/**
 * The pictures of the boathouse and the moon. One with `wakes` shows `awake` while that stirs.
 * @param {any} line the track @param {any} shape of the hill
 */
export function boathouseDressing(line, shape) {
  const out = [{ ...picture('ferry-moon', 'e', moonPlace(line).moon), awake: 'o', wakes: 'moon' }];
  const f = frameAt(shape.line, shape.to);
  const mole = add(add([f.p[0], 0, f.p[2]], f.flat, -(shape.inner + 0.5)), f.along, 0.55);
  out.push({ ...picture('ferry-mole', 'd', [mole[0], 0, mole[2]]), awake: 'w', wakes: 'mole' });
  for (let k = 0; k < 9; k++) {
    const s = shape.from + (shape.to - shape.from) * (0.25 + 0.7 * lump(k, 1));
    const u = (lump(k, 2) < 0.5 ? -1 : 1) * (0.45 + 0.5 * lump(k, 3));
    out.push(picture('ferry-fly', 'e', shape.at(s, u, 0.2 + lump(k, 4) * 0.7)));
  }
  return out;
}
