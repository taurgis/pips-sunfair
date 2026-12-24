/**
 * @file Colours of a model. A colour is a `#rrggbb` string, which the bake brings to the nearest number of
 * the palette, or a role (`role('roof1')`), which paint and themes can change (docs/how-to.md).
 */
import * as THREE from 'three';
import { PALETTE, ROLES, roleNumber } from '../../src/shared/palette.js';

export const INK = '#173f45';
/** The `slot` of a point of a shining surface. */
export const LAMP_SLOT = 255;

/** @typedef {string | { number: number, hex: string, lamp?: boolean }} Colour */

/**
 * A colour with a role. `shade` 'light' or 'dark' is the lighter or darker colour of the same run.
 * @param {import('../../src/contracts/picture.js').ColourRole} name
 * @param {'base'|'light'|'dark'|'ink'} [shade]
 * @returns {Colour}
 */
export function role(name, shade = 'base') {
  if (!ROLES.includes(name)) throw new Error(`no such colour role: ${name}`);
  const number = roleNumber(name, shade);
  return { number, hex: PALETTE[number] };
}

export const hexOf = (colour) => (typeof colour === 'string' ? colour : colour.hex);
export const dark = (hex, k = 0.72) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
export const light = (hex, k = 0.3) => `#${new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k).getHexString()}`;
export const soft = (hex) => ({ dark: dark(hex, 0.76), light: light(hex, 0.14) });
/** A surface that shines by itself in the evening, such as the glass of a lantern. */
export const glowing = (hex) => ({ number: 0, hex, lamp: true });

/** Gives every point of a shape one colour. `slot` keeps the number of a role; 0 means "the nearest colour". */
export function paintFlat(geometry, colour) {
  const c = new THREE.Color(hexOf(colour));
  const n = geometry.attributes.position.count;
  const values = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) values.set([c.r, c.g, c.b], i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
  const own = typeof colour === 'string' ? undefined : colour;
  return setSlot(geometry, own?.lamp ? LAMP_SLOT : (own?.number ?? 0));
}

export function setSlot(geometry, number) {
  const n = geometry.attributes.position.count;
  geometry.setAttribute('slot', new THREE.BufferAttribute(new Float32Array(n).fill(number), 1));
  return geometry;
}
