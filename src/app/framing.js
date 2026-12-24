/**
 * @file What the game itself looks at fills the screen with open land: the view moves aside, away from the sea and
 * the clouds, as far as the place looked at stays well inside it. A child's own finger is never moved aside.
 */
import { AREAS } from '../shared/catalog/index.js';
import { fromPixel, inIsland, tileOf, toPixel } from '../shared/iso.js';

/** How far the middle may move from what is looked at, in shares of the screen: it stays clear of arc and strip. */
export const REACH = { x: [-0.3, 0.3], y: [-0.1, 0.2] };
/** So many places are tried each way, and so many spots of the screen are looked at each way. */
const STEPS = 6;
const LOOKS = 7;
/** A cloud over closed land reaches so far up, in pixels of the largest size. */
const CLOUD = 48;

/**
 * Whether a point of the island is land that is open: neither sea nor under a cloud.
 * @param {() => import('../contracts.js').Park|null|undefined} park
 * @returns {(x: number, y: number) => boolean}
 */
export function openLand(park) {
  return (x, y) => {
    const now = park();
    if (!now || !inIsland(x, y)) return false;
    const tile = tileOf(x, y);
    return Boolean(now.world.ground[tile]) && now.state.open.includes(AREAS[now.world.area[tile]].name);
  };
}

/**
 * The middle of the view that shows the most open land round a place.
 * @param {[number, number]} spot in tiles
 * @param {{ width: number, height: number }} view what the screen shows, in pixels of the largest size
 * @param {(x: number, y: number) => boolean} land
 * @param {{ x: number[], y: number[] }} [reach] from where to where the middle may move, in shares of the screen
 * @returns {[number, number]} in tiles
 */
export function framed([x, y], { width, height }, land, reach = REACH) {
  const [px, py] = toPixel(x, y);
  const share = (from, to, n, of) => from + ((to - from) * n) / of;
  let best = [px, py];
  let most = -Infinity;
  for (let i = 0; i <= STEPS; i++) {
    for (let j = 0; j <= STEPS; j++) {
      const dx = share(reach.x[0], reach.x[1], i, STEPS);
      const dy = share(reach.y[0], reach.y[1], j, STEPS);
      let seen = 0;
      for (let a = 0; a < LOOKS; a++) {
        for (let b = 0; b < LOOKS; b++) {
          const sx = px + (dx + (a + 0.5) / LOOKS - 0.5) * width;
          const sy = py + (dy + (b + 0.5) / LOOKS - 0.5) * height;
          if (land(...fromPixel(sx, sy)) && land(...fromPixel(sx, sy + CLOUD))) seen++;
        }
      }
      // Of two as good, the one that moves less.
      const score = seen / (LOOKS * LOOKS) - 0.1 * Math.hypot(dx, dy);
      if (score > most) {
        most = score;
        best = [px + dx * width, py + dy * height];
      }
    }
  }
  return fromPixel(best[0], best[1]);
}
