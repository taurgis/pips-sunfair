/** Strokes as a program draws them: long and short, open and closed, crossing and wrinkled. */
import { randomFrom } from './parks.mjs';

export const KINDS = ['oval', 'blob', 'eight', 'scrawl', 'short', 'line', 'wrinkled', 'long'];

/** @param {[number, number][]} tiles where the middle of a stroke may be: the open land */
export function stroke(seed, tiles, kind = KINDS[seed % KINDS.length]) {
  const rnd = randomFrom(seed * 7919 + 17);
  const between = (a, b) => a + (b - a) * rnd();
  const [cx, cy] = tiles[Math.floor(rnd() * tiles.length)];
  const turn = rnd() < 0.5 ? 1 : -1;
  const start = between(0, Math.PI * 2);
  const out = [];
  const ring = (count, rx, ry, extra = () => [0, 0]) => {
    for (let i = 0; i <= count; i++) {
      const a = start + turn * (i / count) * Math.PI * 2;
      const [dx, dy] = extra(a, i / count);
      out.push([cx + rx * Math.cos(a) + dx, cy + ry * Math.sin(a) + dy]);
    }
  };
  const walk = (steps, wild) => {
    let x = cx;
    let y = cy;
    let a = start;
    let bend = 0;
    for (let i = 0; i < steps; i++) {
      bend = bend * 0.8 + (rnd() - 0.5) * wild;
      a += bend;
      x += Math.cos(a);
      y += Math.sin(a);
      if (x < 4 || x > 60 || y < 4 || y > 60) a += Math.PI / 2;
      out.push([x, y]);
    }
  };
  if (kind === 'oval') ring(60, between(7, 15), between(4, 11));
  else if (kind === 'blob') {
    const p = between(0, 6);
    const q = between(0, 6);
    const r = between(7, 14);
    ring(80, r, r * between(0.6, 1), (a) => [3 * Math.cos(3 * a + p), 3 * Math.sin(2 * a + q)]);
  } else if (kind === 'eight') {
    const rx = between(8, 15);
    const ry = between(4, 9);
    for (let i = 0; i <= 90; i++) {
      const a = start + turn * (i / 90) * Math.PI * 2;
      out.push([cx + rx * Math.sin(a), cy + ry * Math.sin(2 * a)]);
    }
  } else if (kind === 'scrawl') walk(60 + Math.floor(rnd() * 60), 0.5);
  else if (kind === 'short') ring(16, between(1.5, 3), between(1, 2.5));
  else if (kind === 'line') {
    const long = between(12, 30);
    for (let i = 0; i <= 30; i++) out.push([cx + Math.cos(start) * (i / 30 - 0.5) * long, cy + Math.sin(start) * (i / 30 - 0.5) * long]);
  } else if (kind === 'wrinkled') ring(140, between(8, 14), between(6, 11), () => [between(-0.8, 0.8), between(-0.8, 0.8)]);
  else ring(160, between(18, 25), between(14, 24), (a) => [2 * Math.sin(5 * a), 2 * Math.cos(4 * a)]);
  return out;
}
