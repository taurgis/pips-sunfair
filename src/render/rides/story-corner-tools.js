/**
 * @file What the three stories of the story corner share: the parts that are put down again at every moment, soft
 * changes from one number to another, and somebody who walks.
 */
import { STAGE } from './story-corner-stage.js';
import { livePart, partList, turn01 } from './form.js';

export const UP = STAGE.floor;
/** Seconds of one round in which the stories move. */
export const SECONDS = 24;

/** 0 before `a`, 1 after `b`, soft in between. */
export function ramp(sec, a, b) {
  const s = Math.max(0, Math.min(1, (sec - a) / (b - a)));
  return s * s * (3 - 2 * s);
}

export const mix = (a, b, s) => a + (b - a) * s;

/** What [second, value] pairs give at `sec`, soft from one to the next. */
export function along(sec, keys) {
  if (sec <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (sec <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ramp(sec, keys[i - 1][0], keys[i][0]));
  }
  return keys[keys.length - 1][1];
}

/** A list of parts that is filled anew at every moment; `begin` empties it, `put` adds one. */
export function troupe(most = 14) {
  const all = partList(most);
  const shown = [];
  return {
    begin() {
      shown.length = 0;
    },
    /** A part at [x, y] from the middle and `height` high; `turn` 0 looks to +y, a quarter to +x. */
    put(model, shape, x, y, height, turn, pitch = 0, roll = 0) {
      const part = livePart(all[shown.length], model, x, y, height, turn01(turn), pitch, roll, shape);
      shown.push(part);
      return part;
    },
    get parts() { return shown; },
  };
}

/** The shape of somebody who walks: their legs go four times a step round. */
export const step = (name, sec) => `${name}.walk${Math.floor(sec * 7) % 4}`;

/**
 * Where somebody is on the way through [second, x, y] points: [x, y, turn, walking]. Between two points with the same
 * place they stand and look as `rest` says.
 */
export function path(sec, points, rest, out) {
  let i = 1;
  while (i < points.length - 1 && sec > points[i][0]) i++;
  const [t0, x0, y0] = points[i - 1];
  const [t1, x1, y1] = points[i];
  const s = Math.max(0, Math.min(1, (sec - t0) / Math.max(1e-6, t1 - t0)));
  const moving = (x0 !== x1 || y0 !== y1) && sec > t0 && sec < t1;
  out[0] = mix(x0, x1, s);
  out[1] = mix(y0, y1, s);
  out[2] = moving ? Math.atan2(x1 - x0, y1 - y0) / (Math.PI * 2) : rest;
  out[3] = moving ? 1 : 0;
  return out;
}
