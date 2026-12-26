/**
 * @file The ready-made parks a child can begin with (TP1, docs/architecture.md section 6), and where an island keeps each.
 * The empty island is the free island as it always was. A beginning has four fields of its own beside it, flat, so
 * that an older version that is still open somewhere writes them back.
 */

/** @type {readonly import('../contracts.js').Beginning[]} */
export const BEGINNINGS = Object.freeze(['fair', 'wood', 'west']);

/** @param {import('../contracts.js').Beginning|null} [name] none for a free island as it was */
export const fieldsOf = (name) => (name
  ? /** @type {const} */ ({ park: name, sun: `${name}Sun`, unread: `${name}Unread`, spare: `${name}Spare` })
  : /** @type {const} */ ({ park: 'free', sun: 'freeSun', unread: 'freeUnread', spare: 'freeSpare' }));
