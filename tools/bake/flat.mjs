/** @file Flat drawings, such as the balloons: no depth. The painter shows them without light (`How.plain`). */
import { codeOf, numberOf } from './colours.mjs';
import { shapesOf } from './svg-shapes.mjs';
import { SS } from './view.mjs';
import { DIRECTIONS } from '../../src/shared/palette.js';

/** A flat drawing faces the child. It is not a lamp: that would give it a halo at night. */
const FACING = codeOf(...DIRECTIONS[3]);

const rgb = (hex) => {
  const full = hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex;
  return [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16));
};

/** Inside by the count of turns round the point; lines that are open are closed for the fill. */
function inside(lines, x, y) {
  let turns = 0;
  for (const { points } of lines) {
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i], [x1, y1] = points[(i + 1) % points.length];
      if (y0 <= y === y1 <= y) continue;
      if (x0 + ((y - y0) / (y1 - y0)) * (x1 - x0) > x) turns += y1 > y0 ? 1 : -1;
    }
  }
  return turns !== 0;
}

function near(lines, x, y, reach) {
  return lines.some(({ points, closed }) =>
    points.some(([x0, y0], i) => {
      if (i === points.length - 1 && !closed) return points.length === 1 && Math.hypot(x - x0, y - y0) <= reach;
      const [x1, y1] = points[(i + 1) % points.length];
      const dx = x1 - x0, dy = y1 - y0;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - x0 - t * dx, y - y0 - t * dy) <= reach;
    }),
  );
}

function colourAt(shapes, x, y) {
  for (let i = shapes.length - 1; i >= 0; i--) {
    const { lines, fill, stroke, width } = shapes[i];
    if (stroke !== 'none' && near(lines, x, y, width / 2)) return stroke;
    if (fill !== 'none' && inside(lines, x, y)) return fill;
  }
  return null;
}

/** @param {[number, number]} box the size of the drawing @param {[number, number]} size in pixels */
export function flat(svg, box, size) {
  const shapes = shapesOf(svg);
  const [width, height] = size;
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sum = [0, 0, 0];
      let count = 0;
      for (let v = 0; v < SS; v++) {
        for (let u = 0; u < SS; u++) {
          const hit = colourAt(shapes, ((x + (u + 0.5) / SS) * box[0]) / width, ((y + (v + 0.5) / SS) * box[1]) / height);
          if (!hit) continue;
          count++;
          rgb(hit).forEach((c, k) => (sum[k] += c));
        }
      }
      if (count < SS * SS * 0.43) continue;
      data.set([numberOf(sum[0] / count, sum[1] / count, sum[2] / count), FACING, 128], (y * width + x) * 3);
    }
  }
  return { width, height, ax: width >> 1, ay: height, data };
}
