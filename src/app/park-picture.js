/**
 * @file The picture of each island's park for behind the start screen (D1): taken at midday when the park is left,
 * kept with the pictures of the photos, and thrown away when the parks are.
 */
import { loadPicture, removePicture, savePicture } from '../platform/pictures.js';
import { ISLANDS } from '../platform/save-shape.js';
import { guard, report } from './guard.js';

/** The names under which they are kept. No photo has such a name: theirs begin with a time. */
export const PARK_PICTURES = Array.from({ length: ISLANDS }, (_, n) => `park-of-island-${n}`);

export function createParkPictures() {
  /** Taken in this visit, and perhaps not yet in the database. @type {Map<number, Promise<Blob>>} */
  const taken = new Map();

  return {
    /** @param {number} n @param {() => Promise<Blob>} make draws the park and gives its picture */
    left(n, make) {
      guard(() => {
        const picture = make();
        taken.set(n, picture);
        picture.then((blob) => savePicture(PARK_PICTURES[n], blob), report);
      });
    },
    /** @param {number} n @returns {Promise<Blob|null>} */
    of: (n) => taken.get(n) ?? loadPicture(PARK_PICTURES[n]),
    /** Progress was reset or restored: these are pictures of other parks. */
    forget() {
      taken.clear();
      for (const name of PARK_PICTURES) removePicture(name);
    },
  };
}
