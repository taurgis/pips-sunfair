/**
 * @file The part of the park that no button covers (docs/screen.md). The buttons of the play screen are measured only
 * when something on it changed; balloons, bells, the bin and the first view of a park then keep clear of them.
 */

/** @typedef {{ left: number, right: number, top: number, bottom: number }} Box */
/** How far a thing reaches from the point that places it, in pixels. @typedef {{ left: number, right: number, up: number, down: number }} Reach */

/** What of the play screen lies over the park and takes a finger. */
const OVER = ['.play-home', '.play-run', '.play-arc', '.play-arc-touch', '.play-side .btn', '.play-sack', '.play-build', '.play-tray', '.play-close-tray',
  '.play-held', '.play-drop', '.play-pip', '.play-undo:not(.play-undo--rest)', '.play-redo', '.play-say', '.play-evening', '.play-guest', '.play-about'];
/** Room kept between a thing and a button. */
const GAP = 4;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** The boxes of what is there to be seen of these, under `root`. @param {any} root @param {string[]} names @returns {Box[]} */
export const boxesOf = (root, names) => names.flatMap((name) => [...(root?.querySelectorAll?.(name) ?? [])])
  .map((node) => node.getBoundingClientRect?.()).filter((box) => box && box.width && box.height);

/**
 * The point nearest to `want` where a thing of this reach lies inside `bounds` and covers none of the boxes. Where
 * there is no such point, it only stays inside.
 * @param {[number, number]} want @param {Reach} reach @param {Box} bounds @param {Box[]} taken
 * @returns {[number, number]}
 */
export function clearSpot([x, y], reach, bounds, taken) {
  const across = (value) => clamp(value, bounds.left + reach.left, bounds.right - reach.right);
  const down = (value) => clamp(value, bounds.top + reach.up, bounds.bottom - reach.down);
  const free = (px, py) => !taken.some((box) => px + reach.right > box.left && px - reach.left < box.right
    && py + reach.down > box.top && py - reach.up < box.bottom);
  const inside = /** @type {[number, number]} */ ([across(x), down(y)]);
  if (free(...inside)) return inside;
  // The nearest free point lies level with the wish or along a side of a button.
  const xs = [inside[0], ...taken.flatMap((box) => [box.left - reach.right - GAP, box.right + reach.left + GAP]).map(across)];
  const ys = [inside[1], ...taken.flatMap((box) => [box.top - reach.down - GAP, box.bottom + reach.up + GAP]).map(down)];
  let best = inside;
  let far = Infinity;
  for (const px of xs) {
    for (const py of ys) {
      const away = (px - x) ** 2 + (py - y) ** 2;
      if (away < far && free(px, py)) {
        far = away;
        best = [px, py];
      }
    }
  }
  return best;
}

/**
 * The largest box of the screen that no button covers.
 * @param {Box} screen @param {Box[]} taken @returns {Box}
 */
export function largestFree(screen, taken) {
  const edges = [screen.left, screen.right, ...taken.flatMap((box) => [box.left, box.right])]
    .map((x) => clamp(x, screen.left, screen.right)).sort((a, b) => a - b);
  let best = screen;
  let most = -1;
  for (const [i, left] of edges.entries()) {
    for (const right of edges.slice(i + 1)) {
      if (right <= left) continue;
      const between = taken.filter((box) => box.right > left && box.left < right).sort((a, b) => a.top - b.top);
      let top = screen.top;
      // Each gap from above to below, and the last one down to the edge.
      for (const box of [...between, { top: screen.bottom, bottom: screen.bottom }]) {
        const area = (right - left) * (Math.min(box.top, screen.bottom) - top);
        if (area > most) {
          most = area;
          best = { left, right, top, bottom: Math.min(box.top, screen.bottom) };
        }
        top = Math.max(top, box.bottom);
      }
    }
  }
  return best;
}

const wholeScreen = () => ({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight });

/** How far a balloon's heart sticks out of it, up and to the right. */
const BADGE = 5;

function measuring(root) {
  /** @type {Box[]} */
  let taken = [];
  let stale = true;
  const changed = () => {
    stale = true;
  };
  window.addEventListener?.('resize', changed);

  function buttons() {
    // None at all means that the screen was not on the page yet.
    if (stale || !taken.length) taken = boxesOf(root, OVER);
    stale = false;
    return taken;
  }

  /** The screen as far as the buttons reach: nothing is put closer to the edge than they stand, notch and all. */
  function bounds() {
    const screen = wholeScreen();
    const list = buttons();
    if (!list.length) return screen;
    return {
      left: Math.max(screen.left, Math.min(...list.map((box) => box.left))),
      top: Math.max(screen.top, Math.min(...list.map((box) => box.top))),
      right: Math.min(screen.right, Math.max(...list.map((box) => box.right))),
      bottom: Math.min(screen.bottom, Math.max(...list.map((box) => box.bottom))),
    };
  }

  return {
    /** The bar of the sun with run and faster: no hand of a balloon points over them. */
    top: () => boxesOf(root, ['.play-arc', '.play-arc-touch', '.play-run']),
    /** A button came, went or moved: the play screen says so (index.js). */
    changed,
    /** Where the buttons are now. */
    taken: buttons,
    /** And, measured now, the buttons beside what is chosen (input/marks.js): balloons keep clear of those too. */
    over: () => [...buttons(), ...boxesOf(root, ['.mark-tools', '.ride-here'])],
    bounds,
    /** The largest part of the park that no button covers. */
    box: () => largestFree(wholeScreen(), buttons()),
    /** `clearSpot` among the buttons. @param {[number, number]} want @param {Reach} reach */
    spot: (want, reach) => clearSpot(want, reach, bounds(), buttons()),
    /** The buttons and, measured now, the balloons: what a thought keeps clear of. */
    crowded: () => [...buttons(), ...boxesOf(root, ['.mark-tools', '.ride-here']), ...boxesOf(root, ['.play-balloon'])
      .map(({ left, right, top, bottom }) => ({ left, right: right + BADGE, top: top - BADGE, bottom }))],
  };
}

/** @type {WeakMap<object, ReturnType<typeof measuring>>} */
const known = new WeakMap();

/** What is free over the play screen with this root. @param {any} root */
export function freeOf(root) {
  if (!root) return measuring(null);
  const made = known.get(root) ?? measuring(root);
  known.set(root, made);
  return made;
}
