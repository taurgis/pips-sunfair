/**
 * @file Umbrellas that make way for each other, as people do with theirs. Each is held as low over the head as
 * it can be. Somebody close holds it higher, over the other one; where that is not enough, both fold theirs in.
 * So no shade ever goes through a shade, a handle, an ear or a lamp. It follows from where everybody is at this
 * moment alone. The measures are those of art/models/things/umbrella.js.
 */

/** Half the width of a shade: open and folded in. Half open lies between. */
export const OPEN = 0.248;
export const HALF = 0.19;
export const FOLDED = 0.145;
const REACH = 0.09;
/** Room that is wanted between two shades: who comes nearer makes way before they touch. */
const ROOM = 0.06;
/** Half the width of a rabbit's ears. */
const EARS = 0.06;

/**
 * @typedef {{
 *   x: number, y: number, fx: number, fy: number, sits: number, tall: boolean, half: boolean,
 *   level: number, wide: number
 * }} Brolly  `fx, fy`: the way they look. `sits`: 1 on a bench. `level`: 0 to 2 above the paw, out.
 */

/** Height of a shade above the ground, in levels. */
const heightOf = (a) => a.level + a.sits;

/** Is the handle of the higher one inside the shade of the lower one, or do two shades at one height meet? */
export function meet(a, b, room = 0) {
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  const over = heightOf(a) - heightOf(b);
  if (over === 0) return d < a.wide + b.wide + room;
  const [high, low] = over > 0 ? [a, b] : [b, a];
  return Math.hypot(high.x + high.fx * REACH - low.x, high.y + high.fy * REACH - low.y) < low.wide;
}

const cellOf = (x, y) => Math.floor(y) * 64 + Math.floor(x);

/** Everybody near (x, y): those in the cells round theirs. */
function near(cells, x, y, call) {
  const at = cellOf(x, y);
  for (let j = -64; j <= 64; j += 64) {
    for (let i = -1; i <= 1; i++) {
      const list = cells.get(at + j + i);
      if (list) for (const other of list) if (call(other)) return true;
    }
  }
  return false;
}

export function createCells() {
  const cells = new Map();
  return {
    cells,
    clear() {
      for (const list of cells.values()) list.length = 0;
    },
    add(item) {
      const key = cellOf(item.x, item.y);
      let list = cells.get(key);
      if (!list) cells.set(key, (list = []));
      list.push(item);
    },
  };
}

/**
 * Chooses the height and the width of every umbrella, one after the other in the order of the list.
 * @param {Brolly[]} brollies
 * @param {Map<number, { x: number, y: number }[]>} ears rabbits on their feet, without and with umbrella
 * @param {Map<number, { x: number, y: number, r: number, top: number }[]>} posts what stands in the way: under an
 * awning a shade is held no higher than `top`; beside a lamp post (`top` -1) it is folded in
 */
export function choose(brollies, ears, posts, held = createCells()) {
  held.clear();
  for (const one of brollies) {
    const widest = one.half ? HALF : OPEN;
    const lowest = one.tall ? 1 : 0;
    let crowded = false;
    let top = 2;
    near(posts, one.x, one.y, (post) => {
      if (Math.hypot(post.x - one.x, post.y - one.y) >= post.r + widest) return false;
      if (post.top < 0) crowded = true;
      else top = Math.max(lowest, Math.min(top, post.top));
      return false;
    });
    const fits = () => !(one.level === 0 && near(ears, one.x, one.y, (head) => head !== one && Math.abs(head.x - one.x) + Math.abs(head.y - one.y) > 0.01
      && Math.hypot(head.x - one.x, head.y - one.y) < one.wide + EARS))
      && !near(held.cells, one.x, one.y, (other) => meet(one, other, ROOM));
    let found = false;
    for (let pass = crowded ? 1 : 0; pass < 2 && !found; pass++) {
      one.wide = pass ? FOLDED : widest;
      for (let level = lowest; level <= top && !found; level++) {
        one.level = level;
        found = fits();
      }
    }
    if (!found) {
      // Folded in against folded in always fits: nobody stands nearer than a body.
      one.wide = FOLDED;
      one.level = lowest;
      near(held.cells, one.x, one.y, (other) => {
        if (meet(one, other)) other.wide = FOLDED;
        return false;
      });
    }
    held.add(one);
  }
  return brollies;
}
