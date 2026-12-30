/**
 * @file From the name of a picture to the shape that stands for it in 3D: which shape of the model, how far it is turned
 * (0 looks to +y, a quarter to +x), and how it moves. Pure.
 */
import { SEATED } from '../crowd/looks.js';

/** The four ways along the paths by their number in a frame: +x, +y, -x, -y. */
const WAYS = [0.25, 0, 0.75, 0.5];
/** Turned to the child, who looks from between +x and +y. */
const FRONT = 0.125;
/** How far a friend turns at the counter: to the left, the middle and the right (art/models/friends/friends.js). */
const SIDES = { l: -0.097, m: 0, r: 0.097 };
/** Pip's pictures in the park are drawn so far ahead of where the day has him (art/models/pip.js). */
const PIP_AHEAD = 0.18;

/** @typedef {{ shape: string, turn: number, ahead: number, walk: number, up: boolean, low: number }} Stance */

const stance = (shape, turn = 0, more = {}) => ({ shape, turn, ahead: 0, walk: -1, up: false, low: 1, ...more });

/** A visitor: `<look>.<kind>[.way].<n>`. */
function visitor(parts) {
  const [look, kind, a, b] = parts;
  if (kind === 'stand') return stance(`${look}.stand`, WAYS[+a]);
  if (kind === 'walk') return stance(`${look}.stand`, WAYS[+a], { walk: +b });
  if (SEATED[kind]) return stance(`${look}.${kind}`, +a / SEATED[kind]);
  // A posture: with a way when it faces one, else to the child.
  const turn = b === undefined ? FRONT : WAYS[+a];
  return stance(`${look}.${kind === 'cheer' ? 'up' : 'stand'}`, turn, { up: kind === 'cheer' });
}

/** A friend of Pip at a stall or on the paths: `<kind>.<way>[.<n>]` with a way when they walk, else at the counter. */
function friend(parts) {
  const [kind, way] = parts;
  if (kind === 'walk') return stance('stand', WAYS[+way], { walk: +parts[2] });
  return stance('stand', kind === 'stand' ? WAYS[+way] : SIDES[way] ?? 0);
}

/** Pip in the park (`pip` and, under a coaster, `pip-low`). */
function pip(parts) {
  const [kind, way] = parts;
  if (kind === 'flag') return null;
  if (kind === 'wave') return stance('idle', FRONT, { ahead: PIP_AHEAD });
  const low = kind === 'low' ? 0.6 : kind === 'half' ? 0.8 : 1;
  return stance('idle', WAYS[+way], { ahead: PIP_AHEAD, low, walk: kind === 'walk' ? +parts[2] : -1 });
}

/**
 * @param {string} model @param {string} frame @param {(name: string) => boolean} has whether the model has this shape
 * @returns {Stance|null} null: this picture is not drawn in 3D
 */
export function stanceOf(model, frame, has) {
  if (model === 'pip' || model === 'pip-low') return pip(frame.split('.'));
  if (has(frame)) return stance(frame);
  if (/^\d\./.test(frame)) return visitor(frame.split('.'));
  if (model === 'booth-friend') return stance('stand', +frame.slice(1) / 8, { up: frame[0] !== 'd' });
  if (model === 'ferry-mole') return stance('stand', 0, { up: frame === 'w' });
  if (model.startsWith('friend-')) return friend(frame.split('.'));
  if (has('stand')) return stance('stand');
  if (has('e')) return stance('e');
  return null;
}
