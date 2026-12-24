/**
 * @file The island as a track sees it: where it may be in the flat, and how high it has to be there.
 */
import { BELOW, FOOT, LOT_H, LOT_W, RAIL_WIDE, SIDE, SIZE, STATION_HIGH, WALK } from './rules.js';

const ROUNDING = 0.1; // the saved points round a bend off by this much

/** @param {import('../../contracts.js').TrackSite} site */
export function makeField(site) {
  const reach = SIDE + ROUNDING;
  const near = new Array(SIZE * SIZE); // tile -> solids whose free space reaches into it
  for (const s of site.solid) {
    const x0 = Math.max(0, Math.floor(s.x - s.w - reach));
    const x1 = Math.min(SIZE - 1, Math.floor(s.x + s.w + reach));
    const y0 = Math.max(0, Math.floor(s.y - s.h - reach));
    const y1 = Math.min(SIZE - 1, Math.floor(s.y + s.h + reach));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const t = y * SIZE + x;
        (near[t] ??= []).push(s);
      }
    }
  }
  /** True when a foot can stand here: not in or against anything. */
  const stands = (x, y) => !near[Math.floor(y) * SIZE + Math.floor(x)]
    ?.some((s) => Math.abs(x - s.x) < s.w + FOOT && Math.abs(y - s.y) < s.h + FOOT);
  const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
  // the ground is asked thousands of times for every try of a track: it is looked up once
  const lands = new Uint8Array(SIZE * SIZE);
  const paths = new Uint8Array(SIZE * SIZE);
  for (let t = 0; t < SIZE * SIZE; t++) {
    lands[t] = site.open(t % SIZE, Math.floor(t / SIZE)) ? 1 : 0;
    paths[t] = site.walk(t % SIZE, Math.floor(t / SIZE)) ? 1 : 0;
  }
  const open = (x, y) => inside(x, y) && lands[Math.floor(y) * SIZE + Math.floor(x)] === 1;
  /** The top of what stands within reach of a track at this place, 0 for nothing. */
  const top = (x, y, more = 0) => {
    let high = 0;
    for (const s of near[Math.floor(y) * SIZE + Math.floor(x)] ?? []) {
      if (s.top > high && Math.abs(x - s.x) < s.w + SIDE + more && Math.abs(y - s.y) < s.h + SIDE + more) high = s.top;
    }
    return high;
  };
  const walked = (u, v) => inside(u, v) && paths[Math.floor(v) * SIZE + Math.floor(u)] === 1;
  /** The lot of the station that is being tried: its rail runs along y + 1, the row under it is its path. */
  let home = null;
  const inRow = (x, y) => home && x >= home.x - SIDE && x < home.x + LOT_W + SIDE && y >= home.y + LOT_H && y < home.y + LOT_H + 1;
  const onPlatform = (x, y) => home && x >= home.x && x < home.x + LOT_W && y >= home.y && y < home.y + LOT_H
    && Math.abs(y - home.y - 1) > 0.5;
  /** True when the ties would lie over a path or a yard. */
  const walk = (x, y) => inRow(x, y) || walked(x - RAIL_WIDE, y - RAIL_WIDE) || walked(x + RAIL_WIDE, y - RAIL_WIDE)
    || walked(x - RAIL_WIDE, y + RAIL_WIDE) || walked(x + RAIL_WIDE, y + RAIL_WIDE);
  /** The lowest the rail may be here. */
  const floor = (x, y) => {
    const t = top(x, y);
    return Math.max(t > 0 ? t + BELOW : 0, walk(x, y) ? WALK : 0, onPlatform(x, y) ? STATION_HIGH + BELOW : 0);
  };
  const ground = (x, y) => !walked(x, y) && stands(x, y);
  /** True when no post can hold a track here that runs towards (hx, hy): a path, a yard or a thing under it and beside it. */
  const bare = (x, y, hx, hy) => !ground(x, y) && !ground(x - hy * 0.45, y + hx * 0.45) && !ground(x + hy * 0.45, y - hx * 0.45)
    && !(ground(x - hy * 0.85, y + hx * 0.85) && ground(x + hy * 0.85, y - hx * 0.85));
  /** The floor without any station, looked up once for every quarter of a tile: near enough to steer by. */
  const known = new Float32Array(16 * SIZE * SIZE).fill(-1);
  const rough = (x, y) => {
    const u = Math.floor(x * 4);
    const v = Math.floor(y * 4);
    const at = v * 4 * SIZE + u;
    if (known[at] < 0) {
      const t = top((u + 0.5) / 4, (v + 0.5) / 4);
      const [cx, cy] = [(u + 0.5) / 4, (v + 0.5) / 4];
      const low = walked(cx - RAIL_WIDE, cy - RAIL_WIDE) || walked(cx + RAIL_WIDE, cy - RAIL_WIDE)
        || walked(cx - RAIL_WIDE, cy + RAIL_WIDE) || walked(cx + RAIL_WIDE, cy + RAIL_WIDE);
      known[at] = Math.max(t > 0 ? t + BELOW : 0, low ? WALK : 0);
    }
    return known[at];
  };
  return {
    /** @param {{ x: number, y: number }|null} lot */
    setHome(lot) {
      home = lot;
    },
    site,
    open,
    top,
    walk,
    floor,
    bare,
    stands,
    /** May a track be drawn over this place, when it can be as high as `height` there: what is lower than that, it flies over. */
    passable: (x, y, height = WALK) => open(x, y) && top(x, y, ROUNDING) <= Math.max(WALK, height) - BELOW,
    /** May the rail be here at this height. */
    clear: (x, y, height) => open(x, y) && floor(x, y) <= height + 1e-9,
    /** `clear`, near enough for steering: the finished track is measured with `clear` itself. */
    steer: (x, y, height) => open(x, y) && rough(x, y) <= height + 1e-9
      && !(height < WALK && inRow(x, y)) && !(height < STATION_HIGH + BELOW && onPlatform(x, y)),
  };
}
