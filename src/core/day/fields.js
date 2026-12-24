/**
 * @file How many steps it is from every quarter to a goal, over the paths that are there. Worked out when first
 * asked. A field says the same for the same paths and goal, so those of the last paths are kept: after a child
 * puts something down, most of the day before is asked again over the same paths.
 */
import { TILES } from '../../shared/iso.js';
import { behind, CELLS } from './cells.js';
import { LAST } from './constants.js';

export const FAR = 30000;
/** So many steps past the one who asks, for a way round somebody. */
const ASIDE = 8;

/** A goal: a short list of quarters, and the last field that was worked out for it. */
export const goalOf = (cells) => ({ cells, era: -1, field: /** @type {Int16Array|null} */ (null) });

/** So many sets of paths keep their fields: at about 30 kilobytes a field, a few megabytes each. */
const KEPT = 2;
/** The paths that are open, as one bit each → the fields that were worked out over them. */
const kept = new Map();

function keptFor(ground, t) {
  let paths = '';
  for (let tile = 0; tile < TILES; tile += 16) {
    let bits = 0;
    for (let k = 0; k < 16; k++) if (ground.open(tile + k, t)) bits |= 1 << k;
    paths += String.fromCharCode(bits);
  }
  const fields = kept.get(paths) ?? new Map();
  /* The newest last: the one that was not asked for the longest goes first. */
  kept.delete(paths);
  kept.set(paths, fields);
  if (kept.size > KEPT) kept.delete(kept.keys().next().value);
  return fields;
}

/** `ground`: see ground.js. */
export function createFields(ground) {
  const known = new Map();
  /** era → its kept fields, while nothing that has gone still covers a tile. */
  const shared = new Map();
  const queue = new Int32Array(CELLS);
  /* While one field is filled: 0 not asked yet, 1 a path, 2 none. Four quarters share each tile. */
  const tiles = new Uint8Array(TILES);

  /** With `from`, no further than a little past that quarter. */
  function fill(cells, t, from = -1) {
    const field = new Int16Array(CELLS).fill(32000);
    let head = 0;
    let tail = 0;
    tiles.fill(0);
    const put = (c, d) => {
      if (field[c] > d && (tiles[c >> 2] ||= ground.open(c >> 2, t) ? 1 : 2) === 1) {
        field[c] = d;
        queue[tail++] = c;
      }
    };
    for (const c of cells) put(c, 0);
    let last = FAR;
    while (head < tail) {
      const c = queue[head++];
      const d = field[c] + 1;
      if (c === from) last = d + ASIDE;
      if (d > last) break;
      put((c & ~3) | ((c + 3) & 3), d);
      if (behind[c] >= 0) put(behind[c], d);
    }
    return field;
  }

  /** The field changes only when the paths do; two goals with the same quarters share it. */
  function field(goal, t) {
    const era = ground.era(t);
    if (goal.era !== era) {
      /* An era from LAST on is one with a tile that is still covered: that is of this day alone. */
      const whole = era < LAST;
      if (whole && !shared.has(era)) shared.set(era, keptFor(ground, t));
      const store = whole ? shared.get(era) : known;
      const name = whole ? goal.cells.join() : `${goal.cells.join()}:${era}`;
      let found = store.get(name);
      if (!found) {
        found = fill(goal.cells, t);
        store.set(name, found);
      }
      goal.era = era;
      goal.field = found;
    }
    return goal.field;
  }
  /** For a goal that is near and used once: only as far as whoever stands on `from` needs it. */
  field.near = (cells, t, from) => fill(cells, t, from);
  return field;
}
