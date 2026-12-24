/** @file How many steps it is from every quarter to a goal, over the paths that are there. Worked out when first asked. */
import { CELLS, intoFrom } from './cells.js';

export const FAR = 30000;

/** `ground`: see ground.js. A goal is a short list of quarters. */
export function createFields(ground) {
  const known = new Map();
  const queue = new Int32Array(CELLS);

  function fill(goal, t) {
    const field = new Int16Array(CELLS).fill(32000);
    let head = 0;
    let tail = 0;
    const put = (c, d) => {
      if (field[c] > d && ground.open(c >> 2, t)) {
        field[c] = d;
        queue[tail++] = c;
      }
    };
    for (const c of goal) put(c, 0);
    while (head < tail) {
      const c = queue[head++];
      const d = field[c] + 1;
      const [same, other] = intoFrom(c);
      put(same, d);
      if (other >= 0) put(other, d);
    }
    return field;
  }

  /** `key` names the goal; the field changes only when the paths do. */
  return function field(key, goal, t) {
    const name = `${key}:${ground.era(t)}`;
    let found = known.get(name);
    if (!found) {
      found = fill(goal, t);
      known.set(name, found);
    }
    return found;
  };
}
