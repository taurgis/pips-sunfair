/** @file A drawing of each thing of green and decoration, for the strip while there is no picture made from its model. */

const GROUND = '<path d="M5 45h38"/>';
const trunk = (colour = '#a8744d') => `<path d="M21 26h6v19h-6z" fill="${colour}"/>`;
const leaves = '<path d="M24 41c-8 1-12-3-13-8 7-1 12 2 13 8zM24 38c8 1 12-3 13-8-7-1-12 2-13 8z" fill="#6cc35a"/>';
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const dots = (places, r, fill) => places.map(([x, y]) => dot(x, y, r, fill)).join('');
/** A small flower of five petals round a heart. */
const bloom = (x, y, r, petal, heart) => dots([0, 1, 2, 3, 4].map((i) => [
  Math.round((x + Math.sin(i * 1.2566) * r) * 10) / 10, Math.round((y - Math.cos(i * 1.2566) * r) * 10) / 10,
]), r * 0.8, petal) + dot(x, y, r * 0.7, heart);

export default {
  tree2: trunk('#fff') + '<path d="M21 30h3M24 36h3M21 41h3"/>'
    + '<ellipse cx="24" cy="16" rx="12" ry="13" fill="#a5d86a"/><path d="M24 12v17M24 20l-5-4M24 25l5-4"/>' + GROUND,
  willow: trunk() + '<path d="M5 35C3 16 12 4 24 4s21 12 19 31l-5-5-4 6-4-6-6 6-6-6-4 6-4-6z" fill="#8fc95a"/>'
    + '<path d="M13 18v11M20 13v17M28 13v17M35 18v11"/>' + GROUND,
  stonepine: '<path d="M22 19h4v26h-4z" fill="#a8744d"/><path d="M24 30 14 20M24 26l9-7"/>'
    + '<path d="M3 20C4 10 13 5 24 5s20 5 21 15z" fill="#3f8f5a"/>' + GROUND,
  spruce: '<path d="M21 38h6v7h-6z" fill="#a8744d"/><path d="M24 3l10 13h-5l10 11h-6l10 12H5l10-12H9l10-11h-5z" fill="#2f7d4f"/>' + GROUND,
  bandstand: '<path d="M24 3v5"/><path d="M4 19C8 11 15 8 24 8s16 3 20 11c-3 3-7 3-10 0-3 3-7 3-10 0-3 3-7 3-10 0-3 3-7 3-10 0z" fill="#ff8f7d"/>'
    + '<path d="M9 21v16M39 21v16"/><path d="M5 37h38v8H5z" fill="#ffe9b8"/><ellipse cx="20" cy="32" rx="4" ry="3" fill="#173f45"/>'
    + '<path d="M24 32V23c4 1 7 3 6 7"/>',
  hedge: '<path d="M3 45V20c0-3 2-4 4-4h34c2 0 4 1 4 4v25z" fill="#5aa84a"/><path d="M10 23l4 4M22 33l4 4M31 22l4 4M36 35l4 4M11 36l4 4"/>',
  topiary: '<path d="M16 36h16l-3 10H19z" fill="#d9764a"/><g fill="#4e9a50"><ellipse cx="24" cy="30" rx="14" ry="5.500" transform="rotate(-12 24 30)"/>'
    + '<ellipse cx="24" cy="19" rx="10" ry="5" transform="rotate(-12 24 19)"/><ellipse cx="25" cy="8" rx="6" ry="5"/></g>',
  rose: '<path d="M24 26v19"/>' + leaves + '<circle cx="24" cy="16" r="13" fill="#ff6f61"/>'
    + '<path d="M24 16c3-1 4 3 1 4s-6-2-4-5 8-4 9 1-2 10-8 9-9-7-6-12"/>',
  hydrangea: '<path d="M22 37C13 46 5 43 3 37c7-6 14-5 19 0zM26 37c9 9 17 6 19 0-7-6-14-5-19 0z" fill="#6cc35a"/>'
    + '<circle cx="24" cy="21" r="17" fill="#8fc1f4"/><g stroke-width="1.200">' + [[18, 13], [31, 14], [14, 25], [25, 23], [34, 27], [24, 33]]
    .map(([x, y]) => bloom(x, y, 2.8, '#fff', '#8fc1f4')).join('') + '</g>',
  daisies: '<path d="M11 45V30M25 45V18M38 45V32M5 45c2-4 3-5 5-6M31 45c0-4 2-6 4-7"/>'
    + bloom(11, 27, 5, '#fff', '#ffc62e') + bloom(25, 14, 6, '#fff', '#ffc62e') + bloom(38, 30, 4.5, '#fff', '#ffc62e') + GROUND,
  lavender: '<path d="M22 45 10 20M24 45V14M26 45l12-25"/>'
    + dots([[10, 19], [8.500, 13], [7.500, 7.500], [24, 13], [24, 7], [38, 19], [39.500, 13], [40.500, 7.500]], 3.4, '#a67be0') + GROUND,
  foxglove: '<path d="M27 45V14c0-6-3-9-8-9"/><g fill="#e06ab0"><path d="M27 17c-7-1-11 2-12 8 5 2 10 0 12-8z"/>'
    + '<path d="M27 28c-7-1-11 2-12 9 5 2 11-1 12-9z"/><path d="M27 12c5-1 9 1 10 7-4 2-8 0-10-7z"/><path d="M27 25c5-1 9 1 10 7-4 2-8 0-10-7z"/></g>'
    + '<path d="M27 45c6 0 10-2 12-7-6-1-10 2-12 7z" fill="#6cc35a"/>' + GROUND,
  pond: '<path d="M8 24V9M13 23V13M40 24V12" stroke="#3f9c55"/><ellipse cx="24" cy="32" rx="21" ry="12" fill="#5fc4ee"/>'
    + '<path d="M17 33l11-3c-1-6-20-6-20 1 1 6 17 7 19 0z" fill="#6cc35a"/>' + bloom(33, 34, 3.6, '#ffb9cd', '#ffd23e'),
  spout: '<path d="M24 35V9M24 10c-7 0-11 7-11 16M24 10c7 0 11 7 11 16" stroke="#2f9de0" stroke-width="3"/>'
    + dots([[13, 30], [35, 30], [24, 5]], 2.2, '#8fdcf2') + '<path d="M4 34h40l-6 11H10z" fill="#d3dadd"/>',
  pennants: '<path d="M2 9q22 18 44 0"/><path d="M5 12l9 5-7 9z" fill="#ff6f61"/><path d="M15 17l9 1-4 12z" fill="#ffd23e"/>'
    + '<path d="M25 18l9-2-3 12z" fill="#5fc4ee"/><path d="M36 15l8-4-1 13z" fill="#8bd36b"/>',
  bunch: '<path d="M14 21l10 21M24 18v24M34 22 24 42"/><ellipse cx="11" cy="16" rx="8" ry="10" fill="#ff6f61"/>'
    + '<ellipse cx="37" cy="17" rx="8" ry="10" fill="#5fc4ee"/><ellipse cx="24" cy="11" rx="8" ry="10" fill="#ffd23e"/>'
    + '<path d="M19 40h10l2 6H17z" fill="#8a5a34"/>',
  lights: '<path d="M6 45V7M42 45V7M2 45h8M38 45h8"/><path d="M6 10q18 22 36 0"/>'
    + dots([[12, 19], [19, 24], [29, 24], [36, 19]], 3.6, '#ffe27a') + '<path d="M12 29v4M24 32v4M36 29v4"/>',
  lantern: '<path d="M24 2v5"/><path d="M5 18c8-2 13-6 19-11 6 5 11 9 19 11z" fill="#b9c0c6"/><path d="M14 18h20v13H14z" fill="#d3dadd"/>'
    + '<path d="M19 21h10v7H19z" fill="#ffd23e"/><path d="M11 31h26v5H11zM19 36h10v5H19zM12 41h24v5H12z" fill="#b9c0c6"/>',
  planter: '<path d="M11 28V19M24 28V14M37 28V19" stroke="#3f9c55"/>' + bloom(11, 17, 5, '#ff6f61', '#ffd23e') + bloom(24, 12, 6, '#c79bf0', '#ffd23e')
    + bloom(37, 17, 5, '#ffd23e', '#fff') + '<path d="M4 28h40l-4 17H8z" fill="#c78d5c"/><path d="M6 35h36"/>',
  pinwheel: '<path d="M24 20v26"/><path d="M24 20V3c10 1 11 11 0 17z" fill="#ff6f61"/><path d="M24 20h17c-1 10-11 11-17 0z" fill="#ffd23e"/>'
    + '<path d="M24 20v17c-10-1-11-11 0-17z" fill="#5fc4ee"/><path d="M24 20H7c1-10 11-11 17 0z" fill="#8bd36b"/>' + dot(24, 20, 2.5, '#fff'),
  birdhouse: '<path d="M22 31h4v14h-4z" fill="#a8744d"/><path d="M12 14h24v18H12z" fill="#ffe9b8"/><path d="M7 17 24 3l17 14z" fill="#5fb7e8"/>'
    + dot(24, 21, 4.5, '#173f45') + '<path d="M24 29h.100M19 29h10"/>' + GROUND,
  signpost: '<path d="M22 4h4v41h-4z" fill="#a8744d"/><path d="M10 8h26l7 6-7 6H10z" fill="#ffe9b8"/><path d="M38 24H12l-7 6 7 6h26z" fill="#fff"/>'
    + '<path d="M18 10l1.500 3h3l-2.500 2 1 3-3-2-3 2 1-3-2.500-2h3z" fill="#ffc62e"/>' + dot(31, 30, 3.5, '#ff6f61') + GROUND,
};
