/**
 * What has been measured so far, kept so that it is still there when iOS closes the page halfway. It goes into the Cache API and into the
 * address: whichever of the two is newer wins. The game's own storage is left alone.
 */
const CACHE = 'pip-sunfair-measure';
// A measurement of one section alone is kept apart, so that it does not stand in the way of the whole one.
const only = globalThis.location ? new URLSearchParams(location.search).get('only') : null;
const PLACE = only ? `./kept-${encodeURIComponent(only)}.json` : './kept.json';
const MARK = '#kept=';

/** The newer of two states, either of which may be missing or nonsense. */
export function newer(a, b) {
  const good = (s) => (s && typeof s.seq === 'number' && s.done && typeof s.done === 'object' ? s : null);
  const x = good(a), y = good(b);
  if (!x || !y) return x ?? y;
  return x.seq >= y.seq ? x : y;
}

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

async function fromCache() {
  try {
    const hit = await (await caches.open(CACHE)).match(PLACE);
    return hit ? parse(await hit.text()) : null;
  } catch {
    return null;
  }
}

const fromAddress = () => (location.hash.startsWith(MARK) ? parse(decodeURIComponent(location.hash.slice(MARK.length))) : null);

export const readKept = async () => newer(await fromCache(), fromAddress());

/** One write after the other: an older one may never land on top of a newer one. */
let writing = Promise.resolve();

export function keep(state) {
  state.seq += 1;
  const text = JSON.stringify(state);
  try {
    history.replaceState(null, '', MARK + encodeURIComponent(text));
  } catch (error) {
    console.warn('not kept in the address', error);
  }
  writing = writing.then(async () => {
    try {
      await (await caches.open(CACHE)).put(PLACE, new Response(text));
    } catch (error) {
      console.warn('not kept in the cache', error);
    }
  });
  return writing;
}

export async function forget() {
  history.replaceState(null, '', location.pathname + location.search);
  try {
    await (await caches.open(CACHE)).delete(PLACE);
  } catch (error) {
    console.warn('nothing to forget', error);
  }
}
