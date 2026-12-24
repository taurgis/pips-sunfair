/**
 * @file The sun in three steps on every direction that a picture can hold, made new for each frame: so a pixel only looks up
 * its light. Row 0 is in the sun, row 1 in the shadow; rows 2 and 3 the same for a picture drawn the other way round.
 * Each value is half of the light, so that up to double fits in a byte.
 * The alpha of row 0 is how much the direction looks up, for snow.
 */
import { DIRECTIONS } from '../../shared/palette.js';

export const CODES = 256;
export const ROWS = 4;

/** @param {Uint8Array} into `CODES * ROWS * 4` bytes @param {import('../../contracts.js').Light} light */
export function fillLight(into, light, still = null) {
  fillRows(into, 0, light, light.dir[0], light.dir[2]);
  // In a turned view nothing is drawn the other way round. There the clouds take these rows: they stay as white as they were.
  if (still) {
    fillRows(into, CODES * 2 * 4, light, still[0], still[2]);
    return;
  }
  // Drawn the other way round, what faced x faces y: the sun stands there the other way round instead.
  fillRows(into, CODES * 2 * 4, light, light.dir[2], light.dir[0]);
}

function fillRows(into, from, { sky, sun, dir }, alongX, alongY) {
  for (let code = 0; code < CODES; code++) {
    // 0 is a lamp and 1 an ink line: both are lit as something that faces up.
    const { 0: x, 1: y, 2: z } = DIRECTIONS[code < 2 ? 0 : code - 2]; // not as a list: that makes something each time
    // A face that looks a little down is lit as if it looks as much up: the light from the ground, as the owner's sketch had it.
    const up = Math.abs(y);
    const facing = x * alongX + up * dir[1] + z * alongY;
    const step = facing > 0.62 ? 1 : facing > 0.22 ? 0.62 : 0.12;
    const fromSky = 0.86 + 0.14 * up;
    for (let k = 0; k < 3; k++) {
      into[from + code * 4 + k] = Math.min(255, Math.round((sky[k] * fromSky + sun[k] * step) * 127.5));
      into[from + (CODES + code) * 4 + k] = Math.min(255, Math.round(sky[k] * fromSky * 127.5));
    }
    into[from + code * 4 + 3] = Math.round(Math.max(0, y) * 255);
    into[from + (CODES + code) * 4 + 3] = 255;
  }
}
