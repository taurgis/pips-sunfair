/**
 * @file The town musicians: dog, cat and rooster jump up on the donkey's back one after the other, sing before a
 * window, the shutters fly open, and they jump down again.
 */
import { BOARD } from './story-corner-stage.js';
import { UP, along, mix, path, step, troupe } from './story-corner-tools.js';

const stage = troupe();
const DONKEY = Object.freeze({ x: 0.14, y: 0.02, turn: 0.22 });
const WINDOW = Object.freeze({ x: 0.98, height: 0.8, y: BOARD.y + 0.05 });
/** Who climbs: where they wait, when they go up and down, and how high their feet are up there. */
const PLAYERS = [
  { name: 'penguin', wait: [-0.55, 0.3], up: 2, down: 21.4, high: 0.52 },
  { name: 'mouse', wait: [-1.0, 0.02], up: 5, down: 20, high: 0.955 },
  { name: 'duck', wait: [-1.42, 0.32], up: 8, down: 19, high: 1.4 },
];
/** Where they jump from, behind the donkey. */
const FOOT = Object.freeze({ x: -0.5, y: 0.05 });
/** Seconds of a jump up or down, of the little spring after landing, and how high that spring goes. */
const JUMP = 1.1;
const SPRING = 0.35;
const BOUNCE = 0.07;
const at = [0, 0, 0, 0];

/**
 * A jump from the boards onto the tower, or back: `u` 0 on the boards, 1 up there. Up and over in one bow, and across
 * late, so that the tower is passed above.
 */
function leap(u, high, calm) {
  const lift = (calm ? 0.14 : 0.2) + high * 0.25;
  const over = u * u;
  return [mix(FOOT.x, DONKEY.x - 0.08, over), mix(FOOT.y, DONKEY.y, over), high * u + lift * 4 * u * (1 - u)];
}

/** How high the spring takes them off what they landed on, `sec` seconds after landing. */
const spring = (sec, calm) => (calm || sec <= 0 || sec >= SPRING ? 0 : Math.sin((sec / SPRING) * Math.PI) * BOUNCE);

function singer(one, i, sec, calm) {
  const { name, wait, up, down, high } = one;
  const off = up + 1.3;
  const u = sec < down ? Math.max(0, Math.min(1, (sec - off) / JUMP)) : Math.max(0, 1 - (sec - down) / JUMP);
  if (u > 0) {
    const [x, y, height] = leap(u, high, calm);
    const open = sec >= 14 && sec < 19;
    let shape = `${name}.stand`;
    if (u >= 1 && sec > 11) shape = `${name}.${open ? 'loud' : Math.floor(sec * 2 + i) % 2 ? 'sing' : 'stand'}`;
    else if (u < 1) shape = `${name}.loud`;
    const sway = u >= 1 && open && !calm ? Math.sin(sec * 5.2) * (i + 1) * 0.014 : 0;
    stage.put('tale-musicians', shape, x + sway, y, UP + height + spring(sec - off - JUMP, calm), 0.12, 0, -sway * 0.3);
    return;
  }
  path(sec, [[up, wait[0], wait[1]], [up + 1, FOOT.x, FOOT.y], [down + 1.6, FOOT.x, FOOT.y], [down + 2.6, wait[0], wait[1]]], 0.17, at);
  const landed = sec > down ? spring(sec - down - JUMP, calm) : 0;
  stage.put('tale-musicians', at[3] ? step(name, sec) : `${name}.stand`, at[0], at[1], UP + landed, at[2]);
}

/** @param {number} sec 0 to 24, or below 0 when nobody watches */
export function musiciansStory(sec, calm) {
  stage.begin();
  const s = Math.max(0, sec);
  const open = along(s, [[14, 0], [14.5, 1], [22.6, 1], [23.2, 0]]);
  stage.put('tale-props', 'window', WINDOW.x, WINDOW.y, UP + WINDOW.height, 0);
  if (open > 0.3) stage.put('tale-props', 'glow', WINDOW.x, WINDOW.y, UP + WINDOW.height, 0);
  // a shutter swings open: narrower until it is edge on, then wider again, out over the wall
  const frame = Math.round(open * 4);
  stage.put('tale-props', `shutters${frame}`, WINDOW.x, WINDOW.y, UP + WINDOW.height, 0);
  const bray = (s > 1.2 && s < 1.9) || (s >= 14 && s < 19 && Math.floor(s * 2) % 2 === 0);
  stage.put('tale-props', bray ? 'bray' : 'donkey', DONKEY.x, DONKEY.y, UP, DONKEY.turn);
  PLAYERS.forEach((one, i) => singer(one, i, s, calm));
  if (s > 11 && s < 19) {
    for (let i = 0; i < 3; i++) {
      const u = (s / (calm ? 2.6 : 1.8) + i / 3) % 1;
      stage.put('tale-props', 'note', -0.3 - i * 0.28 - u * 0.15, 0.06, UP + 0.9 + ((i * 5) % 3) * 0.2 + u * 0.55, 0.12);
    }
  }
  return stage.parts;
}
