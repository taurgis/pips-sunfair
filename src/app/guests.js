/**
 * @file The regular guests on the screen: who comes today, the thought over each one's head, its card, and what
 * happens when a wish comes true while the child watches: a sound, a word of Pip and a photo.
 */
import { guestsToday } from '../core/wishes/arrive.js';
import { GUESTS, guestIn, parseGuest, wishDone } from '../core/wishes/index.js';
import { t } from '../i18n/index.js';
import { createSitting } from './guest-photo.js';
import { createThoughts } from '../ui/guest/index.js';
import { clearSpot, freeOf } from '../ui/play/free.js';
import { picture } from '../ui/play/pictures/index.js';

/** How high over the ground a guest's head is, in tiles. */
const HEAD = 0.55;
/** So many ticks after it came true a wish is still under way: the child who is there sees it. */
const LASTS = 100;
/** The tick at which the heart of the fireworks is open (render/sky/fireworks-look.js): the photo of that wish waits for it. */
const HEART = 1131;

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk @param {{ follow(n: number): void, readonly who: number|null }} follow
 * @param {{ photo(of?: number, made?: Blob): void, size(): number[] }} photos
 */
export function createGuests(desk, follow, photos) {
  /** @type {ReturnType<typeof createThoughts>|null} */
  let thoughts = null;
  /** The guests with a wish in the plan on the screen: their number in it, and when the wish comes true, or -1. */
  let of = { plan: null, list: /** @type {{ name: string, id: string, n: number, at: number }[]} */ ([]) };
  /** Wishes that were celebrated, so that turning back does not take the same photo again. */
  const had = new Set();
  const sitting = createSitting(desk, (n, made) => photos.photo(n, made), () => photos.size());

  function guests() {
    if (of.plan !== desk.plan) {
      const list = (desk.plan?.input.guests ?? []).map(parseGuest).filter(({ id }) => id)
        .map(({ name, wish, id }) => ({ name, id, n: guestIn(desk.plan, name), at: wishDone(name, wish, desk.plan) }))
        .filter(({ n }) => n >= 0);
      of = { plan: desk.plan, list };
    }
    return of.list;
  }

  function say(line) {
    desk.ui.say(line);
    desk.read(line);
  }

  /** A tap on a thought: who it is and what it wants; after it came true, back to that moment. */
  function tap(name) {
    const guest = guests().find((one) => one.name === name);
    if (!guest) return;
    if (guest.at >= 0 && desk.t >= guest.at + LASTS) {
      had.delete(`${desk.park.state.day} ${guest.id}`);
      desk.sun.turn(Math.max(0, guest.at - 20));
    }
    follow.follow(guest.n);
    say({ key: `guest.wish.${guest.id}` });
  }

  function celebrate(guest) {
    const key = `${desk.park.state.day} ${guest.id}`;
    if (had.has(key) || guest.at < 0 || desk.t < guest.at || desk.t >= guest.at + LASTS || desk.sun.dragging || desk.building.chosen) return;
    had.add(key);
    follow.follow(guest.n);
    desk.audio.sfx('wish');
    say({ key: 'guest.came' });
    sitting.wait(guest.n, guest.id === 'fireworks' ? HEART : 0);
  }

  function thought(guest) {
    const spot = desk.view.spotOf(guest.n, desk.t);
    const came = guest.at >= 0 && desk.t >= guest.at;
    // While somebody is walked along with, no other thought hangs over their moment.
    const quiet = !spot || follow.who !== null || desk.sun.dragging || desk.sun.rolling || desk.building.holds || desk.t >= 1200;
    thoughts.put(guest.name, quiet ? null : { wish: guest.id, came, at: /** @type {any} */ (desk.painter.toScreen(spot[0], spot[1], HEAD)) });
  }

  return {
    /** @returns {string[]} `DayInput.guests` of today; what came true yesterday counts from now */
    today() {
      if (!desk.park) return [];
      const { state } = desk.park;
      const before = JSON.stringify(state.wishes);
      const list = guestsToday(state, desk.plan);
      if (JSON.stringify(state.wishes) !== before) desk.keep();
      return list;
    },
    /** On every frame. @param {number} dt seconds */
    step(dt) {
      sitting.step(dt);
      if (!desk.plan) return thoughts?.clear();
      thoughts ??= createThoughts(desk.ui.root, picture, tap, (want, reach, others) => {
        const free = freeOf(desk.ui.root);
        return clearSpot(want, reach, free.bounds(), [...free.crowded(), ...others]);
      });
      for (const guest of guests()) {
        celebrate(guest);
        thought(guest);
      }
    },
    /** The card of a followed guest has its name, and its wishes first in its book. @param {import('../contracts.js').PlayUi} ui */
    dress(ui) {
      const { guest: show } = ui;
      ui.guest = (card) => {
        const name = card ? desk.plan?.visitor(card.n).guest : undefined;
        if (!name) return show(card);
        const today = guests().find((one) => one.name === name);
        const number = desk.park.state.wishes[name] ?? 0;
        const past = GUESTS[name].wishes.slice(0, number).map((id) => `wish-${id}`);
        const now = today ? [`wish-${today.id}`] : [];
        const came = Boolean(today) && today.at >= 0 && desk.t >= today.at;
        /* Done pages are the first ones: the wishes that came true, what was ridden, then what is still to come. */
        const book = came ? [...past, ...now, ...card.book] : [...past, ...card.book.slice(0, card.done), ...now, ...card.book.slice(card.done)];
        show({ ...card, name: t(`guest.name.${name}`), book, done: past.length + Number(came) + card.done });
        /* Their own face in the place of that of their kind. */
        desk.ui.root.querySelector('.follow-face')?.replaceChildren(picture(`face-${name}`));
      };
      return ui;
    },
  };
}
