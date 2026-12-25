/**
 * @file Every drawing of the interface, as SVG nodes. A child who cannot read
 * yet finds a button by these.
 */

const PATHS = {
  // Moving through the game.
  play: 'M8 4.5 20 12 8 19.5Z',
  back: 'M19 12H5M11 5l-7 7 7 7',
  next: 'M5 12h14M13 5l7 7-7 7',
  chevronBack: 'M15 5l-7 7 7 7',
  chevronNext: 'M9 5l7 7-7 7',
  home: 'M4 11 12 4l8 7M6 10v10h12V10M10 20v-5h4v5',
  // What a button does.
  undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',
  // The same arrow the other way round.
  redo: 'M15 5l5 5-5 5M20 10H10a6 6 0 0 0 0 12h3',
  restart: 'M19 12a7 7 0 1 1-2.5-5.4M17 2.5V7h-4.5',
  // Two arrows round: begin anew. Not the one arrow back of `undo`.
  again: 'M5 9a7.5 7.5 0 0 1 13.2-2.5M18.5 2.5V7H14M19 15a7.5 7.5 0 0 1-13.2 2.5M5.5 21.5V17H10',
  soundOn: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  soundOff: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16 9.5l5 5M21 9.5l-5 5',
  // The gear of Pip's Pocket Forts, so that both games look the same here.
  settings: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM9 3l-.7 2.2-2 .9L4 5.5 2.5 9l1.8 1.5v3L2.5 15 4 18.5l2.3-.6 2 .9L9 21h6l.7-2.2 2-.9 2.3.6L20.5 '
    + '15l-1.8-1.5v-3l1.8-1.5L19 5.5l-2.3.6-2-.9L15 3z',
  close: 'm6 6 12 12M18 6 6 18',
  send: 'M21 3L10 14M21 3l-7 18-4-7-7-4z',
  // Settings.
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
  calm: 'M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8',
  read: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5',
  leftHand: 'M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V8.5a1.5 1.5 0 0 1 3 0V11M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1c-2 0-3.5-1-4.5-2.5L4 14.5a1.6 1.6 0 0 '
    + '1 2.5-2L9 15v-4',
  tick: 'M5 12.5l4.5 4.5L19 7.5',
  // The parts of the grown-ups corner, drawn as in Pip's Pocket Forts.
  clock: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2',
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  person: 'M10 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 9l7 1.5L19 9M12 10.5V15m0 0-3 6m3-6 3 6',
  info: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 11v6M12 7.5v.01',
  install: 'M12 3v11m-4-4 4 4 4-4M5 15v5h14v-5',
  // The volume page, drawn as there too.
  sliders: 'M6 4v16M12 4v16M18 4v16M3.8 15a2.2 2.2 0 1 0 4.4 0 2.2 2.2 0 1 0-4.4 0M9.8 8a2.2 2.2 0 1 0 4.4 0 2.2 2.2 0 1 0-4.4 0M15.8 13a2.2 2.2 0 1 0 4.4 '
    + '0 2.2 2.2 0 1 0-4.4 0',
  music: 'M9 18V6l10-2v12M4 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M14 16a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  spark: 'M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  // States and things in the game.
  check: 'M4 12.5 9.5 18 20 6.5',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  water: 'M6 4h12l-1.6 16H7.6zM6.8 11.5c1.8-1.3 3.4 1.3 5.2 0s3.4 1.3 5.2 0',
  moon: 'M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5zM15 4h5l-5 5h5',
  // Its fingertip is at (11, 2) of a 32 by 40 box; play.css counts on that.
  hand: 'M8 21V5a3 3 0 0 1 6 0v12a3 3 0 0 1 5.5 0 3 3 0 0 1 5.5 1 3 3 0 0 1 5 2v7c0 7-4 11-10 11h-2c-4 0-6-2-8-5l-7-10c-1.5-2.5 2-5 4.5-2.5z',
};

/** @typedef {keyof typeof PATHS} IconName */

/**
 * @param {IconName} name
 * @param {'home'|'play'|'prompt'|'settings'|'gate'|'beginnings'} screen whose style sheet draws it: the classes
 *   are `<screen>-icon` and `<screen>-icon--<name>`
 * @param {string} [extra] class names
 */
export function icon(name, screen, extra = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', name === 'hand' ? '0 0 32 40' : '0 0 24 24');
  svg.setAttribute('class', `${screen}-icon ${screen}-icon--${name} ${extra}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

/** The same drawing as markup, for the dialog shell. @param {IconName} name */
export const iconMarkup = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
