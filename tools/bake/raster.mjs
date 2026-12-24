/** @file A small rasteriser: which triangle is in front at each sample. The same numbers on every machine. */

/**
 * @param {Float64Array} screen for each corner of each triangle: x, y in samples, and nearness
 * @param {{ width: number, height: number, depth: Float32Array, hit: Int32Array, bary: Float32Array }} target
 * @param {(t: number) => boolean} wanted which triangles to draw
 */
export function rasterise(screen, target, wanted) {
  const count = screen.length / 9;
  for (let t = 0; t < count; t++) if (wanted(t)) triangle(screen, t, target);
}

export const newTarget = (width, height) => ({
  width,
  height,
  depth: new Float32Array(width * height).fill(-Infinity),
  hit: new Int32Array(width * height).fill(-1),
  bary: new Float32Array(width * height * 2),
});

function triangle(s, t, { width, height, depth, hit, bary }) {
  const o = t * 9;
  const x0 = s[o], y0 = s[o + 1], x1 = s[o + 3], y1 = s[o + 4], x2 = s[o + 6], y2 = s[o + 7];
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (!(area < 0)) return; // turned away, or nothing left of it
  const left = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - 0.5));
  const right = Math.min(width - 1, Math.floor(Math.max(x0, x1, x2) - 0.5));
  const top = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5));
  const bottom = Math.min(height - 1, Math.floor(Math.max(y0, y1, y2) - 0.5));
  for (let y = top; y <= bottom; y++) {
    const py = y + 0.5;
    for (let x = left; x <= right; x++) {
      const px = x + 0.5;
      const a = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area;
      if (a < 0) continue;
      const b = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area;
      if (b < 0 || a + b > 1) continue;
      const near = a * s[o + 2] + b * s[o + 5] + (1 - a - b) * s[o + 8];
      const i = y * width + x;
      if (near <= depth[i]) continue;
      depth[i] = near;
      hit[i] = t;
      bary[i * 2] = a;
      bary[i * 2 + 1] = b;
    }
  }
}
