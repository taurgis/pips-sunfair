/**
 * @file The pictures of the photos, in IndexedDB. The only file that touches it, and only the database
 * below: the other Pip games live on the same origin, and nothing is ever deleted as a whole.
 *
 * Every call works without the database too. A picture that it will not take is kept for this visit, and
 * a photo without its picture still leads to its moment (docs/architecture.md section 6).
 */

const DATABASE = 'pip-sunfair';
const STORE = 'photos';
/** Safari 14 and 15 could leave a database unanswered for ever. */
const PATIENCE_MS = 4000;
/** A picture newer than this is never tidied away: its photo may not be in the save that was read. */
const YOUNG_MS = 3_600_000;

/** Pictures that the database did not take. */
const memory = new Map();
/** @type {Promise<IDBDatabase>|null} */
let connection = null;

/** `promise`, or a failure when it takes too long. */
function inTime(promise) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('the database does not answer')), PATIENCE_MS);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function connect() {
  if (connection) return connection;
  const opening = inTime(new Promise((resolve, reject) => {
    // Throws where there is none, which rejects.
    const request = globalThis.indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => {
      const database = request.result;
      // A newer version of the game in another tab changes the database: this one lets go.
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => reject(request.error);
  }));
  connection = opening;
  // The next call asks again.
  opening.catch(() => {
    if (connection === opening) connection = null;
  });
  return opening;
}

/**
 * One transaction. Safari can lose its connection to the database, so a second one is opened once.
 *
 * @param {IDBTransactionMode} mode
 * @param {(store: IDBObjectStore) => (IDBRequest|void)} work
 * @returns {Promise<any>} the result of the request that `work` gave
 */
async function transact(mode, work, again = true) {
  const database = await connect();
  let transaction;
  try {
    transaction = database.transaction(STORE, mode);
  } catch (error) {
    connection = null;
    if (again) return transact(mode, work, false);
    throw error;
  }
  return inTime(new Promise((resolve, reject) => {
    const request = work(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  }));
}

/** @param {string} id @param {Blob|null} blob */
export async function savePicture(id, blob) {
  if (!blob) return;
  try {
    // As bytes: Safari has had trouble keeping a Blob itself.
    const bytes = await blob.arrayBuffer();
    await transact('readwrite', (store) => store.put({ type: blob.type, bytes, at: Date.now() }, id));
    memory.delete(id);
  } catch {
    memory.set(id, blob);
  }
}

/** @param {string} id @returns {Promise<Blob|null>} null: a photo without its picture still leads to its moment */
export async function loadPicture(id) {
  const held = memory.get(id);
  if (held) return held;
  try {
    const found = await transact('readonly', (store) => store.get(id));
    return found ? new Blob([found.bytes], { type: found.type }) : null;
  } catch {
    return null;
  }
}

/** @param {string} id */
export async function removePicture(id) {
  memory.delete(id);
  try {
    await transact('readwrite', (store) => store.delete(id));
  } catch {
    // It is tidied away another time.
  }
}

/**
 * Throws away the pictures that no photo names any more: what a full store, a second tab or starting
 * again left behind.
 *
 * @param {() => Set<string>|null} wanted asked once the pictures are being looked through, so that a
 *   photo taken just before is in it. null: nothing is thrown away
 */
export async function tidyPictures(wanted) {
  try {
    await transact('readwrite', (store) => {
      let keep;
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        if (keep === undefined) keep = wanted();
        if (!keep) return;
        if (!keep.has(cursor.key) && !(Date.now() - cursor.value?.at < YOUNG_MS)) cursor.delete();
        cursor.continue();
      };
    });
  } catch {
    // No database, no leftovers.
  }
}
