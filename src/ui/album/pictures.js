/** @file The drawings of the album, on the grid of 48 by 48 with the ink of the series round them. Our own. */

const SVG = 'http://www.w3.org/2000/svg';

const DRAWINGS = {
  camera: '<path d="M5 14h9l4-6h12l4 6h9v28H5z" fill="#fff"/><circle cx="24" cy="27" r="9" fill="#7fd0f0"/>'
    + '<circle cx="24" cy="27" r="3.500" fill="#173f45"/>',
  album: '<path d="M8 6h30a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3H8z" fill="#c78d5c"/><path d="M15 12h20v18H15z" fill="#bfe8f6"/>'
    + '<path d="M18 27l6-8 4 5 3-3 2 6z" fill="#6cc35a"/><path d="M8 6v36M15 36h18"/>',
  // The sun turned back: to that moment.
  back: '<circle cx="27" cy="30" r="10" fill="#ffd23e"/><path d="M27 12v4M45 30h-4M40 17l-3 3M14 17l3 3"/><path d="M6 8c10-7 22-6 30 0"/>'
    + '<path d="M6 8l1 9M6 8l9 1"/>',
  // The gate of the fair: home to today.
  home: '<path d="M5 44V18C5 6 43 6 43 18v26h-8V20c0-6-22-6-22 0v24z" fill="#ffe9b8"/><path d="M2 44h44M18 12l6-6 6 6"/>',
};

/** @param {keyof typeof DRAWINGS} name */
export function picture(name) {
  const svg = document.createElementNS(SVG, 'svg');
  const attributes = {
    viewBox: '0 0 48 48', class: 'album-picture', 'aria-hidden': 'true', focusable: 'false', 'data-picture': name,
    fill: 'none', stroke: '#173f45', 'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  };
  for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value);
  svg.innerHTML = DRAWINGS[name];
  return svg;
}
