/** @file How many steps it is from every quarter to a goal, over the paths that are there. Worked out when first asked. */
import { CELLS, intoFrom } from './cells.js';

export const FAR = 30000;
/** So many steps past the one who asks, for a way round somebody. */
const ASIDE = 8;

/** A goal: a short list of quarters, and the last field that was worked out for it. */
export const goalOf = (cells) => ({ cells, era: -1, field: /** @type {Int16Array|null} */ (null) });

/** `ground`: see ground.js. */
export function createFields(ground) {
  const known = new Map();
  const queue = new Int32Array(CELLS);

  /** With `from`, no further than a little past that quarter. */
  function fill(cells, t, from = -1) {
    const field = new Int16Array(CELLS).fill(32000);
    let head = 0;
    let tail = 0;
    const put = (c, d) => {
      if (field[c] > d && ground.open(c >> 2, t)) {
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
      const [same, other] = intoFrom(c);
      put(same, d);
      if (other >= 0) put(other, d);
    }
    return field;
  }

  /** The field changes only when the paths do; two goals with the same quarters share it. */
  function field(goal, t) {
    const era = ground.era(t);
    if (goal.era !== era) {
      const name = `${goal.cells.join()}:${era}`;
      let found = known.get(name);
      if (!found) {
        found = fill(goal.cells, t);
        known.set(name, found);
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
