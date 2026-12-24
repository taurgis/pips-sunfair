/**
 * @file What grows and stands round the rides behind the start screen: trees, bushes, flowers, lamps, the gate, and
 * the thick cloud over the part of the island that is still closed.
 */
import { noise, shade, thing } from './pixels.js';

const LEAF = 0x3f9a52;
const BARK = 0x7a5237;
const LAMP = 0xffe59a;
const GREY = 0xa7a0bd;

/** A dark patch on the ground under something, towards where the low sun throws it. */
export function shadow(on, x, y, rx, ry) {
  for (let j = -ry; j <= ry; j++) {
    for (let i = -rx; i <= rx; i++) {
      const colour = on.get(Math.round(x) + i, Math.round(y) + j);
      if (colour !== -1 && ((i * i) / (rx * rx)) + ((j * j) / (ry * ry)) <= 1) on.set(x + i, y + j, shade(colour, -0.2));
    }
  }
}

/** @param {'round'|'pine'|'pink'} kind @param {number} size 0 small, 1 large */
export function tree(on, x, y, kind, size = 1) {
  const r = 7 + (size * 3);
  thing(on, x, y, r + 4, (r * 3) + 6, 4, (b, cx, cy) => {
    b.rect(cx - 1, cy - 8, 3, 9, BARK);
    if (kind === 'pine') {
      for (let k = 0; k < 3; k++) {
        const low = cy - 6 - (k * (r - 2));
        const half = r - (k * 2);
        b.poly([[cx - half, low], [cx + 1, low - r - 3], [cx + half + 1, low]], shade(0x2f7a55, k * 0.08));
        b.poly([[cx + 1, low - r - 3], [cx + half + 1, low], [cx + 2, low]], shade(0x2f7a55, -0.18));
      }
      return;
    }
    const leaf = kind === 'pink' ? 0xf28fb1 : LEAF;
    const mid = cy - 8 - r + 2;
    b.oval(cx, mid, r, r, shade(leaf, -0.2));
    b.oval(cx - 1, mid - 2, r - 2, r - 2, leaf);
    b.oval(cx - 3, mid - 4, Math.floor(r / 2), Math.floor(r / 2) - 1, shade(leaf, 0.2));
    for (let k = 0; k < r * 2; k++) {
      const dx = Math.round((noise(k, x | 0, 3) - 0.5) * r * 1.5);
      const dy = Math.round((noise(k, y | 0, 4) - 0.5) * r * 1.5);
      if ((dx * dx) + (dy * dy) < (r - 2) * (r - 2)) b.set(cx + dx, mid + dy, shade(leaf, dy < 0 ? 0.3 : -0.3));
    }
  });
}

export function bush(on, x, y) {
  thing(on, x, y, 9, 10, 3, (b, cx, cy) => {
    b.oval(cx - 3, cy - 3, 4, 3, shade(LEAF, -0.1));
    b.oval(cx + 3, cy - 3, 4, 3, shade(LEAF, -0.2));
    b.oval(cx, cy - 5, 4, 4, shade(LEAF, 0.08));
    b.set(cx - 2, cy - 6, 0xffd95e);
    b.set(cx + 3, cy - 4, 0xfffbf1);
  });
}

export function rock(on, x, y) {
  thing(on, x, y, 8, 8, 3, (b, cx, cy) => {
    b.oval(cx, cy - 2, 6, 3, 0x9aa0ad);
    b.oval(cx - 1, cy - 4, 3, 2, 0xc3c8d2);
  });
}

/** Little flowers in the grass, without an ink line. */
export function flowers(on, x, y, salt) {
  const colours = [0xfffbf1, 0xffd95e, 0xf28fb1, 0xb98ae0];
  for (let k = 0; k < 6; k++) {
    const px = Math.round(x + ((noise(k, salt, 7) - 0.5) * 16));
    const py = Math.round(y + ((noise(k, salt, 8) - 0.5) * 7));
    if (on.get(px, py) === -1) continue;
    on.set(px, py, colours[(k + salt) % colours.length]);
    on.set(px, py + 1, shade(LEAF, -0.1));
  }
}

export function lamp(on, x, y, lamps) {
  thing(on, x, y, 4, 19, 2, (b, cx, cy) => {
    b.rect(cx, cy - 13, 1, 14, 0x4a4f63);
    b.rect(cx - 1, cy - 17, 3, 3, LAMP, 1);
    b.rect(cx - 1, cy - 18, 3, 1, 0x4a4f63);
  });
  lamps.push({ x, y: y - 2, r: 26 });
}

