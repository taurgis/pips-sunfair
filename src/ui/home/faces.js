/**
 * @file The small drawings of the island buttons: an island with the face of a visitor on it. Each of the three
 * islands has a visitor of its own, told apart by its shape: long ears, a flat bill, spikes.
 */
import { INK } from './pixels.js';

const SVG = 'http://www.w3.org/2000/svg';
const ink = `#${INK.toString(16).padStart(6, '0')}`;

/** @param {string} tag @param {Record<string, string|number>} attributes */
function node(tag, attributes) {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

const shape = (d, fill, width = 2.4) => node('path', { d, fill, stroke: ink, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
const dot = (cx, cy, r = 2) => node('circle', { cx, cy, r, fill: ink });
const oval = (cx, cy, rx, ry, fill) => node('ellipse', { cx, cy, rx, ry, fill, stroke: ink, 'stroke-width': 2.4 });
const plain = (cx, cy, rx, ry, fill) => node('ellipse', { cx, cy, rx, ry, fill });
const eyes = (y, apart = 6) => [dot(32 - apart, y), dot(32 + apart, y)];

/** Heads in a box of 64 by 56, the chin near the bottom of the island. */
const FACES = {
  rabbit: () => [
    shape('M25 22C19 14 17 2 23 2s8 10 8 19z', '#f4efe6'), shape('M39 22c6-8 8-20 2-20s-8 10-8 19z', '#f4efe6'),
    plain(24.5, 11, 2, 6, '#f6b6c3'), plain(39.5, 11, 2, 6, '#f6b6c3'),
    oval(32, 29, 14, 12, '#f4efe6'), ...eyes(27), shape('M29.5 32h5L32 35z', '#f07f9a', 1.4),
  ],
  duck: () => [
    shape('M31 12c-1-4 1-6 4-7-1 3 0 4 2 5z', '#ffd33d', 2), oval(32, 26, 14, 14, '#ffd33d'), ...eyes(22),
    shape('M21 31c4-5 18-5 22 0-3 7-19 7-22 0z', '#f6912e'), shape('M23 31.5h18', 'none', 1.6),
  ],
  hedgehog: () => [
    shape('M14 38 9 31l6-2-4-8 7 1-1-9 7 4 2-9 6 7 6-7 2 9 7-4-1 9 7-1-4 8 6 2-5 7z', '#8a5f43'),
    oval(32, 32, 12.5, 11, '#f3d3a6'), ...eyes(29, 5), oval(32, 35, 3, 2.4, ink),
  ],
};

const VISITORS = /** @type {const} */ (['rabbit', 'duck', 'hedgehog']);

/** What stands on an island that was played: a fair tent with its flag, behind the face. */
const tent = () => [
  shape('M52 22v-9l9 3-9 4', '#f0685c', 2), shape('M45 45V32h14v13z', '#f4efe6', 2), plain(52, 39, 3, 5, ink),
  shape('M41 33 52 21l11 12c-3 3-6 1-7.3 0-1.4 2-5.8 2-7.4 0-1.3 1-4.3 3-7.3 0z', '#f0685c', 2),
];

/** @param {number} n which of the three islands @param {boolean} built something stands on it */
export function islandPicture(n, built) {
  const svg = node('svg', { viewBox: '0 0 64 56', class: `home-face home-face--${VISITORS[n]}`, 'aria-hidden': 'true', focusable: 'false' });
  svg.append(
    shape('M3 45c0-6 13-10 29-10s29 4 29 10-13 9-29 9S3 51 3 45z', '#f4dca4'),
    plain(32, 43, 23, 6.5, '#7fc054'),
    ...(built ? tent() : []),
    ...FACES[VISITORS[n]](),
  );
  return svg;
}

/** The free island: a palm, and nobody's face. */
export function freePicture() {
  const svg = node('svg', { viewBox: '0 0 64 56', class: 'home-face home-face--free', 'aria-hidden': 'true', focusable: 'false' });
  svg.append(
    shape('M3 45c0-6 13-10 29-10s29 4 29 10-13 9-29 9S3 51 3 45z', '#f4dca4'),
    plain(32, 43, 23, 6.5, '#7fc054'),
    shape('M29 42c1-9 3-17 7-23l4 3c-4 6-5 13-5 20z', '#a86f45'),
    shape('M38 20c-6-9-17-9-22-2 7-2 15 0 22 2zM38 20c2-11 14-15 21-10-8 1-15 4-21 10z'
      + 'M38 20c10-3 17 2 17 11-5-6-10-9-17-11zM38 20c-8 1-13 7-12 14 3-6 7-10 12-14z', '#4fae58', 2),
  );
  return svg;
}
