/**
 * @file The balloons over visitors: a wish or a mood, drawn flat, and `yes` for a place that is reached. The pictures of the first
 * pixel park (docs/reference/park/bake/icons.js).
 */

const INK = '#173f45';
/** The inside of each, on a square of 48. */
const ICONS = {
  hungry:
    '<path d="M15 23l9 20 9-20z" fill="#f0b566"/><circle cx="18" cy="17" r="7" fill="#ff9dbb"/>' +
    '<circle cx="30" cy="17" r="7" fill="#fff3c9"/><circle cx="24" cy="11" r="7" fill="#fff"/>',
  thirsty: '<path d="M24 5c8 11 13 17 13 24a13 13 0 0 1-26 0c0-7 5-13 13-24z" fill="#5fc4ee"/><path d="M17 30c0 4 3 7 6 7"/>',
  // The same bowl and the same cup as in the balloons of the screen (ui/play/pictures/needs.js). A heart is for who is happy.
  wc:
    '<path d="M6 4h13v21H6z" fill="#fff"/>' +
    '<path d="M6 24h36c0 10-7 15-14 15l2 6H15l1-8c-6-2-10-7-10-13z" fill="#fff"/><path d="M19 24v-3h22v3" fill="#5fc4ee"/>',
  litter:
    '<path d="M12 13L43 21L40 37L8 39z" fill="#fff"/><path d="M24 16l-3 22M34 19l-3 19" stroke="#f0584a" stroke-width="5"/>' +
    '<path d="M12 13a7 13 8 1 1-4 26a7 13 8 1 1 4-26z" fill="#c9d8de"/><path d="M4 45h40"/>',
  bored: '<path d="M10 12h13L10 28h13M27 24h11L27 38h11" stroke-width="4"/>',
  hot: '<circle cx="24" cy="24" r="10" fill="#ffd23e"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M11 11l3 3M34 34l3 3M37 11l-3 3M14 34l-3 3"/>',
  wet:
    '<path d="M13 26a8 8 0 0 1 1-15 11 11 0 0 1 20 1 7 7 0 0 1 1 14z" fill="#c4d6e6"/>' +
    '<path d="M15 32l-3 8M24 32l-3 8M33 32l-3 8" stroke="#3d8bf2"/>',
  heart: '<path d="M24 40C6 28 6 10 16 10c5 0 7 3 8 6 1-3 3-6 8-6 10 0 10 18-8 30z" fill="#ff7d8f"/>',
  yes: '<path d="M8 25l11 12L40 12" stroke-width="14"/><path d="M8 25l11 12L40 12" stroke="#5fd08a" stroke-width="7"/>',
};

/** The balloon with its string end below, as SVG on 64 by 72. */
const balloon = (inner) =>
  `<g fill="none" stroke="${INK}" stroke-width="3"><path d="M32 70l-7-11A28 28 0 1 1 39 59z" fill="#fffaf0"/>` +
  `<g transform="translate(11 11) scale(.875)">${inner}</g></g>`;

export default {
  name: 'balloons',
  set: 'common',
  /** A flat drawing instead of a solid: its box, and its size in pixels at each of the three sizes. */
  flat: {
    box: [64, 72],
    sizes: [
      [32, 36],
      [22, 25],
      [16, 18],
    ],
  },
  frames: Object.fromEntries(Object.entries(ICONS).map(([name, inner]) => [`b.${name}`, () => balloon(inner)])),
};
