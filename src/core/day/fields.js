/** @file How many steps it is from every quarter to a goal, over the paths that are there. Worked out when first asked. */
import { CELLS, intoFrom } from './cells.js';

export const FAR = 30000;

/** A goal: a short list of quarters, and the last field that was worked out for it. */
export const goalOf = (cells) => ({ cells, era: -1, field: /** @type {Int16Array|null} */ (null) });

/** `ground`: see ground.js. */
export function createFields(ground) {
  const known = new Map();
  const queue = new Int32Array(CELLS);

  function fill(cells, t) {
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
    while (head < tail) {
      const c = queue[head++];
      const d = field[c] + 1;
      const [same, other] = intoFrom(c);
      put(same, d);
      if (other >= 0) put(other, d);
    }
    return field;
  }

  /** The field changes only when the paths do; two goals with the same quarters share it. */
  return function field(goal, t) {
    const era = ground.era(t);
    if (goal.era !== era) {
      const name = goal.cells.length > 4 ? `all:${era}` : `${goal.cells.join()}:${era}`;
      let found = known.get(name);
      if (!found) {
        found = fill(goal.cells, t);
        known.set(name, found);
      }
      goal.era = era;
      goal.field = found;
    }
    return goal.field;
  };
}
