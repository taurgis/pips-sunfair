/**
 * @file The corkscrew, whose rails twist. A looping or a bank says with one angle how a car stands; this cannot, so each of
 * its places also says where `up` is, in the frame of the piece: along the way, aside, and up.
 */
import { clamp, cos, sin, TAU } from './maths.js';

const DS = 0.05; // tiles between two places of a curve

/** @typedef {import('./pieces.js').Spot} Spot */

const spot = (g, l, z, up) => ({ g, l, z, roll: 0, loop: null, up });

/** 0 to 1 that begins and ends softly. */
export const soft = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

/* ------------------------------------------------------------------ corkscrew */

const PITCH = 3.4; // tiles forward in one turn: close, so that it reads as a screw
const EASE = 2.9; // tiles over which the turning comes and goes: shorter, and the way to it swings too sharply aside
/** The whole screw lies so much over the way, on a rise at each end: up there the train is slower, and presses less. */
export const RISE = 0.9;

/** Round a line beside the rail that lies ahead: each turn one over the head. @param {number} high @param {number} turns */
export function corkscrew(high, turns) {
  const r = high / 2;
  const even = TAU / PITCH; // radians a tile, in the middle
  const long = TAU * turns / even + EASE; // the ramps at both ends turn half as much as the middle does in their length
  const steps = Math.ceil(long / DS);
  const rate = (g) => even * soft(Math.min(g, long - g) / EASE);
  const angle = [0];
  for (let k = 1; k <= steps; k++) angle.push(angle[k - 1] + rate((k - 0.5) * long / steps) * long / steps);
  // exactly the turns that were asked for
  const times = TAU * turns / angle[steps];
  return angle.map((a0, k) => {
    const a = a0 * times;
    const g = long * k / steps;
    return spot(g, r * sin(a), RISE * soft(Math.min(g, long - g) / EASE) + r * (1 - cos(a)), [0, -sin(a), cos(a)]);
  });
}

/**
 * A looping tipped over to one side, by `lean` radians. `places` are those of an upright one; over `lead` tiles at each
 * end the rails come to lie over, and back.
 * @param {Spot[]} places
 */
export function leaned(places, lean, lead) {
  const tip = sin(lean);
  return places.map((p, i) => {
    const w = lean * soft(Math.min(i, places.length - 1 - i) * DS / lead);
    const a = p.loop ?? 0;
    const up = [-sin(a), cos(a) * sin(w), cos(a) * cos(w)];
    return { ...p, l: p.l + p.z * tip, up };
  });
}
