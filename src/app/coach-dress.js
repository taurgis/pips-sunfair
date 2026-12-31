/**
 * @file The play screen as it is on this day: the strip and the buttons cut to what belongs to it, the picture with
 * Pip's words, and what is new wiggling once.
 */
import { buttonsOn, itemsOn } from '../shared/first-days.js';
import { bubbleArt } from '../ui/play/coach.js';
import { foodStands } from './coach-lessons.js';

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk
 * @param {{ learnt(name: string): boolean, onStrip(tab: string|null, chosen: any): void, onGuest(): void }} pip
 */
export function createDresser(desk, { learnt, onStrip, onGuest }) {
  /** The picture of the line in the bubble. @type {Node|null} */
  let art = null;
  /** What has wiggled in this park. @type {Set<string>} */
  const wiggled = new Set();
  /** What is new and folded away in the tray: it wiggles when the tray shows it. @type {Set<string>} */
  const folded = new Set();
  const root = () => desk.ui?.root ?? null;
  const island = () => (desk.island?.free ? 'free' : 'home');

  /** The play screen draws its bubble anew when a button changes: the picture of the line goes back in. */
  function paint() {
    const slot = art ? /** @type {HTMLElement|null} */ (root()?.querySelector?.('.play-say-art') ?? null) : null;
    if (slot && slot.firstChild !== art) slot.replaceChildren(art);
  }

  /** @param {import('../contracts.js').PlayUi} ui */
  function dress(ui) {
    const { strip, buttons, say, guest } = ui;
    ui.strip = (next, items, chosen, shut) => {
      onStrip(next, chosen);
      strip(next, desk.park ? itemsOn(items, desk.park.state.day, island()) : items, chosen, shut);
      unfold();
    };
    ui.buttons = (shown) => {
      const today = () => ({ day: desk.park.state.day, island: island(), t: desk.t, stall: foodStands(desk) || learnt('stall'), turned: desk.turned });
      buttons(desk.park ? buttonsOn(shown, today()) : shown);
    };
    ui.say = (line, options) => {
      say(line, options);
      art = line ? bubbleArt(line.key) : null;
      paint();
    };
    ui.guest = (card) => {
      if (card) onGuest();
      guest(card);
    };
    return ui;
  }

  /** @param {string} key a button by its `data-key` @returns {boolean} whether it wiggles for the first time now */
  function wiggleOnce(key) {
    const node = /** @type {HTMLElement|null} */ (root()?.querySelector?.(`[data-key="${key}"]`) ?? null);
    if (!node || node.hidden || wiggled.has(key)) return false;
    wiggled.add(key);
    node.classList.add('coach-wiggle');
    // The tray takes its buttons away and brings them back, and a class that stayed would wiggle them every time.
    node.addEventListener?.('animationend', () => node.classList.remove('coach-wiggle'), { once: true });
    return true;
  }

  function unfold() {
    for (const key of folded) if (wiggleOnce(key)) folded.delete(key);
  }

  /** Something new: it wiggles where it is. When it is folded away, Build wiggles for it, once. @param {string} key */
  function wiggleNew(key) {
    if (wiggleOnce(key) || wiggled.has(key)) return;
    if (!folded.has(key)) {
      folded.add(key);
      wiggled.delete('build');
    }
    // Asked every frame: a Build that is not there yet wiggles when it comes, and one that has wiggled stays still.
    wiggleOnce('build');
  }

  /** The number on the cart wiggles, where it is to be seen: on Build, or on the rides in the tray. */
  function wiggleCart() {
    for (const key of ['build', 'tab-rides']) {
      const node = /** @type {HTMLElement|null} */ (root()?.querySelector?.(`[data-key="${key}"] .play-count`) ?? null);
      if (!node || node.hidden || !node.getBoundingClientRect?.().width) continue;
      node.classList.add('coach-wiggle');
      node.addEventListener?.('animationend', () => node.classList.remove('coach-wiggle'), { once: true });
      return;
    }
  }

  function forget() {
    wiggled.clear();
    folded.clear();
  }

  return { dress, paint, wiggleOnce, wiggleNew, wiggleCart, forget };
}
