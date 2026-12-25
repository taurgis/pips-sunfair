/**
 * @file The frame of the track at a place along it: where it is, which way it goes, what is up and what is to the
 * side once it leans, and at which places a rod needs a corner.
 */
import { placeAt, poseAt } from '../../core/coaster/shape.js';
import { add, cross, sub, unit } from './ribbon.js';

/** A corner at least this often along the track, and where it has turned by this much (radians). */
const LONG = 0.8;
const TURN = 0.11;
const FINE = 0.125;

const spot = [0, 0, 0, 0];
const pose = [0, 0, 0, 0, 0, 0];
const at = (track, s) => {
  placeAt(track, s, spot);
  return [spot[0], spot[2], spot[1]];
};

/**
 * `p`: the middle line at [x, height, y]; `along`: the way of the train; `right`: to the side whose rail a bend
 * lifts (the +x of a car); `up`: out of the floor of a car.
 * @param {import('../../contracts.js').Track} track
 */
export function frameAt(track, s) {
  if (track.frames) return posed(track, s);
  const p = at(track, s);
  const lean = Math.atan(spot[3]);
  const along = unit(sub(at(track, s + 0.1), at(track, s - 0.1)));
  const flat = unit([along[2], 0, -along[0]]);
  const above = unit(cross(along, flat));
  const up0 = above[1] < 0 ? [-above[0], -above[1], -above[2]] : above;
  const [c, k] = [Math.cos(lean), Math.sin(lean)];
  return { s, p, along, flat, right: add([flat[0] * c, flat[1] * c, flat[2] * c], up0, k), up: add([up0[0] * c, up0[1] * c, up0[2] * c], flat, -k) };
}

/** The same on a track with pieces, which says itself how its rails lie: also upright and upside down. */
function posed(track, s) {
  const [x, y, h, turn, pitch, roll] = poseAt(track, s, pose);
  const [st, ct, sp, cp, c, k] = [Math.sin(turn), Math.cos(turn), Math.sin(pitch), Math.cos(pitch), Math.cos(roll), Math.sin(roll)];
  const along = [st * cp, sp, ct * cp];
  const flat = [ct, 0, -st];
  const up0 = [-st * sp, cp, -ct * sp];
  return {
    s, p: [x, h, y], along, flat, right: add([flat[0] * c, 0, flat[2] * c], up0, k), up: add([up0[0] * c, up0[1] * c, up0[2] * c], flat, -k),
  };
}

/** The places of the corners between `from` and `to`, both among them. */
export function cornersOf(track, from, to) {
  const out = [frameAt(track, from)];
  for (let s = from + FINE; s < to - 1e-6; s += FINE) {
    const last = out[out.length - 1];
    const here = frameAt(track, s);
    const turned = here.along[0] * last.along[0] + here.along[1] * last.along[1] + here.along[2] * last.along[2];
    const leans = here.up[0] * last.up[0] + here.up[1] * last.up[1] + here.up[2] * last.up[2];
    if (s - last.s >= LONG || turned < Math.cos(TURN) || leans < Math.cos(TURN)) out.push(here);
  }
  out.push(frameAt(track, to));
  return out;
}
