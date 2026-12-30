/**
 * @file A drawing of each ride, for the strip while there is no picture made from its model. Told apart by
 * their outline.
 */
export default {
  carousel: '<path d="M24 3v5"/><path d="M4 18 24 7l20 11z" fill="#ff8f7d"/><path d="M24 7l-6 11h12z" fill="#fff"/>'
    + '<path d="M12 19v18M24 19v18M36 19v18"/><path d="M12 25c5 0 7 3 6 8h-7z" fill="#fff"/><path d="M36 25c-5 0-7 3-6 8h7z" fill="#ffd23e"/>'
    + '<path d="M5 37h38v7H5z" fill="#ffe9b8"/>',
  'caterpillar-train': '<path d="M3 40h42"/><circle cx="11" cy="31" r="7" fill="#8bd36b"/><circle cx="22" cy="28" r="8" fill="#a5e07c"/>'
    + '<circle cx="35" cy="24" r="10" fill="#8bd36b"/><path d="M31 15l-3-8M39 15l4-8"/><circle cx="28" cy="7" r="2.5" fill="#ffd23e"/>'
    + '<circle cx="43" cy="7" r="2.5" fill="#ffd23e"/><circle cx="32" cy="22" r="1.8" fill="#173f45"/><circle cx="39" cy="22" r="1.8" fill="#173f45"/>'
    + '<path d="M32 28c2 2 5 2 7 0"/><circle cx="11" cy="39" r="3" fill="#fff"/><circle cx="24" cy="39" r="3" fill="#fff"/>'
    + '<circle cx="36" cy="39" r="3" fill="#fff"/>',
  teacups: '<ellipse cx="24" cy="38" rx="21" ry="7" fill="#fff"/><path d="M9 15h26c0 13-4 21-13 21S9 28 9 15z" fill="#7fd0f0"/>'
    + '<path d="M35 19c10-2 10 11-3 11"/><path d="M11 22c8 3 14 3 22 0" stroke="#fff" stroke-width="4"/>'
    + '<path d="M17 9c-2-3 2-4 0-7M26 9c-2-3 2-4 0-7"/>',
  'sunflower-wheel': '<path d="M24 22 13 45M24 22l11 23M9 45h30"/><circle cx="24" cy="20" r="15"/><path d="M24 5v30M9 20h30M13 9l22 22M35 9 13 31"/>'
    + '<circle cx="24" cy="20" r="7" fill="#8a5a2b"/><circle cx="24" cy="20" r="3" fill="#ffd23e"/>'
    + '<circle cx="24" cy="5" r="4" fill="#ff8f7d"/><circle cx="39" cy="20" r="4" fill="#5fc4ee"/><circle cx="24" cy="35" r="4" fill="#c79bf0"/>'
    + '<circle cx="9" cy="20" r="4" fill="#8bd3a0"/>',
  'chair-swing': '<path d="M24 45V18M16 45h16"/><path d="M13 19 8 31M35 19l5 12M24 21v10"/>'
    + '<path d="M7 17c1-8 8-12 17-12s16 4 17 12c-4 3-10 4-17 4s-13-1-17-4z" fill="#ffd23e"/>'
    + '<path d="M18 6c-3 5-4 9-4 13M30 6c3 5 4 9 4 13" stroke="#ff6a55" stroke-width="4"/>'
    + '<circle cx="8" cy="34" r="4" fill="#5fc4ee"/><circle cx="24" cy="34" r="4" fill="#ff6a55"/><circle cx="40" cy="34" r="4" fill="#5fc4ee"/>',
  'swing-boat': '<path d="M8 45 24 7l16 38"/><circle cx="24" cy="7" r="4" fill="#ffd23e"/><path d="M24 9 6 27M24 9l18 18"/>'
    + '<path d="M3 24c3 11 11 16 21 16s18-5 21-16c-6 5-13 7-21 7S9 29 3 24z" fill="#ff6a55"/>'
    + '<path d="M9 33l5 2 5-2 5 2 5-2 5 2 5-2" stroke="#fff" stroke-width="2"/>'
    + '<circle cx="15" cy="25" r="3.500" fill="#fff"/><circle cx="24" cy="26" r="3.500" fill="#ffd23e"/><circle cx="33" cy="25" r="3.500" fill="#8bd36b"/>',
  'swan-pond': '<path d="M3 35c6-4 12-4 21 0s15 4 21 0v9H3z" fill="#5fc4ee"/>'
    + '<path d="M9 27c3 12 25 13 32-1-7 1-12-3-19-1 0-6 6-9 4-15-2-6-11-6-12 1 4-1 6 1 4 5-3 4-9 5-9 11z" fill="#fff"/>'
    + '<path d="M14 11l-7 3 7 2z" fill="#ff9c3a"/><circle cx="18" cy="9" r="1.6" fill="#173f45"/>',
  'lily-boats': '<path d="M3 35c6-4 12-4 21 0s15 4 21 0v9H3z" fill="#5fc4ee"/>'
    + '<path d="M4 25h34c4 0 6-3 6-6 3 9-4 17-12 17H15C9 36 5 31 4 25z" fill="#8bd36b"/><path d="M10 30h24"/>'
    + '<path d="M40 19c-5-2-5-9-1-13 4 4 5 11 1 13z" fill="#ff9dbb"/><path d="M13 25v-6h16v6" fill="#ffe9b8"/>',
  'giraffe-slide': '<path d="M4 45h40"/><path d="M12 45V20c0-6 3-9 8-10l4 5c-3 1-4 3-4 6v24z" fill="#ffcf4d"/>'
    + '<path d="M13 9c2-7 12-6 14-1l-3 8c-4 3-10 2-12-1z" fill="#ffcf4d"/><path d="M16 4l-1-3M23 4l2-3"/><circle cx="20" cy="9" r="1.6" fill="#173f45"/>'
    + '<path d="M20 22c6 4 10 16 24 22" stroke="#5fb7e8" stroke-width="7"/><path d="M20 22c6 4 10 16 24 22"/>'
    + '<circle cx="15" cy="27" r="2" fill="#c78d5c"/><circle cx="17" cy="37" r="2.5" fill="#c78d5c"/>',
  'story-corner': '<path d="M6 40V12l6-6h24l6 6v28z" fill="#aee0ee"/><path d="M6 12c6 2 8 10 6 20H6zM42 12c-6 2-8 10-6 20h6z" fill="#ff6a55"/>'
    + '<path d="M24 24c6 0 9 4 9 7s-4 8-9 8-9-5-9-8 3-7 9-7z" fill="#fff3da"/><path d="M24 24c-2-5-5-7-7-7M24 24c1-6 3-8 6-9M24 24v-9"/><path d="M4 41h40"/>',
  'sun-clock': '<path d="M21 26h6l2 19H19z" fill="#a8744d"/><path d="M13 16h22v13H13z" fill="#e0a86a"/><path d="M4 18 24 3l20 15z" fill="#ff6a55"/>'
    + '<circle cx="24" cy="21" r="6.500" fill="#ffd23e"/><circle cx="24" cy="21" r="3.500" fill="#fff6da" stroke="none"/><path d="M24 21v-3M24 21l2 1"/>'
    + '<path d="M7 16v13M41 16v13"/><path d="M3 30c0-4 8-4 8 0l-1 7H4zM37 30c0-4 8-4 8 0l-1 7h-6z" fill="#c78d5c"/><path d="M12 45h24"/>',
  coaster: '<path d="M3 40C9 8 19 6 24 22s12 18 21-9"/><path d="M11 40V22M24 41V23M36 41V32"/><path d="M3 45h42"/>'
    + '<path d="M9 9l13-5 4 8-13 6z" fill="#ff6a55"/><circle cx="13" cy="17" r="2.5" fill="#fff"/><circle cx="23" cy="13" r="2.5" fill="#fff"/>',
  'moon-ferry': '<path d="M3 40c6-4 12-4 21 0s15 4 21 0v5H3z" fill="#5fc4ee"/>'
    + '<path d="M7 29h15v3c0 4-3 6-7 6h-3c-3 0-5-3-5-6zM25 29h16c0 5-3 9-8 9h-3c-3 0-5-2-5-6z" fill="#c98a4e"/><path d="M5 29h18M24 29h19"/>'
    + '<circle cx="42" cy="23" r="3" fill="#ffe98a"/><path d="M29 4c-7 1-11 7-10 13 2 7 11 9 16 4-7 1-12-8-6-17z" fill="#ffd23e"/>'
    + '<path d="M13 25v-4M33 25v-4"/>',
  elephant: '<path d="M9 14c-8 2-8 21 4 21M39 14c8 2 8 21-4 21" fill="#f7b6c2"/>'
    + '<path d="M12 18c0-19 24-19 24 0v11c0 4-3 6-6 6l1 6c2 5 6 4 7 1 2 1 1 7-5 7s-9-5-9-13c-6 0-12-2-12-7z" fill="#b9c4cf"/>'
    + '<circle cx="18" cy="21" r="2" fill="#173f45"/><circle cx="30" cy="21" r="2" fill="#173f45"/><path d="M17 33l-3 6M31 33l3 5"/>',
  moonflower: '<path d="M24 38C11 38 3 28 3 17c7 1 12 5 14 11-2-10 1-18 7-25 6 7 9 15 7 25 2-6 7-10 14-11 0 11-8 21-21 21z" fill="#ff9dbb"/>'
    + '<path d="M11 36h26l-5 9H16z" fill="#8bd36b"/><circle cx="24" cy="31" r="4" fill="#ffd23e"/>'
    + '<circle cx="9" cy="8" r="1.8" fill="#ffd23e"/><circle cx="39" cy="6" r="1.8" fill="#ffd23e"/>',
};