/** A string of bulbs that sags between two lamp posts. */
export function bulbString(on, x0, y0, x1, y1) {
  const steps = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3));
  const at = (k) => [x0 + (((x1 - x0) * k) / steps), y0 + (((y1 - y0) * k) / steps) + (Math.sin((Math.PI * k) / steps) * 6)];
  for (let k = 0; k < steps; k++) on.line(...at(k), ...at(k + 1), 0x4a4f63);
  const colours = [0xffe59a, 0xff9d8a, 0x9fe0ff];
  for (let k = 1; k < steps; k++) {
    const [px, py] = at(k);
    on.set(px, py + 1, colours[k % 3], 1);
    on.set(px, py + 2, colours[k % 3], 1);
  }
}

/** The way in: two posts, a board with a little sun, and a flag on each post. */
export function gate(on, x, y, lamps) {
  thing(on, x, y, 22, 44, 8, (b, cx, cy) => {
    const posts = [[cx - 13, cy - 5, 0xe4545a], [cx + 12, cy + 5, 0x2f9fd0]];
    for (const [px, py, flag] of posts) {
      b.rect(px - 2, py - 18, 4, 19, 0xfff1d0);
      b.rect(px, py - 18, 2, 19, 0xe0c89c);
      b.line(px, py - 19, px, py - 27, 0x6b4b3a);
      b.poly([[px + 1, py - 27], [px + 9, py - 25], [px + 1, py - 22]], flag);
    }
    b.poly([[cx - 15, cy - 25], [cx + 14, cy - 15], [cx + 14, cy - 8], [cx - 15, cy - 18]], 0xf6a13e);
    b.oval(cx - 1, cy - 17, 5, 5, 0xffd95e);
    for (const [dx, dy] of [[-7, 0], [7, 0], [0, -7], [-5, -5], [5, -5]]) b.set(cx - 1 + dx, cy - 17 + dy, 0xffd95e);
    b.set(cx - 3, cy - 18, 0x173f45);
    b.set(cx + 1, cy - 18, 0x173f45);
    b.line(cx - 3, cy - 15, cx + 1, cy - 15, 0x173f45);
    b.set(cx - 13, cy - 25, 0xffe59a, 1);
    b.set(cx + 12, cy - 15, 0xffe59a, 1);
  });
  lamps.push({ x, y, r: 30 });
}

/** The thick cloud over a closed part, with the ears and trunk of the sleeping elephant above it. */
export function sleeper(on, x, y) {
  thing(on, x, y, 46, 48, 20, (b, cx, cy) => {
    b.oval(cx - 13, cy - 20, 9, 11, GREY);
    b.oval(cx + 13, cy - 20, 9, 11, shade(GREY, -0.1));
    b.oval(cx - 13, cy - 19, 5, 7, 0xd8a9bd);
    b.oval(cx + 13, cy - 19, 5, 7, shade(0xd8a9bd, -0.1));
    b.oval(cx, cy - 20, 11, 10, GREY);
    // Closed eyes: asleep.
    b.line(cx - 7, cy - 22, cx - 3, cy - 21, 0x173f45);
    b.line(cx + 3, cy - 21, cx + 7, cy - 22, 0x173f45);
    b.poly([[cx - 4, cy - 16], [cx + 4, cy - 16], [cx + 3, cy - 2], [cx - 2, cy - 2]], GREY);
    for (const j of [13, 9, 5]) b.line(cx - 2, cy - j, cx + 2, cy - j, shade(GREY, -0.2));
    const puffs = [[-30, 2, 13], [-16, -3, 14], [4, 2, 15], [21, -2, 13], [33, 4, 10], [-22, 9, 12], [-2, 11, 14], [18, 9, 12]];
    for (const [dx, dy, r] of puffs) b.oval(cx + dx, cy + dy, r, Math.round(r * 0.72), 0xd9d6ee);
    for (const [dx, dy, r] of puffs) b.oval(cx + dx - 2, cy + dy - 3, r - 3, Math.round(r * 0.5), 0xfbfaff);
    // Three Zs, rising.
    for (const [dx, dy, s] of [[17, -34, 3], [24, -40, 4]]) {
      b.line(cx + dx, cy + dy, cx + dx + s, cy + dy, 0xfffbf1);
      b.line(cx + dx + s, cy + dy, cx + dx, cy + dy + s, 0xfffbf1);
      b.line(cx + dx, cy + dy + s, cx + dx + s, cy + dy + s, 0xfffbf1);
    }
  });
}
