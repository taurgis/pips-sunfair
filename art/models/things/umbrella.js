/**
 * @file An umbrella that somebody holds: the handle stands in the paw, close in front of the chest, and bends in
 * under a deep shade above the head. It is half a tile wide, so that its holder stays dry. Two that come close
 * hold theirs at different heights or fold them in; render/sky/brollies.js chooses. Its colour is the paint.
 *
 * The frames are three letters or digits: the height (0 to 4, 0 just above the head; 1 and 3 are on the way),
 * the shade (`o` open, `h` half open, `f` folded in), and the quarter that its holder looks to: 0 +x, 1 +y,
 * 2 -x, 3 -y. It stands on 0, which the game puts at the paw.
 */
import * as THREE from 'three';
import { cone, cyl, mesh, paintFlat, rod, role } from '../../kit/index.js';

/** Half the width and the depth of the shade: open, half open, folded in. */
export const SHADES = { o: { wide: 0.248, deep: 0.17 }, h: { wide: 0.19, deep: 0.19 }, f: { wide: 0.145, deep: 0.21 } };
/** How far the hand is held before the middle of the body. */
export const REACH = 0.09;
/** From the paw up to the rim of the shade, for each height. */
export const RIMS = [0.32, 0.405, 0.49, 0.575, 0.66];
const FACING = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const GORES = 8;

/** The dome, in gores of two colours. */
function dome(wide, deep, rim) {
  return Array.from({ length: GORES }, (_, i) => {
    const gore = new THREE.SphereGeometry(wide, 3, 4, (i / GORES) * Math.PI * 2, (Math.PI * 2) / GORES, 0, Math.PI / 2);
    return paintFlat(gore.scale(1, deep / wide, 1).translate(0, rim, 0), role(i % 2 ? 'roof2' : 'roof1'));
  });
}

const make = (height, shade, quarter) => () => {
  const [fx, fz] = FACING[quarter];
  const { wide, deep } = SHADES[shade];
  const rim = RIMS[height];
  const x = fx * REACH;
  const z = fz * REACH;
  return mesh([
    rod([[x, 0, z], [x, rim * 0.7, z], [x * 0.4, rim * 0.92, z * 0.4], [0, rim + deep, 0]], 0.012, '#8a5a34', 8),
    ...dome(wide, deep, rim),
    cone(0.022, 0.06, role('roof1'), [0, rim + deep + 0.02, 0], 6),
    cyl(0.02, 0.02, 0.05, role('roof1', 'dark'), [x, 0.015, z], 6),
  ]);
};

const frames = {};
for (let height = 0; height < RIMS.length; height++) {
  for (const shade of Object.keys(SHADES)) {
    for (let quarter = 0; quarter < 4; quarter++) frames[`${height}${shade}${quarter}`] = make(height, shade, quarter);
  }
}

export default {
  name: 'umbrella',
  set: 'common',
  frames,
};
