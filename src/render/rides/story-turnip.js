/**
 * @file The big turnip: four friends take hold one after the other, pull three times, and at the fourth it comes out
 * with a plop and they sit down on their bottoms. They wave, get up, and it sinks back into its hole.
 */
import { UP, along, path, ramp, step, troupe } from './story-corner-tools.js';

const stage = troupe();
/** Where the turnip stands, and how far it sits in the boards. */
const HOLE = Object.freeze({ x: 1.12, y: 0.04, sunk: 0.15 });
const WHO = ['mole', 'rabbit', 'duck', 'mouse'];
const WAIT = [0.46, 0.04, -0.44, -1.02];
/** Where each takes hold: room for a tail and an ear between them. */
const HOLD = [0.52, 0.16, -0.22, -0.64];
/** Sitting down, everybody slides so far back, and each one a bit further than the one before. */
const SLIDE = 0.16;
const APART = 0.12;
const Y = 0.1;
const at = [0, 0, 0, 0];

/** How far back they lean at `sec`, 0 to 1. */
function pulling(sec, calm) {
  if (calm) return 0.5 * along(sec, [[3, 0], [5, 1], [9, 1], [10, 0]]);
  if (sec >= 3 && sec < 15) return Math.sin((((sec - 3) % 4) / 4) * Math.PI) ** 2 * (0.7 + 0.15 * Math.floor((sec - 3) / 4));
  return along(sec, [[15, 0], [15.8, 1], [16.1, 0]]);
}

/** The turnip: in its hole, tipped by a pull, or out and on its side. */
function turnip(sec, lean, calm) {
  if (calm) {
    const up = along(sec, [[11, 0], [15, 0.34], [18, 0.34], [22, 0]]);
    stage.put('tale-props', 'turnip', HOLE.x, HOLE.y, UP - HOLE.sunk + up, 0, 0, -0.01 * lean);
    return;
  }
  // tipped towards those who pull: 4, 8 and 12 degrees
  const tip = sec < 15 ? lean * (sec < 7 ? 0.011 : sec < 11 ? 0.022 : 0.033) : 0;
  const out = along(sec, [[15.8, 0], [16.6, 1], [18.5, 1], [21.5, 0]]);
  const hop = sec > 15.8 && sec < 17 ? Math.sin(((sec - 15.8) / 1.2) * Math.PI) * 0.45 : 0;
  stage.put('tale-props', 'turnip', HOLE.x + out * 0.28, HOLE.y, UP - HOLE.sunk + out * (HOLE.sunk + 0.24) + hop, 0, 0, out * 0.1 + tip * (1 - out));
}

/** @param {number} sec 0 to 24, or below 0 when nobody watches */
export function turnipStory(sec, calm) {
  stage.begin();
  const s = Math.max(0, sec);
  const lean = sec < 0 ? 0 : pulling(s, calm);
  stage.put('tale-props', 'mound', HOLE.x, HOLE.y, UP, 0);
  turnip(s, lean, calm);
  WHO.forEach((who, i) => {
    const comes = 0.3 + i * 0.6;
    // Back to their places the last one first, so that nobody walks into the one behind.
    const goes = 21 + (WHO.length - 1 - i) * 0.3;
    path(s, [[comes, WAIT[i], Y], [comes + 1, HOLD[i], Y], [goes, HOLD[i], Y], [goes + 1.2, WAIT[i], Y]], 0.25, at);
    // they give ground as the turnip tips their way
    let x = at[0] - 0.04 * lean * (at[3] ? 0 : 1);
    if (!calm && s < 18.6) x -= ramp(s, 16, 16.6) * (SLIDE + i * APART);
    let shape = at[3] ? step(who, s) : `${who}.stand`;
    let pitch = 0;
    let turn = at[2];
    // down they go, once there is room between them
    const plopped = !calm && s >= 16.45 && s < 18.6;
    if (!at[3] && s >= comes + 1 && s < (calm ? 11 : 16.45)) {
      shape = `${who}.${s < comes + 1.3 ? 'reach' : 'pull'}`;
      pitch = -lean * 0.052;
    } else if (plopped) {
      shape = `${who}.sit`;
      turn = 0.24;
      pitch = -0.045 * ramp(s, 16, 16.4) * (1 - ramp(s, 17.4, 18));
    } else if (!at[3] && s >= (calm ? 12 : 18.6) && s < 21) {
      shape = `${who}.wave${Math.floor(s * 3 + i) % 2}`;
      turn = 0.1;
      if (!calm) x -= (SLIDE + i * APART) * (1 - ramp(s, 20, 21));
    }
    stage.put('tale-pullers', shape, x, Y, UP, turn, pitch);
  });
  return stage.parts;
}
