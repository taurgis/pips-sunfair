/** @file A drawing of each stall and thing, for the strip while there is no picture made from its model. */

/** A stall with its striped roof; what it sells is drawn inside. */
const stall = (goods) => '<path d="M10 20h28v24H10z" fill="#fff3d6"/><path d="M5 20 10 6h28l5 14z" fill="#ff8f7d"/>'
  + '<path d="M18 6l-2 14h8V6zM31 6l2 14h-8" fill="#fff"/>' + goods + '<path d="M7 36h34v8H7z" fill="#c78d5c"/>';
const tree = (crown) => '<path d="M21 27h6v18h-6z" fill="#a8744d"/><path d="M12 45h24"/>' + crown;

export default {
  icecream: stall('<path d="M19 27l5 11 5-11z" fill="#f0b566"/><circle cx="24" cy="25" r="5.500" fill="#ff9dbb"/>'),
  chips: stall('<path d="M19 22l2 8M24 20v10M29 22l-2 8" stroke="#ffb400" stroke-width="3.5"/><path d="M17 28h14l-2 10H19z" fill="#e8462f"/>'),
  drinks: stall('<path d="M18 25h12l-2 13h-8z" fill="#5fc4ee"/><path d="M25 25l3-7h5"/>'),
  toilet: '<path d="M11 10h26v35H11z" fill="#f3d9a8"/><path d="M7 10 24 3l17 7z" fill="#5fb07a"/><path d="M17 17h14v28H17z" fill="#7fd0f0"/>'
    + '<path d="M19 25h5v6h-5zM19 31h11c0 4-2 6-5 6l1 3h-6z" fill="#fff"/><circle cx="28" cy="29" r="1.500" fill="#173f45"/>',
  bin: '<path d="M13 17h22l-3 27H16z" fill="#5fb07a"/><path d="M10 11h28v7H10z" fill="#8bd3a0"/><path d="M20 6h8v5h-8z" fill="#8bd3a0"/>'
    + '<circle cx="19" cy="25" r="3" fill="#fff"/><circle cx="29" cy="25" r="3" fill="#fff"/><circle cx="19" cy="25.500" r="1" fill="#173f45"/>'
    + '<circle cx="29" cy="25.500" r="1" fill="#173f45"/><path d="M17 33c4 4 10 4 14 0z" fill="#173f45"/>',
  bench: '<path d="M5 11h38v7H5zM5 23h38v7H5z" fill="#c78d5c"/><path d="M9 30v13M39 30v13M9 11v12M39 11v12" stroke-width="3.5"/>',
  parasol: '<path d="M24 25v20M16 45h16" stroke-width="3.5"/><path d="M4 25C6 11 14 5 24 5s18 6 20 20z" fill="#5fb7e8"/>'
    + '<path d="M16 25c0-10 3-18 8-20 5 2 8 10 8 20z" fill="#fff"/>',
  shelter: '<path d="M24 6 3 43h42z" fill="#ffb845"/><path d="M24 19 14 43h20z" fill="#8a5a2b"/><path d="M24 6V2l9 3-9 2"/><path d="M2 43h44"/>',
  lamp: '<path d="M24 19v26M17 45h14" stroke-width="3.5"/><path d="M16 8h16l-3 12H19z" fill="#ffe27a"/><path d="M14 8h20M24 8V3"/>'
    + '<path d="M7 13H3M41 13h4M10 22l-3 3M38 22l3 3"/>',
  tree: tree('<circle cx="24" cy="18" r="15" fill="#6cc35a"/><path d="M15 17c1-5 5-8 9-8"/>'),
  tree2: tree('<path d="M24 2c9 7 13 17 13 24 0 5-6 7-13 7s-13-2-13-7c0-7 4-17 13-24z" fill="#3f9c55"/><path d="M24 9v22M24 20l-6-5M24 26l7-6"/>'),
  pink: tree('<circle cx="14" cy="21" r="9" fill="#ff9dbb"/><circle cx="34" cy="21" r="9" fill="#ff9dbb"/><circle cx="24" cy="13" r="11" fill="#ffb9cd"/>'
    + '<circle cx="24" cy="24" r="8" fill="#ffb9cd"/><circle cx="20" cy="12" r="1.600" fill="#fff"/><circle cx="30" cy="20" r="1.600" fill="#fff"/>'),
  bush: '<path d="M4 41c-3-10 5-15 9-12-1-10 8-15 13-10 6-6 17-1 15 9 7 0 8 9 3 13z" fill="#6cc35a"/><path d="M2 41h44"/>'
    + '<path d="M16 33c2-3 4-3 6-2M29 29c2-2 4-2 6 0"/>',
  fence: '<path d="M7 14l4-5 4 5v30H7zM20 14l4-5 4 5v30h-8zM33 14l4-5 4 5v30h-8z" fill="#fff"/><path d="M2 22h44M2 34h44"/>',
  flag: '<path d="M12 45V4M6 45h14" stroke-width="3.5"/><path d="M12 6c10-6 18 8 30 2v18c-12 6-20-8-30-2z" fill="#ff6f61"/>',
  tulip: '<path d="M13 44V26M24 44V20M35 44V28" stroke="#3f9c55" stroke-width="3"/><path d="M7 16l6 5 6-5c1 8-2 11-6 11s-7-3-6-11z" fill="#ff6f61"/>'
    + '<path d="M18 9l6 5 6-5c1 9-2 12-6 12s-7-3-6-12z" fill="#ffd23e"/><path d="M29 18l6 5 6-5c1 8-2 11-6 11s-7-3-6-11z" fill="#c79bf0"/>'
    + '<path d="M3 44h42"/>',
  sun: '<path d="M24 28v17M24 38c6 0 9-3 10-7-6 0-9 2-10 7z" fill="#6cc35a"/><g fill="#ffd23e"><ellipse cx="24" cy="6" rx="5" ry="6"/>'
    + '<ellipse cx="24" cy="30" rx="5" ry="6"/><ellipse cx="12" cy="18" rx="6" ry="5"/><ellipse cx="36" cy="18" rx="6" ry="5"/>'
    + '<ellipse cx="15.500" cy="9.500" rx="5" ry="5"/><ellipse cx="32.500" cy="9.500" rx="5" ry="5"/><ellipse cx="15.500" cy="26.500" rx="5" ry="5"/>'
    + '<ellipse cx="32.500" cy="26.500" rx="5" ry="5"/></g><circle cx="24" cy="18" r="8" fill="#8a5a2b"/>',
  rock: '<path d="M3 41l7-17 10-4 6-9 11 8 8 22z" fill="#b9c0c6"/><path d="M20 20l5 10-3 11M37 19l-6 11 6 11M2 41h44"/>',
  cactus: '<path d="M19 45V9c0-7 10-7 10 0v36z" fill="#6cc35a"/><path d="M19 29h-7c-3 0-5-2-5-5V15c0-4 6-4 6 0v8h6'
    + 'M29 35h7c3 0 5-2 5-5v-9c0-4-6-4-6 0v8h-6" fill="#6cc35a"/>'
    + '<circle cx="24" cy="4" r="3" fill="#ff8fae"/><path d="M5 45h38"/>',
  redrock: '<path d="M5 45l3-14 4-2 2-12 6-7h9l4 8 2 13 2 3 1 11z" fill="#e08a4e"/><path d="M10 30h24M14 19h18"/>'
    + '<path d="M23 19l-3 8 5 6-2 12M36 45l1-10 5-3 4 5-1 8z" fill="none"/><path d="M2 45h44"/>',
  palm: '<path d="M20 45c0-12 1-21 5-29h5c-4 8-5 17-4 29z" fill="#a8744d"/>'
    + '<path d="M27 16C20 9 10 10 5 18c8-2 15-1 22-2zM27 16c7-7 17-6 20 2-8-2-13-1-20-2zM27 16c-3-10-12-13-19-11 8 3 12 6 19 11zM27 16'
    + 'c3-10 11-13 17-10-7 2-11 6-17 10z" fill="#4e9a50"/>'
    + '<circle cx="27" cy="19" r="3.500" fill="#8a5a34"/><path d="M10 45h30"/>',
  pine: '<path d="M21 37h6v8h-6z" fill="#8a5a34"/><path d="M24 3 35 18H13zM24 12l13 15H11zM24 21l15 17H9z" fill="#3f8f5a"/><path d="M8 45h32"/>',
  shroom: '<path d="M14 30h8l1 15h-10zM32 34h6l1 11h-8z" fill="#fff3d6"/><path d="M3 30c1-13 8-18 15-18s14 5 15 18z" fill="#e8462f"/>'
    + '<path d="M26 35c1-8 5-12 9-12s8 4 9 12z" fill="#e8462f"/><g fill="#fff" stroke="none"><circle cx="12" cy="23" r="2.600"/>'
    + '<circle cx="22" cy="19" r="2.600"/><circle cx="25" cy="26" r="2"/><circle cx="35" cy="29" r="2"/></g>',
};
