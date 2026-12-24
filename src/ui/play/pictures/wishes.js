/**
 * @file The regular guests as pictures, on the grid of the play screen (48 by 48, its ink round it): their three
 * faces and the nine wishes. A child knows a wish without a word: the place, the thing and the moment.
 */

const bench = (y) => `<path d="M5 ${y}h22v4H5z" fill="#c78d5c"/><path d="M8 ${y + 4}v7M24 ${y + 4}v7"/>`;
const carousel = '<path d="M21 14 33 5l12 9z" fill="#ff8f7d"/><path d="M25 14v14M33 14v14M41 14v14"/><path d="M22 28h22v4H22z" fill="#ffe9b8"/>';
const wheel = (x, y) => `<path d="M${x} ${y}l-7 19M${x} ${y}l7 19"/><circle cx="${x}" cy="${y}" r="12"/>`
  + `<circle cx="${x}" cy="${y - 12}" r="3" fill="#ff8f7d"/><circle cx="${x + 12}" cy="${y}" r="3" fill="#5fc4ee"/>`
  + `<circle cx="${x - 12}" cy="${y}" r="3" fill="#8bd3a0"/><circle cx="${x}" cy="${y}" r="3" fill="#ffd23e"/>`;
const star = (x, y, colour) => `<path d="M${x} ${y - 7}v4M${x} ${y + 3}v4M${x - 7} ${y}h4M${x + 3} ${y}h4M${x - 5} ${y - 5}l3 3M${x + 2} ${y + 2}l3 3`
  + `M${x + 5} ${y - 5}l-3 3M${x - 2} ${y + 2}l-3 3" stroke="${colour}" stroke-width="2.4"/>`;
const drop = (x, y) => `<path d="M${x} ${y}c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z" fill="#5fc4ee"/>`;

const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#173f45" stroke="none"/>`;

export default {
  /* The faces of the three, for their cards: the bent ear and the dark scarf, the pointed hood, the straw hat. */
  'face-rabbit': '<path d="M15 19c-4-5-6-16-1-17s7 9 7 16" fill="#fff6da"/><path d="M28 18c1-7 5-12 9-11s2 6-2 8l8 4c1 4-5 4-11 2" fill="#fff6da"/>'
    + `<ellipse cx="24" cy="28" rx="15" ry="13" fill="#fff6da"/>${dot(18, 26)}${dot(30, 26)}`
    + '<path d="M8 31c8 5 24 5 32 0l1 8c-9 7-25 7-34 0z" fill="#8a3436"/><path d="M33 14l8-4v9zM33 14l-6-5-1 8z" fill="#5fc4ee"/>',
  'face-mouse': '<circle cx="10" cy="19" r="8" fill="#b9c2d6"/><circle cx="38" cy="19" r="8" fill="#b9c2d6"/>'
    + '<path d="M9 40C6 24 17 13 30 1c0 10 12 18 9 39-8 8-22 8-30 0z" fill="#ffd23e"/>'
    + `<ellipse cx="24" cy="30" rx="11" ry="11" fill="#c8d0e2"/>${dot(20, 28)}${dot(28, 28)}<circle cx="24" cy="35" r="3" fill="#ff9fb4"/>`,
  'face-mole': `<ellipse cx="24" cy="30" rx="15" ry="14" fill="#8595ae"/>${dot(19, 25)}${dot(29, 25)}`
    + '<path d="M24 34c-5-3-13 0-16 7 6-1 12-1 16-4 4 3 10 3 16 4-3-7-11-10-16-7z" fill="#fff8ea"/>'
    + '<ellipse cx="24" cy="31" rx="4" ry="3.4" fill="#ff7f9c"/><path d="M14 17c0-15 20-15 20 0z" fill="#ffe08a"/>'
    + '<path d="M4 19c6-4 34-4 40 0-6 4-34 4-40 0z" fill="#ffe08a"/><path d="M15 13h18" stroke="#4f9a86" stroke-width="4"/>',
  /* A bench, from which the eye goes to the carousel. */
  'wish-watch': `${carousel}${bench(33)}<path d="M10 22c4-5 9-5 12 0-3 4-8 4-12 0z" fill="#fff"/><circle cx="16" cy="22" r="2" fill="#173f45"/>`,
  'wish-icecream': `${bench(30)}<path d="M29 17l8 24 8-24z" fill="#f0b566"/>`
    + '<circle cx="37" cy="14" r="8" fill="#ff9dbb"/><circle cx="35" cy="7" r="4" fill="#fff6da"/>',
  /* The coaster, and Pip's ears beside it. */
  'wish-pip': '<path d="M3 38C8 10 18 8 23 24s10 14 16 2"/><path d="M11 38V23M23 38V25"/><path d="M3 43h40"/>'
    + '<path d="M27 16V3l8 6 8-6v13c0 6-4 9-8 9s-8-3-8-9z" fill="#ff9c3a"/><circle cx="31.500" cy="15" r="1.6" fill="#173f45"/>'
    + '<circle cx="38.500" cy="15" r="1.6" fill="#173f45"/><path d="M31 21c2 3 6 3 8 0z" fill="#fff"/>',
  'wish-sea': `${wheel(24, 17)}<path d="M2 38c5-4 8-4 11 0s7 4 11 0 8-4 11 0 6 4 11 0v8H2z" fill="#5fc4ee"/>`,
  'wish-puddles': `${drop(12, 4)}${drop(25, 9)}${drop(38, 3)}<ellipse cx="11" cy="31" rx="9" ry="4" fill="#5fc4ee"/>`
    + '<ellipse cx="24" cy="41" rx="10" ry="4.500" fill="#5fc4ee"/><ellipse cx="37" cy="31" rx="9" ry="4" fill="#5fc4ee"/>',
  'wish-lamps': `${wheel(19, 19)}<circle cx="39" cy="17" r="8.500" fill="#ffe27a" stroke="none"/><path d="M39 20v24M34 45h10"/>`
    + '<path d="M35 13h8l-2 9h-4z" fill="#ffd23e"/>',
  /* A parasol with its shadow, and the sun kept off. */
  'wish-shade': '<circle cx="39" cy="9" r="6" fill="#ffd23e"/><ellipse cx="22" cy="42" rx="19" ry="4" fill="#9bb9c4" stroke="none"/>'
    + '<path d="M22 22v20" stroke-width="3.5"/><path d="M4 23C6 11 13 6 22 6s16 5 18 17z" fill="#5fb7e8"/>',
  /* Under a tree by the pond, the sun at its highest. */
  'wish-pond': `<circle cx="24" cy="5" r="4" fill="#ffd23e"/><path d="M13 36V22"/><circle cx="13" cy="17" r="10" fill="#8bd36b"/>${bench(30)}`
    + '<ellipse cx="35" cy="40" rx="11" ry="5" fill="#5fc4ee"/>',
  'wish-fireworks': `${star(15, 11, '#ff6a55')}${star(34, 8, '#ffb020')}${star(31, 23, '#8a6bd8')}${bench(33)}`,
};
