/** @file The drawings of the screen itself: tabs, the cart and bench, the cards, the weather of tomorrow. */

const face = (mouth) => '<circle cx="24" cy="24" r="19" fill="#ffd23e"/><circle cx="17" cy="20" r="2.500" fill="#173f45" stroke="none"/>'
  + '<circle cx="31" cy="20" r="2.500" fill="#173f45" stroke="none"/>' + mouth;
const sun = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffd23e"/>`;
const CLOUD = 'M12 36a9 9 0 0 1 1-18 12 12 0 0 1 23 1 8.500 8.500 0 0 1 0 17z';

export default {
  // A faster day: two arrows, and three for the fastest.
  fast: '<path d="M8 11l15 13L8 37zM25 11l15 13-15 13z" fill="#173f45"/>',
  faster: '<path d="M4 13l12 11L4 35zM18 13l12 11-12 11zM32 13l12 11-12 11z" fill="#173f45"/>',
  // The tabs.
  rides: '<path d="M5 19 24 6l19 13z" fill="#ff8f7d"/><path d="M24 6l-6 13h12z" fill="#fff"/><path d="M11 20v18M24 20v18M37 20v18"/>'
    + '<path d="M5 38h38v6H5z" fill="#ffe9b8"/>',
  stalls: '<path d="M10 22h28v22H10z" fill="#fff3d6"/><path d="M5 22 11 8h26l6 14z" fill="#5fb7e8"/><path d="M19 8l-2 14h7V8M31 8l2 14h-9" fill="#fff"/>'
    + '<path d="M7 33h34v7H7z" fill="#c78d5c"/>',
  green: '<path d="M21 28h6v16h-6z" fill="#a8744d"/><circle cx="24" cy="18" r="14" fill="#6cc35a"/><path d="M16 17c1-5 4-7 8-7M8 44h32"/>',
  path: '<path d="M12 45C6 33 30 24 20 3h12c10 21-14 30-6 42z" fill="#e6cfa3"/><path d="M20 38l5-1M22 29l5-3M25 19l5 0M22 10h5"/>',
  track: '<path d="M3 42C10 8 20 8 24 24s13 17 21-9"/><path d="M11 42V22M36 42V33"/><path d="M29 40l9-12 7 6-9 12z" fill="#fff"/>'
    + '<path d="M29 40l-3 6 7-1"/>',
  // The button that opens the tray: a hammer.
  build: '<path d="M27 19 11 38a4 4 0 0 0 6 5L33 25" fill="#d9a15b"/><path d="M18 11c5-5 12-6 17-3l-3 4 9 8-7 8-8-8-4 1z" fill="#a9c4cc"/>',
  // How it works: an open book with a question mark.
  guide: '<path d="M24 14C18 9 10 9 4 11v28c6-2 14-2 20 3 6-5 14-5 20-3V11c-6-2-14-2-20 3z" fill="#fff8ea"/><path d="M24 14v28"/>'
    + '<path d="M30.500 21c0-6 9-6 9 0 0 4-4.500 3.500-4.500 8" stroke-width="3.400"/><circle cx="35" cy="34" r="1.400" fill="#173f45"/>',
  // For the book: take back, move what stands, and look round.
  undo: '<path d="M14 18h17a11 11 0 0 1 0 22H18" stroke-width="5"/><path d="M19 8 8 18l11 10" stroke-width="5"/>',
  move: '<path d="M24 5v38M5 24h38"/><path d="M18 11l6-7 6 7zM18 37l6 7 6-7zM11 18l-7 6 7 6zM37 18l7 6-7 6z" fill="#8bd3a0"/>',
  look: '<circle cx="12" cy="30" r="9" fill="#7fd0f0"/><circle cx="36" cy="30" r="9" fill="#7fd0f0"/>'
    + '<path d="M21 28h6M7 23l4-13h6l3 14M41 23l-4-13h-6l-3 14"/>',
  // Pip's backpack.
  bag: '<path d="M17 13v-2a7 7 0 0 1 14 0v2"/><path d="M10 24a11 11 0 0 1 11-11h6a11 11 0 0 1 11 11v16a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#ff8f6b"/>'
    + '<path d="M16 29h16v10H16z" fill="#ffc53d"/><path d="M16 33h16M24 32v3M18 21h12"/>',
  // What is left, and who is free.
  cart: '<path d="M5 14h34l-4 20H10z" fill="#ffb845"/><path d="M39 14l2-7h5"/><circle cx="14" cy="41" r="4.500" fill="#fff"/>'
    + '<circle cx="31" cy="41" r="4.500" fill="#fff"/><path d="M13 14l3 20M24 14v20M33 14l-2 20"/>',
  friend: '<path d="M9 18 6 4l13 7M39 18l3-14-13 7" fill="#f29a4a"/><path d="M8 24c0-10 7-15 16-15s16 5 16 15c0 12-8 19-16 19S8 36 8 24z" fill="#f29a4a"/>'
    + '<path d="M12 29c4-1 8-4 9-8 2 4 4 5 6 5l3-5c2 4 5 7 8 8-2 8-8 13-14 13s-10-5-12-13z" fill="#fff3d6"/>'
    + '<circle cx="18" cy="23" r="2.200" fill="#173f45"/><circle cx="30" cy="23" r="2.200" fill="#173f45"/><path d="M21 32l3 2 3-2z" fill="#173f45"/>',
  // One of a kind: the bow on a present.
  bow: '<path d="M22 21C14 8 3 9 4 17s10 9 18 7zM26 21c8-13 19-12 18-4s-10 9-18 7z" fill="#ff7d8f"/>'
    + '<path d="M20 27 13 43l7-3 4 5 1-17zM28 27l7 16-7-3-4 5-1-17z" fill="#ff7d8f"/><circle cx="24" cy="23" r="6" fill="#ffd23e"/>',
  // The cards.
  glad: face('<path d="M14 28c3 12 17 12 20 0z" fill="#fff"/>'),
  heart: '<path d="M24 42C6 30 4 18 9 12c5-6 12-4 15 3 3-7 10-9 15-3s3 18-15 30z" fill="#ff7d8f"/>',
  cloud: `<path d="${CLOUD}" fill="#dfeaf6"/>`,
  blow: `<g transform="translate(8 -2) scale(.85)"><path d="${CLOUD}" fill="#dfeaf6"/></g><path d="M3 34h13c6 0 6-8 1-8M3 41h24c7 0 7 8 1 8M6 27h5"/>`,
  sunrise: '<path d="M10 34a14 14 0 0 1 28 0z" fill="#ffd23e"/><path d="M3 34h42M10 42h28M24 4v10M20 9l4-5 4 5M8 16l5 5M40 16l-5 5"/>',
  plain: sun(24, 24, 11) + '<path d="M24 3v6M24 39v6M3 24h6M39 24h6M9 9l4 4M35 35l4 4M39 9l-4 4M13 35l-4 4"/>',
  back: sun(27, 30, 10) + '<path d="M27 12v4M45 30h-4M40 17l-3 3M14 17l3 3"/><path d="M6 8c10-7 22-6 30 0" /><path d="M6 8l1 9M6 8l9 1"/>',
  stop: '<path d="M5 23 24 7l19 16M10 20v24h28V20" fill="#fff3d6"/><path d="M20 44V30h8v14" fill="#7fd0f0"/>',
  // The card of a ride or stall: open it further, and who stands in line.
  more: '<path d="M10 30 24 16l14 14" stroke-width="7"/>',
  queue: '<circle cx="9" cy="17" r="5.500" fill="#ffd23e"/><circle cx="24" cy="17" r="5.500" fill="#8bd3a0"/><circle cx="39" cy="17" r="5.500" fill="#7fd0f0"/>'
    + '<path d="M3 39c0-18 12-18 12 0zM18 39c0-18 12-18 12 0zM33 39c0-18 12-18 12 0z" fill="#fff"/>',
  // Pip's words.
  eye: '<path d="M3 24c10-18 32-18 42 0-10 18-32 18-42 0z" fill="#fff"/><circle cx="24" cy="24" r="8" fill="#173f45"/>'
    + '<circle cx="27" cy="21" r="2.500" fill="#fff" stroke="none"/>',
  smile: face('<path d="M14 29c5 8 15 8 20 0"/>'),
  moon: '<path d="M38 33A19 19 0 0 1 20 5a20 20 0 1 0 25 25c-2 2-4 3-7 3z" fill="#fff3c9"/>',
  sea: '<path d="M4 16c6-6 8 6 14 0s8 6 14 0 8 4 12 0M4 27c6-6 8 6 14 0s8 6 14 0 8 4 12 0M4 38c6-6 8 6 14 0s8 6 14 0 8 4 12 0" stroke="#2b76d8"/>',
  room: '<path d="M6 16V6h10M32 6h10v10M42 32v10H32M16 42H6V32"/><path d="M16 16l16 16M32 16 16 32" />',
  line: '<path d="M5 36C12 8 22 44 30 22s10-6 13-10" stroke-dasharray="4 6"/><circle cx="5" cy="38" r="3" fill="#ffd23e"/>',
  road: '<path d="M12 45 18 3h12l6 42z" fill="#e6cfa3"/><path d="M14 24h20" stroke="#e8462f" stroke-width="6"/>',
  gift: '<path d="M8 20h32v24H8z" fill="#c79bf0"/><path d="M5 12h38v8H5z" fill="#e2c8fa"/><path d="M24 12v32M24 12c-12-1-10-12 0 0 10-12 12-1 0 0"/>',
  // The sun on its arc.
  night: '<path d="M33 32A16 16 0 0 1 18 8a17 17 0 1 0 22 21c-2 2-4 3-7 3z" fill="#fff3c9"/>',
  pause: '<path d="M16 10v28M32 10v28" stroke-width="7"/>',
  round: '<g data-needle transform="translate(24 27) scale(1 .56) rotate(45)">'
    + '<path d="M-12-12h24v24h-24z" fill="#8ed36b"/><path d="M-4.500 12v-8h9v8" fill="#ff6b57"/></g>'
    + '<path d="M9 12.500C17 4 31 4 39 12.500" stroke-width="4.200"/><path d="M40.500 4.500v9h-9" stroke-width="4.200"/>',
  photo: '<path d="M5 14h9l4-6h12l4 6h9v28H5z" fill="#fff"/><circle cx="24" cy="27" r="9" fill="#7fd0f0"/><circle cx="24" cy="27" r="3.500" fill="#173f45"/>',
  album: '<path d="M8 6h30a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3H8z" fill="#c78d5c"/><path d="M15 12h20v18H15z" fill="#bfe8f6"/>'
    + '<path d="M18 27l6-8 4 5 3-3 2 6z" fill="#6cc35a"/><path d="M8 6v36M15 36h18"/>',
  along: '<path d="M3 38h42"/><path d="M6 20h30c6 0 8 6 8 12H6z" fill="#ff6a55"/><circle cx="17" cy="14" r="7" fill="#f29a4a"/>'
    + '<path d="M12 10l-1-7 7 4M22 10l1-7-7 4" fill="#f29a4a"/><circle cx="14" cy="36" r="5" fill="#fff"/><circle cx="35" cy="36" r="5" fill="#fff"/>',
};
