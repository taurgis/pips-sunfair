/** @file Photos: the moment goes into Pip's album, and a photo leads back to it (package PP). */
import { packPark } from '../core/park/index.js';
import { loadPicture, removePicture, savePicture } from '../platform/pictures.js';
import { clampTick } from '../shared/clock.js';
import { guard, waited } from './guard.js';

/** @typedef {import('./game.js').Desk} Desk */
const MOST = 30;

/** @param {Desk} desk */
export function createPhotos(desk) {
  /** Addresses of the pictures in the open album. */
  const urls = [];
  let taken = 0;

  const album = () => desk.state().save.islands[desk.island.n]?.album ?? [];
  const forget = () => {
    for (const url of urls.splice(0)) guard(() => URL.revokeObjectURL(url));
  };

  async function open() {
    forget();
    const photos = await Promise.all(album().map(async (photo) => {
      const blob = await loadPicture(photo.id);
      const picture = blob ? URL.createObjectURL(blob) : '';
      if (picture) urls.push(picture);
      return { id: photo.id, day: photo.day, t: photo.t, picture };
    }));
    desk.album.open(photos.reverse());
  }

  return {
    get any() { return Boolean(desk.park) && album().length > 0; },
    open,
    closed: forget,
    photo() {
      taken += 1;
      const id = `${Date.now().toString(36)}-${taken}`;
      const snapshot = {
        id, day: desk.park.state.day, t: clampTick(desk.t), camera: { ...desk.camera.value }, park: packPark(desk.park.state),
      };
      waited(async () => savePicture(id, await desk.view.picture(320, 240)));
      const all = [...album(), snapshot];
      for (const old of all.slice(0, -MOST)) waited(() => removePicture(old.id));
      desk.keep({ album: all.slice(-MOST) });
      desk.audio.sfx('photo');
      desk.buttons();
    },
    /** To the place and the hour of a photo. PP also brings back the park as it was. */
    show(id) {
      const photo = album().find((other) => other.id === id);
      if (!photo) return;
      desk.album.close();
      desk.camera.value.zoom = photo.camera.zoom;
      desk.camera.centre(photo.camera.x, photo.camera.y);
      desk.sun.turn(photo.t);
    },
    remove(id) {
      waited(() => removePicture(id));
      desk.keep({ album: album().filter((photo) => photo.id !== id) });
      desk.buttons();
      waited(open);
    },
  };
}
