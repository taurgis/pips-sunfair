/**
 * @file The way of the lily boats as a line: straight through a tile, or a quarter round where it turns. In a turn the line
 * draws in a little towards the inner corner, so that the bow and whoever sits there do not swing out to the outer bank.
 */
import { N } from '../../shared/iso.js';

/** So much the line draws in, at the middle of a turn, in tiles. */
const INWARD = 0.04;

/**
 * @param {number[]} way tiles in order, the first four beside the quay
 * @returns {{ length: number, quay: number, at(s: number, out: number[]): number[] }} `quay`: how far along the way the
 *   second tile of the quay begins
 */
export function lineOf(way) {
  const at = [];
  let length = 0;
  const xy = (i) => [way[(i + way.length) % way.length] % N, Math.floor(way[(i + way.length) % way.length] / N)];
  for (let i = 0; i < way.length; i++) {
    const [[ax, ay], [bx, by], [cx, cy]] = [xy(i - 1), xy(i), xy(i + 1)];
    const [u, v] = [[bx - ax, by - ay], [cx - bx, cy - by]];
    const straight = u[0] === v[0] && u[1] === v[1];
    const long = straight ? 1 : Math.PI / 4;
    at.push({ from: length, long, straight, u, v, x: bx + 0.5 - u[0] / 2, y: by + 0.5 - u[1] / 2 });
    length += long;
  }
  return {
    length,
    quay: at[1].from,
    /** Where `s` is, into `out`: x, y in tiles of the park, and the way on. */
    at(s, out) {
      const on = ((s % length) + length) % length;
      let low = 0;
      let high = at.length - 1;
      while (low < high) {
        const mid = (low + high + 1) >> 1;
        if (at[mid].from <= on) low = mid;
        else high = mid - 1;
      }
      const { from, long, straight, u, v, x, y } = at[low];
      const k = (on - from) / long;
      if (straight) {
        out[0] = x + u[0] * k;
        out[1] = y + u[1] * k;
        [out[2], out[3]] = u;
        return out;
      }
      const sin = Math.sin((k * Math.PI) / 2);
      const cos = Math.cos((k * Math.PI) / 2);
      const half = Math.sin(k * Math.PI);
      const r = 0.5 - INWARD * half * half;
      out[0] = x + v[0] / 2 + (u[0] * sin - v[0] * cos) * r;
      out[1] = y + v[1] / 2 + (u[1] * sin - v[1] * cos) * r;
      out[2] = u[0] * cos + v[0] * sin;
      out[3] = u[1] * cos + v[1] * sin;
      return out;
    },
  };
}
