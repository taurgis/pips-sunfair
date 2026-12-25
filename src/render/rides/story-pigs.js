/**
 * @file The three little pigs: the wolf blows at the straw house, which falls over, and at the sticks, which rattle;
 * the pigs run on to the house of stone. There nothing moves, the wolf sits down, the pigs cheer and the houses come
 * back up.
 */
import { UP, along, mix, path, ramp, step, troupe } from './story-corner-tools.js';

const stage = troupe();
const HOUSES = [-1.08, 0.04, 1.14];
const HOUSE_Y = -0.32;
/** Each pig beside its house, so that it is seen from behind the stage too. */
const HOME = [[-0.55, 0.0], [0.58, -0.02], [1.63, 0.04]];
/** The wolf's places, and how it looks at the house from each. */
const AWAY = Object.freeze([-1.55, 0.46]);
const SPOTS = [[-0.62, 0.44, 0.63], [-0.36, 0.46, 0.34], [0.42, 0.48, 0.4]];
const at = [0, 0, 0, 0];

/** Where the pigs run: the straw pig to the sticks and then to the stone, the sticks pig to the stone. */
const RUNS = [
  [[6, ...HOME[0]], [6.6, -0.42, 0.24], [7.6, 0.14, 0.24], [12, 0.14, 0.24], [12.8, 0.9, 0.36], [13.6, 1.22, 0.2],
    [21.3, 1.22, 0.2], [22, 0.9, 0.36], [22.8, 0.14, 0.24], [23.3, -0.42, 0.24], [23.8, ...HOME[0]]],
  [[12.8, ...HOME[1]], [13.2, 0.62, 0.18], [13.8, 0.84, 0.16], [20.4, 0.84, 0.16], [20.8, 0.62, 0.18], [21.2, ...HOME[1]]],
  [[0, ...HOME[2]], [24, ...HOME[2]]],
];
const WHO = ['mouse', 'hedgehog', 'penguin'];
const WOLF = [
  [0.4, ...AWAY], [3, SPOTS[0][0], SPOTS[0][1]], [7.6, SPOTS[0][0], SPOTS[0][1]], [9.4, SPOTS[1][0], SPOTS[1][1]],
  [13, SPOTS[1][0], SPOTS[1][1]], [14, SPOTS[2][0], SPOTS[2][1]], [20.4, SPOTS[2][0], SPOTS[2][1]], [23.6, ...AWAY],
];
/** When the wolf blows. */
const BLOWS = [[4.4, 7, 0], [10, 12.2, 1], [14.6, 16.6, 2]];

function houses(s, calm) {
  // the straw house goes over to the left, on its edge, and comes back up
  const down = along(s, [[4.9, 0], [5.7, 1], [20.4, 1], [22, 0]]) * (calm ? 0.55 : 1);
  const tilt = down * 0.18;
  const r = 0.3;
  stage.put('tale-props', 'straw', HOUSES[0] - r * (1 - Math.cos(tilt * Math.PI * 2)), HOUSE_Y, UP + r * Math.sin(tilt * Math.PI * 2), 0, 0, tilt);
  const rattle = s > 10.6 && s < 12.4 && !calm ? Math.sin(s * 34) * 0.012 : 0;
  const bent = along(s, [[10.6, 0], [11.6, 0.035], [20.4, 0.035], [21.4, 0]]);
  const sway = bent + rattle;
  stage.put('tale-props', 'sticks', HOUSES[1], HOUSE_Y, UP + 0.3 * Math.abs(Math.sin(sway * Math.PI * 2)), 0, 0, sway);
  stage.put('tale-props', 'stone', HOUSES[2], HOUSE_Y, UP, 0);
}

function pig(i, s, sec) {
  const name = WHO[i];
  path(s, RUNS[i], 0.06, at);
  const startled = (i === 0 && s > 4.8 && s < 6) || (i === 1 && s > 10.6 && s < 12.2);
  const happy = s > 16.8 && s < 20.2;
  let shape = `${name}.stand`;
  if (at[3]) shape = step(name, sec);
  else if (startled || (happy && Math.floor(s * 3 + i) % 2)) shape = `${name}.cheer`;
  const hop = happy && !at[3] ? Math.abs(Math.sin(s * 6 + i)) * 0.05 : 0;
  stage.put('tale-pigs', shape, at[0], at[1], UP + hop, at[2]);
}

function wolf(s, calm) {
  const blowing = BLOWS.find(([from, to]) => s >= from && s < to);
  const blows = BLOWS.find(([from, to]) => s >= from - 1 && s < to);
  path(s, WOLF, blows ? SPOTS[blows[2]][2] : SPOTS[s < 9.4 ? 0 : s < 14 ? 1 : 2][2], at);
  const sits = s >= 17 && s < 20.4;
  if (s < 0.4 || s >= 23.6) at[2] = 0.2;
  let shape = 'mole.stand';
  if (at[3]) shape = step('mole', s);
  else if (sits) shape = 'mole.sit';
  else if (blowing) shape = 'mole.blow';
  // before it blows it draws its breath in, leaning back
  const breath = blows && !blowing ? -ramp(s, blows[0] - 1, blows[0] - 0.2) * 0.03 : 0;
  stage.put('tale-pigs', shape, at[0], at[1], UP, sits ? 0.28 : at[2], sits ? -0.03 : breath);
  if (!blowing || calm) return;
  const [hx] = [HOUSES[blowing[2]]];
  for (let k = 0; k < 3; k++) {
    const u = ((s - blowing[0]) / 0.7 + k / 3) % 1;
    stage.put('tale-props', 'puff', mix(at[0] + (hx - at[0]) * 0.25, hx + 0.1, u), mix(at[1] - 0.15, HOUSE_Y + 0.35, u), UP + 0.42 + u * 0.45, 0.1);
  }
}

/** @param {number} sec 0 to 24, or below 0 when nobody watches */
export function pigsStory(sec, calm) {
  stage.begin();
  const s = Math.max(0, sec);
  houses(s, calm);
  for (let i = 0; i < 3; i++) pig(i, s, s);
  wolf(s, calm);
  if (!calm && s > 5.1 && s < 7.2) {
    const u = (s - 5.1) / 2.1;
    stage.put('tale-props', 'straws', HOUSES[0] - 0.2 - u * 0.4, HOUSE_Y + 0.1, UP + 0.7 + Math.sin(u * Math.PI) * 0.45, u * 1.5);
  }
  return stage.parts;
}
