/**
 * @file Coming back softly after a pause of a week or more (docs/lasting.md section 2): Pip shows the last photo, or
 * else the park as it was, and says in one line what the two of you were doing. It asks nothing and says nothing of
 * time, of where the child was or of what it missed. A tap anywhere puts it away, and is not swallowed.
 */
import { loadPicture } from '../platform/pictures.js';
import { createBackCard } from '../ui/play/back.js';
import { waited } from 'pips-engine/app/guard.js';
import { RIDES } from '../shared/catalog/index.js';

/** @typedef {import('./game.js').Desk} Desk */

/**
 * What the two were doing: laying rails, when the last thing that was put down is a coaster or a train, else building.
 * @param {import('../contracts.js').ParkState} state @returns {'rails'|'pause'} the line of ui/play/coach-words.js
 */
export function doing(state) {
  let last = null;
  for (const stay of /** @type {any[]} */ ([...state.rides, ...state.things, ...(state.trains ?? [])])) {
    if (stay.until !== undefined || stay.since === undefined) continue;
    if (!last || stay.since > last.since || (stay.since === last.since && stay.id > last.id)) last = stay;
  }
  return last && (RIDES[last.kind]?.track || last.way) ? 'rails' : 'pause';
}

/**
 * @param {Desk} desk
 * @param {{ say(event: 'rails'|'pause'): void, hush(): void, root: () => (HTMLElement|null) }} pip
 */
export function createBack(desk, { say, hush, root }) {
  let showing = false;
  /** Counts the welcomes, so that a picture that comes late is dropped. */
  let turn = 0;
  let address = '';
  const card = createBackCard(root, () => end());

  async function show(photo, mine) {
    const blob = await loadPicture(photo.id);
    if (mine !== turn || !blob) return;
    address = URL.createObjectURL(blob);
    card.show(address);
  }

  function clear() {
    showing = false;
    turn++;
    card.hide();
    if (address) URL.revokeObjectURL(address);
    address = '';
  }

  /** @returns {boolean} whether there was something to put away */
  function end() {
    if (!showing) return false;
    clear();
    hush();
    return true;
  }

  return {
    get showing() { return showing; },
    start() {
      clear();
      showing = true;
      say(doing(desk.park.state));
      const album = desk.state().save.islands[desk.island.n]?.album ?? [];
      const photo = album[album.length - 1];
      if (photo) waited(() => show(photo, turn));
    },
    end,
    /** Another park: gone without a word. */
    clear,
  };
}
