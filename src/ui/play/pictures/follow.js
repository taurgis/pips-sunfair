/**
 * @file The pictures of walking along: the gate, the little train, and the face of each animal as it walks in the
 * park, with what it wears in its own colour. On the grid of 48 by 48 of the other drawings.
 */
import { PAINTS, PALETTE, roleNumber } from '../../../shared/palette.js';

/** The colour of a role in a paint: its own, or how the thing was made. @param {string} role @param {number} paint */
export const colourOf = (role, paint) => PAINTS[paint]?.[role] ?? PALETTE[roleNumber(role)];

/** The word for each colour that a visitor wears: `follow.colour.<name>`. */
export const COLOURS = Object.freeze({
  '#ff6a55': 'red', '#3d8bf2': 'blue', '#5fb07a': 'green', '#8bd3a0': 'green', '#b06be0': 'purple', '#ffb02e': 'orange',
  '#ff8f3e': 'orange', '#ff7a9d': 'pink', '#ff9dbb': 'pink', '#5fc4ee': 'sky', '#ffd23e': 'yellow', '#fff3c9': 'cream', '#c79bf0': 'lilac',
});

/** What each look wears (art/models/animals/form.js), and which colour role it takes. */
export const WORN = Object.freeze(['cap', 'scarf', 'pack']);

/** @param {string} animal @param {number} look 0 cap, 1 scarf, 2 backpack */
export function roleOf(animal, look) {
  if (look === 0) return 'roof1';
  if (look === 1) return 'car1';
  return animal === 'duck' || animal === 'hedgehog' ? 'car2' : 'trim';
}

