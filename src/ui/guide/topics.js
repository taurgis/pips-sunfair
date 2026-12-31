/**
 * @file What the book "How it works" tells, in its order (docs/explaining.md section 5). A topic comes on the day its
 * thing comes (shared/first-days.js); the free island has all of them.
 */

/** @typedef {{ id: string, from: number, art: string, more?: boolean }} Topic `art`: a drawing of ui/play/pictures; `more`: a second line */

/** @type {readonly Topic[]} */
export const TOPICS = Object.freeze([
  { id: 'build', from: 1, art: 'build' },
  { id: 'balloon', from: 1, art: 'need-hungry' },
  { id: 'sun', from: 1, art: 'sunrise' },
  { id: 'faster', from: 1, art: 'fast' },
  { id: 'follow', from: 1, art: 'eye' },
  { id: 'look', from: 1, art: 'look' },
  { id: 'undo', from: 1, art: 'undo' },
  { id: 'change', from: 1, art: 'move', more: true },
  { id: 'photo', from: 1, art: 'photo' },
  { id: 'cart', from: 1, art: 'cart', more: true },
  { id: 'path', from: 2, art: 'path' },
  { id: 'coaster', from: 2, art: 'track' },
  { id: 'clouds', from: 2, art: 'blow' },
  { id: 'bench', from: 3, art: 'bench', more: true },
  { id: 'weather', from: 5, art: 'need-wet' },
  { id: 'feast', from: 7, art: 'feast' },
  { id: 'train', from: 8, art: 'train' },
  { id: 'water', from: 9, art: 'sea' },
]);

/** @param {number} day @param {boolean} free the free island @returns {Topic[]} what the book shows */
export const topicsOn = (day, free) => TOPICS.filter((topic) => free || topic.from <= day);

/** The keys under which an island keeps what was seen of the book. */
export const openedKey = (id) => `book-${id}`;
const SEEN = 'book';
const DONE = 9;

/**
 * Which topics carry a dot: those that came after the book had been open, until their card is opened. The first time
 * nothing is new: then all that is there is kept as seen (`keep`).
 * @param {readonly Topic[]} topics of this day @param {Record<string, number>} help what the island keeps
 * @returns {{ fresh: string[], keep: Record<string, number>|null }}
 */
export function dotsOn(topics, help) {
  if (help[SEEN] === DONE) return { fresh: topics.filter(({ id }) => help[openedKey(id)] !== DONE).map(({ id }) => id), keep: null };
  return { fresh: [], keep: { ...help, [SEEN]: DONE, ...Object.fromEntries(topics.map(({ id }) => [openedKey(id), DONE])) } };
}
