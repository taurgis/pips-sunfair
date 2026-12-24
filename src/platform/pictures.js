/**
 * @file The pictures of the photos. A stand-in until package S1: they are kept for this visit only.
 * S1 keeps them in IndexedDB, which only this file may touch.
 */
const pictures = new Map();

/** @param {string} id @param {Blob} blob */
export async function savePicture(id, blob) {
  pictures.set(id, blob);
}

/** @param {string} id @returns {Promise<Blob|null>} null: a photo without its picture still leads to its moment */
export async function loadPicture(id) {
  return pictures.get(id) ?? null;
}

/** @param {string} id */
export async function removePicture(id) {
  pictures.delete(id);
}