const dot = (x, y, r = 2.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#173f45" stroke="none"/>`;
const eyes = (y, apart) => dot(24 - apart, y) + dot(24 + apart, y);
const cheeks = (y, apart, colour) => `<g fill="${colour}" stroke="none" opacity=".8"><circle cx="${24 - apart}" cy="${y}" r="2.400"/>`
  + `<circle cx="${24 + apart}" cy="${y}" r="2.400"/></g>`;

const HEADS = {
  rabbit: '<path d="M19 17c-5-4-8-14-3-15s8 7 8 14M29 17c5-4 8-14 3-15s-8 7-8 14" fill="#ffd9e4"/>'
    + '<path d="M18 7c1 2 2 5 3 7M30 7c-1 2-2 5-3 7" stroke="#ffb1c2" stroke-width="3"/>'
    + '<ellipse cx="24" cy="27" rx="15" ry="13" fill="#ffd9e4"/><ellipse cx="24" cy="33" rx="7" ry="4.500" fill="#fff8ea" stroke="none"/>'
    + `${eyes(25, 6)}${cheeks(31, 10, '#ff9dbb')}<path d="M21.500 30h5L24 33z" fill="#ff7a9d" stroke-width="1.600"/>`,
  duck: '<path d="M22 12c-2-4 0-7 4-8-1 3 0 5 2 6z" fill="#ffd84d" stroke-width="2"/><circle cx="24" cy="26" r="15" fill="#ffd84d"/>'
    + `${eyes(21, 6)}<path d="M13 29c4-6 18-6 22 0-3 8-19 8-22 0z" fill="#ff8f2e"/><path d="M15 29h18" stroke-width="1.600"/>`,
  hedgehog: '<path d="M9 34 4 27l6-2-4-8 8 1-1-9 7 4 4-9 4 9 7-4-1 9 8-1-4 8 6 2-5 7z" fill="#8f5a34"/>'
    + `<ellipse cx="24" cy="30" rx="13" ry="11.500" fill="#ffe6c4"/>${eyes(27, 5.500)}${cheeks(33, 8, '#e6a17c')}`
    + '<ellipse cx="24" cy="34" rx="3" ry="2.400" fill="#173f45"/>',
  penguin: '<path d="M9 27C9 14 15 8 24 8s15 6 15 19-7 15-15 15S9 40 9 27z" fill="#3d5a80"/>'
    + '<path d="M13 28c0-7 4-11 7-10 2 0 3 2 4 2s2-2 4-2c3-1 7 3 7 10s-5 11-11 11-11-4-11-11z" fill="#fff8ea" stroke="none"/>'
    + `${eyes(25, 5.500)}${cheeks(31, 8, '#ff9dbb')}<path d="M19 29h10l-5 6z" fill="#ffb02e"/>`,
  mouse: '<circle cx="11" cy="15" r="9" fill="#b9c2d6"/><circle cx="37" cy="15" r="9" fill="#b9c2d6"/>'
    + '<circle cx="11" cy="15" r="4.500" fill="#ffc3d0" stroke="none"/><circle cx="37" cy="15" r="4.500" fill="#ffc3d0" stroke="none"/>'
    + '<ellipse cx="24" cy="28" rx="13.500" ry="12.500" fill="#c8d0e2"/>'
    + `${eyes(26, 5)}<circle cx="24" cy="33" r="3" fill="#ff9fb4"/><path d="M19 33h-7M29 33h7" stroke-width="1.600"/>`,
  mole: '<ellipse cx="24" cy="26" rx="16" ry="15" fill="#6a6fc0"/><ellipse cx="24" cy="31" rx="10" ry="8" fill="#a9adf0" stroke="none"/>'
    + `${eyes(20, 4.500)}<ellipse cx="24" cy="29" rx="4.500" ry="3.800" fill="#ff7f9c"/>`
    + '<path d="M20 36c2 2 6 2 8 0" stroke-width="2"/>',
};

/** Where the top of each head is, so that a cap sits on it. */
const CROWN = { rabbit: 16, duck: 14, hedgehog: 21, penguin: 11, mouse: 19, mole: 14 };

const WEAR = {
  cap: (y, fill) => `<path d="M14 ${y + 3}C14 ${y - 8} 34 ${y - 8} 34 ${y + 3}z" fill="${fill}"/>`
    + `<path d="M31 ${y + 1}c5 0 9 1 10 4H30z" fill="${fill}"/>`,
  scarf: (_y, fill) => `<path d="M10 36c8 7 20 7 28 0l2 5c-9 8-23 8-32 0z" fill="${fill}"/><path d="M30 42l5 5-6 1-3-5z" fill="${fill}"/>`,
  pack: (_y, fill) => `<path d="M5 46V36c0-6 9-6 9 0v10zM43 46V36c0-6-9-6-9 0v10z" fill="${fill}"/><path d="M8 37h3M37 37h3"/>`,
};

/**
 * The face of a visitor, in the markup of a drawing. A backpack is behind the head, a cap and a scarf in front.
 * @param {string} animal @param {number} look @param {number} paint
 */
export function faceOf(animal, look, paint) {
  const piece = WORN[look % WORN.length];
  const worn = WEAR[piece](CROWN[animal] ?? 14, colourOf(roleOf(animal, look % WORN.length), paint));
  const head = HEADS[animal] ?? HEADS.rabbit;
  return piece === 'pack' ? worn + head : head + worn;
}

export default {
  gate: '<path d="M5 44V18C5 6 43 6 43 18v26h-8V20c0-6-22-6-22 0v24z" fill="#ffe9b8"/><path d="M2 44h44M18 12l6-6 6 6"/>',
  train: '<path d="M3 42h42"/><path d="M6 18h14v18H6z" fill="#ff6a55"/><path d="M20 25h20c4 0 4 11 0 11H20z" fill="#5fc4ee"/>'
    + '<path d="M9 22h8v7H9z" fill="#fff8ea"/><path d="M32 25v-9h6v9" fill="#ffd23e"/><circle cx="12" cy="38" r="4" fill="#fff"/>'
    + '<circle cx="34" cy="38" r="4" fill="#fff"/>',
};
