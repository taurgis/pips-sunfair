/**
 * @file The picture of each island's park for behind the start screen (D1), and of each card a child built on (TP1):
 * taken at midday when the park is left, kept with the pictures of the photos, and thrown away when the parks are.
 */
import { loadPicture, removePicture, savePicture } from '../platform/pictures.js';
import { ISLANDS } from '../platform/save-shape.js';
import { BEGINNINGS } from '../shared/beginnings.js';
import { guard, report } from 'pips-engine/app/guard.js';

/** The name under which one is kept. No photo has such a name: theirs begin with a time. */
const nameOf = (n, card) => `park-of-island-${n}${card ? `-${card}` : ''}`;
export const PARK_PICTURES = Array.from({ length: ISLANDS }, (_, n) => nameOf(n));
/** And those of the cards: of the empty island and of each beginning, on every island. */
export const CARD_PICTURES = PARK_PICTURES.flatMap((_, n) => ['free', ...BEGINNINGS].map((card) => nameOf(n, card)));

export function createParkPictures() {
  /** Taken in this visit, and perhaps not yet in the database. @type {Map<string, Promise<Blob>>} */
  const taken = new Map();

  return {
    /**
     * @param {number} n @param {() => Promise<Blob>} make draws the park and gives its picture
     * @param {string} [card] 'free' or a beginning; none for the park of the game
     */
    left(n, make, card) {
      guard(() => {
        const picture = make();
        taken.set(nameOf(n, card), picture);
        picture.then((blob) => savePicture(nameOf(n, card), blob), report);
      });
    },
    /** @param {number} n @param {string} [card] @returns {Promise<Blob|null>} */
    of: (n, card) => taken.get(nameOf(n, card)) ?? loadPicture(nameOf(n, card)),
    /** Progress was reset or restored: these are pictures of other parks. */
    forget() {
      taken.clear();
      for (const name of [...PARK_PICTURES, ...CARD_PICTURES]) removePicture(name);
    },
  };
}
