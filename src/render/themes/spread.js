/**
 * @file A feast goes over an area or the park from the middle of the screen outwards, in about a second (and leaves in
 * the same way). One ride or thing, a calm park and a park that is just opened change at once.
 */
const N = 64;
/** Seconds to the edge of the screen. */
const SECONDS = 0.9;
/** How far that edge is, at zoom 1, in the measure of `far`. */
const EDGE = 22;
/** As many tiles as a lot has at most: fewer that change are one ride or thing, and change at once. */
const FEW = 64;

/** How far a tile is from [x, y] on the screen: across in tiles, and down at half. */
const far = (tile, x, y) => {
  const dx = (tile % N) + 0.5 - x;
  const dy = ((tile / N) | 0) + 0.5 - y;
  return Math.hypot(dx - dy, (dx + dy) / 2);
};

/**
 * @param {Uint8Array} shown the theme of each tile as it is drawn: changed here
 * @param {Uint8Array} wanted as the park says
 * @param {(tile: number) => void} flipped a tile of `shown` has changed
 */
export function createSpread(shown, wanted, flipped) {
  let from = /** @type {{ x: number, y: number, zoom: number }|null} */ (null);
  let since = -1;

  /** @param {number} reach tiles nearer than this change @returns {boolean} whether any did */
  function take(reach) {
    let any = false;
    for (let tile = 0; tile < N * N; tile++) {
      if (shown[tile] === wanted[tile] || (from && far(tile, from.x, from.y) >= reach)) continue;
      shown[tile] = wanted[tile];
      flipped(tile);
      any = true;
    }
    return any;
  }

  return {
    /**
     * `wanted` is filled anew. @param {{ x: number, y: number, zoom: number }|null} camera where to begin, or null for at once
     * @returns {boolean} whether `shown` changed already
     */
    start(camera) {
      let changes = 0;
      for (let tile = 0; tile < N * N; tile++) if (shown[tile] !== wanted[tile]) changes++;
      from = camera && changes > FEW ? { x: camera.x, y: camera.y, zoom: camera.zoom } : null;
      since = -1;
      return from ? false : take(0);
    },
    /** @param {number} seconds the clock of the screen @returns {boolean} whether `shown` changed */
    step(seconds) {
      if (!from) return false;
      if (since < 0) since = seconds;
      const gone = (seconds - since) / SECONDS;
      const changed = take(gone < 1 ? (gone * EDGE) / from.zoom : Infinity);
      if (gone >= 1) from = null;
      return changed;
    },
  };
}
