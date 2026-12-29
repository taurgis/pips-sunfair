/** @file Photos: the moment goes into Pip's album, and a photo leads back to it (app/past.js). */
import { readPark } from '../core/park/index.js';
import { loadPicture, removePicture, savePicture } from '../platform/pictures.js';
import { MOST_PHOTOS } from '../platform/store.js';
import { guard, waited } from 'pips-engine/app/guard.js';
import { snapshotOf } from './moment.js';

/** @typedef {import('./game.js').Desk} Desk */

/** The long side of a picture, in pixels; the short side is three quarters of it. */
const LONG = 320;

/**
 * @param {Desk} desk
 * @param {{ follow: { readonly who: number|null }, past: ReturnType<typeof import('./past.js').createPast> }} parts
 */
export function createPhotos(desk, { follow, past }) {
  /** Addresses of the pictures of the open album, by photo. @type {Map<string, string>} */
  const urls = new Map();
  let taken = 0;

  const album = () => desk.state().save.islands[desk.island.n]?.album ?? [];
  const forget = () => {
    for (const url of urls.values()) guard(() => URL.revokeObjectURL(url));
    urls.clear();
  };

  async function open() {
    forget();
    const photos = await Promise.all(album().map(async (photo) => {
      const blob = await loadPicture(photo.id);
      const picture = blob ? URL.createObjectURL(blob) : '';
      if (picture) urls.set(photo.id, picture);
      return { id: photo.id, day: photo.day, t: photo.t, picture, lost: !readPark(photo.park) };
    }));
    // The pictures come out of the store a moment later: by then the child may have gone home.
    if (desk.ui.root.hidden) return;
    desk.album.open(photos.reverse());
  }

  /** A screen held upright keeps more of what the child sees in a picture that stands upright. */
  const size = () => (window.innerHeight > window.innerWidth ? [LONG * 3 / 4, LONG] : [LONG, LONG * 3 / 4]);

  return {
    size,
    get any() { return Boolean(desk.park) && album().length > 0; },
    open,
    /** The album is shut. Who went back to a moment may still need its picture. */
    closed() {
      if (!past.active) forget();
    },
    /**
     * @param {number} [of] a portrait of this visitor, for a wish that came true
     * @param {Blob} [made] the picture of it, when it was taken already
     */
    photo(of, made) {
      taken += 1;
      const id = `${Date.now().toString(36)}-${taken}`;
      const snapshot = snapshotOf({
        park: desk.park, plan: desk.plan, t: desk.t, camera: desk.camera.value, side: desk.painter.side,
        guests: desk.plan?.input.guests ?? [], visitor: of ?? follow.who,
      }, id);
      const [width, height] = size();
      waited(async () => savePicture(id, made ?? await desk.view.picture(width, height, false, of)));
      const all = [...album(), snapshot];
      for (const old of all.slice(0, -MOST_PHOTOS)) waited(() => removePicture(old.id));
      desk.keep({ album: all.slice(-MOST_PHOTOS) });
      desk.audio.sfx('photo');
      desk.album.shot?.('');
      desk.buttons();
    },
    /** Back to the hour and place of a photo, in the park as it was then. */
    show(id) {
      const photo = album().find((other) => other.id === id);
      if (!photo) return;
      const picture = urls.get(id) ?? '';
      desk.album.close();
      past.start(photo, picture);
    },
    remove(id) {
      waited(() => removePicture(id));
      desk.keep({ album: album().filter((photo) => photo.id !== id) });
      desk.buttons();
      waited(open);
    },
  };
}
