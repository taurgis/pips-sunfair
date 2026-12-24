/** @file The shadow that a large thing throws on the ground, for one place of the sun. */
import { frameOf, sampled } from './picture.mjs';
import { newTarget, rasterise } from './raster.mjs';
import { FLOOR } from './triangles.mjs';
import { screenX, screenY } from './view.mjs';
import { shadowSun } from '../../src/shared/palette.js';

const ZOOM = 0.5;
const SAMPLES = 2;

/** The same figure laid flat on the ground, away from the sun. Every face counts, whichever way it looks. */
function flattened({ position }, sun) {
  const [sx, sh, sy] = sun;
  const out = new Float64Array(position.length);
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - (position[i + 1] * sx) / sh;
    const y = position[i + 2] - (position[i + 1] * sy) / sh;
    out[i] = screenX(x, y);
    out[i + 1] = screenY(x, 0, y);
  }
  return out;
}

/** Turns corners round where needed, so that every triangle is drawn. */
function bothSides(s) {
  for (let o = 0; o < s.length; o += 9) {
    const area = (s[o + 3] - s[o]) * (s[o + 7] - s[o + 1]) - (s[o + 6] - s[o]) * (s[o + 4] - s[o + 1]);
    if (area <= 0) continue;
    for (let k = 0; k < 3; k++) [s[o + 3 + k], s[o + 6 + k]] = [s[o + 6 + k], s[o + 3 + k]];
  }
  return s;
}

/** @returns a picture that holds 1 in its red where the shadow falls, at half the large size */
export function shadow(mesh, k) {
  const screen = flattened(mesh, shadowSun(k));
  const wanted = (t) => !(mesh.flags[t] & FLOOR);
  const frame = frameOf(screen, wanted, ZOOM);
  const target = newTarget(frame.width * SAMPLES, frame.height * SAMPLES);
  rasterise(bothSides(sampled(screen, frame, ZOOM, SAMPLES)), target, wanted);
  const data = new Uint8Array(frame.width * frame.height * 3);
  for (let y = 0; y < frame.height; y++) {
    for (let x = 0; x < frame.width; x++) {
      let count = 0;
      for (let v = 0; v < SAMPLES; v++) {
        for (let u = 0; u < SAMPLES; u++) count += target.hit[(y * SAMPLES + v) * target.width + x * SAMPLES + u] >= 0;
      }
      if (count > 1) data[(y * frame.width + x) * 3] = 1;
    }
  }
  return { width: frame.width, height: frame.height, ax: -frame.x0, ay: -frame.y0, data };
}
