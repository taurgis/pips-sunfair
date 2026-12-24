/**
 * @file The rides and the stall on the island behind the start screen, in whole pixels. Each is drawn around the
 * point on the ground where it stands; its lamps are told to `lamps`, so that they light the grass round them in the
 * evening. The shapes follow the sheets in docs/rides/: a wheel stands on two legs and its gondolas hang under their
 * pivot, a carousel has a striped pointed roof over poles.
 */
import { shade, thing } from './pixels.js';

const RED = 0xe4545a;
const CREAM = 0xfff1d0;
const GOLD = 0xf6c23e;
const GREEN = 0x3f9b63;
const WOOD = 0xc08552;
const LAMP = 0xffe59a;
const ROOFS = [0xe4545a, 0x2f9fd0, 0xf6a13e, 0x8c6fd0, 0x2fae8f, 0xf07fa8];

/** A bulb that shines: it keeps its colour when the day goes. */
const bulb = (board, x, y) => board.set(x, y, LAMP, 1);

/** @param {import('./pixels.js').Layer} on @param {{ x: number, y: number, r: number }[]} lamps */
export function carousel(on, x, y, lamps) {
  thing(on, x, y, 31, 56, 14, (b, cx, cy) => {
    b.oval(cx, cy + 3, 26, 11, shade(RED, -0.15));
    b.oval(cx, cy, 26, 11, CREAM);
    b.oval(cx, cy, 21, 8, 0xf3d9a4);
    b.rect(cx - 2, cy - 26, 5, 26, 0xf3d9a4);
    b.rect(cx - 2, cy - 26, 2, 26, CREAM);
    for (const [dx, dy] of [[-17, -2], [-8, 4], [8, 4], [17, -2], [-6, -6], [7, -6]]) {
      const hy = cy + dy;
      const horse = dx % 2 ? 0xfffbf1 : 0xf2a25c;
      const up = Math.abs(dx) % 3;
      b.line(cx + dx, hy - 21, cx + dx, hy, GOLD);
      b.oval(cx + dx, hy - 7 - up, 4, 2, horse);
      b.rect(cx + dx + (dx < 0 ? -5 : 3), hy - 12 - up, 2, 5, horse);
      b.rect(cx + dx - 3, hy - 5 - up, 1, 3, shade(horse, -0.25));
      b.rect(cx + dx + 3, hy - 5 - up, 1, 3, shade(horse, -0.25));
      b.rect(cx + dx - 1, hy - 9 - up, 3, 2, dy > 0 ? 0x2f9fd0 : GREEN);
    }
    // The roof: a pointed cone in red and cream, its edge scalloped.
    const eave = cy - 24;
    const tip = cy - 46;
    for (let i = -29; i <= 29; i++) {
      const low = eave + Math.round(8 * Math.sqrt(1 - ((i * i) / 900)));
      for (let j = tip; j <= low; j++) {
        const half = (29 * (j - tip)) / (eave - tip);
        if (Math.abs(i) > Math.min(29, half)) continue;
        const slice = Math.floor(((i / Math.max(4, half)) + 1) * 4.999);
        b.set(cx + i, j, shade(slice % 2 ? CREAM : RED, i > half * 0.4 ? -0.16 : 0));
      }
      const scallop = 1 + Math.round(Math.abs(((i + 30) % 7) - 3) * -0.6) + 2;
      for (let j = 1; j <= scallop; j++) b.set(cx + i, low + j, Math.floor((i + 30) / 7) % 2 ? RED : CREAM);
      if (((i + 29) % 6) === 0) bulb(b, cx + i, low);
    }
    b.oval(cx, tip - 2, 2, 2, GOLD);
    b.line(cx, tip - 4, cx, tip - 9, 0x6b4b3a);
    b.poly([[cx + 1, tip - 9], [cx + 9, tip - 7], [cx + 1, tip - 4]], 0x2f9fd0);
  });
  lamps.push({ x, y: y - 6, r: 44 });
}

/** The sunflower wheel: six gondolas hang from the ring, round a sunflower. */
export function wheel(on, x, y, lamps) {
  const radius = 24;
  thing(on, x, y, 36, 70, 12, (b, cx, cy) => {
    const hx = cx;
    const hy = cy - 36;
    b.oval(cx, cy + 2, 24, 7, WOOD);
    b.oval(cx, cy, 24, 7, shade(WOOD, 0.25));
    for (const side of [-1, 1]) {
      b.poly([[hx - 1, hy], [hx + 2, hy], [hx + (side * 17) + 2, cy + 1], [hx + (side * 17) - 2, cy + 1]], side < 0 ? GREEN : shade(GREEN, -0.18));
    }
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      b.set(hx + (Math.cos(a) * radius), hy + (Math.sin(a) * radius), CREAM);
      b.set(hx + (Math.cos(a) * (radius - 1)), hy + (Math.sin(a) * (radius - 1)), shade(CREAM, -0.18));
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      b.line(hx, hy, hx + (Math.cos(a) * radius), hy + (Math.sin(a) * radius), GREEN);
    }
    for (let k = 0; k < 12; k++) {
      const a = ((k + 0.5) / 12) * Math.PI * 2;
      b.oval(hx + Math.round(Math.cos(a) * 9), hy + Math.round(Math.sin(a) * 9), 3, 3, k % 2 ? GOLD : 0xffd95e);
      bulb(b, hx + (Math.cos(a) * radius), hy + (Math.sin(a) * radius));
    }
    b.oval(hx, hy, 6, 6, 0x8a5a2e);
    for (const [dx, dy] of [[-2, -2], [2, -1], [0, 2], [-1, 0]]) b.set(hx + dx, hy + dy, 0x5c3a1c);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const px = Math.round(hx + (Math.cos(a) * radius));
      const py = Math.round(hy + (Math.sin(a) * radius));
      b.line(px, py, px, py + 4, 0x6b4b3a);
      b.poly([[px - 5, py + 6], [px, py + 3], [px + 6, py + 6]], ROOFS[k]);
      b.rect(px - 4, py + 6, 9, 5, CREAM);
      b.rect(px - 4, py + 9, 9, 2, ROOFS[k]);
      b.set(px - 2, py + 7, 0x6fb7d8);
      b.set(px + 2, py + 7, 0x6fb7d8);
    }
    b.oval(hx, hy, 1, 1, CREAM);
  });
  lamps.push({ x, y: y - 4, r: 40 });
}

/** Teacups on a round floor, with the pot in the middle. */
export function teacups(on, x, y, lamps) {
  thing(on, x, y, 31, 34, 14, (b, cx, cy) => {
    b.oval(cx, cy + 3, 27, 12, 0x8c6fd0);
    b.oval(cx, cy, 27, 12, 0xf5e6ff);
    b.oval(cx, cy, 22, 9, 0xe2ccf4);
    const cup = (dx, dy, colour) => {
      const px = cx + dx;
      const py = cy + dy;
      b.oval(px, py, 8, 3, 0xfffbf1);
      b.poly([[px - 6, py - 9], [px + 7, py - 9], [px + 4, py], [px - 3, py]], colour);
      b.oval(px, py - 9, 6, 2, shade(colour, -0.3));
      b.rect(px - 5, py - 6, 11, 2, CREAM);
      b.rect(px + 7, py - 7, 2, 1, colour);
      b.rect(px + 8, py - 6, 1, 3, colour);
    };
    cup(-4, -5, 0x2fae8f);
    b.oval(cx + 2, cy - 7, 6, 7, 0xf07fa8);
    b.oval(cx + 2, cy - 14, 4, 2, shade(0xf07fa8, -0.2));
    b.oval(cx + 2, cy - 17, 1, 1, GOLD);
    b.line(cx + 8, cy - 8, cx + 12, cy - 13, 0xf07fa8);
    cup(-15, 2, 0xf6a13e);
    cup(13, 3, 0x2f9fd0);
    for (let i = -24; i <= 24; i += 8) bulb(b, cx + i, cy + 3 + Math.round(11 * Math.sqrt(1 - ((i * i) / 740))));
  });
  lamps.push({ x, y, r: 40 });
}

/** The caterpillar train on its oval, resting at the front of it. */
export function caterpillar(on, x, y, lamps) {
  thing(on, x, y, 34, 24, 18, (b, cx, cy) => {
    const rail = (rx, ry, colour) => {
      for (let k = 0; k < 120; k++) {
        const a = (k / 120) * Math.PI * 2;
        b.set(cx + (Math.cos(a) * rx), cy + (Math.sin(a) * ry), colour);
      }
    };
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      b.line(cx + (Math.cos(a) * 24), cy + (Math.sin(a) * 10), cx + (Math.cos(a) * 30), cy + (Math.sin(a) * 14), WOOD);
    }
    rail(25, 11, 0x8d97a3);
    rail(29, 13, 0x8d97a3);
    for (const [k, a] of [2.5, 2.13, 1.76, 1.39, 1.02].entries()) {
      const px = Math.round(cx + (Math.cos(a) * 27));
      const py = Math.round(cy + (Math.sin(a) * 12));
      const head = k === 4;
      b.rect(px - 4, py - 1, 3, 2, 0x333c46);
      b.rect(px + 2, py - 1, 3, 2, 0x333c46);
      b.oval(px, py - 6, head ? 6 : 5, head ? 6 : 5, head || k % 2 ? 0x78c04a : GOLD);
      b.oval(px - 1, py - 8, 2, 1, 0xd6f29b);
      if (!head) continue;
      b.rect(px + 1, py - 8, 2, 3, 0xfffbf1);
      b.set(px + 2, py - 6, 0x173f45);
      b.line(px - 1, py - 12, px - 3, py - 16, 0x6b4b3a);
      b.line(px + 3, py - 12, px + 6, py - 15, 0x6b4b3a);
      b.oval(px - 3, py - 17, 1, 1, RED);
      b.oval(px + 6, py - 16, 1, 1, RED);
    }
  });
  lamps.push({ x, y, r: 34 });
}

/** A stall with a striped awning. @param {number} colour of the stripes @param {boolean} [cone] an ice cream on top */
export function stall(on, x, y, colour, cone, lamps) {
  thing(on, x, y, 15, 40, 4, (b, cx, cy) => {
    b.rect(cx - 10, cy - 9, 21, 10, WOOD);
    b.rect(cx - 11, cy - 11, 23, 3, shade(WOOD, 0.3));
    for (let i = -8; i <= 8; i += 4) b.rect(cx + i, cy - 7, 1, 7, shade(WOOD, -0.2));
    b.rect(cx - 10, cy - 22, 2, 11, 0x6b4b3a);
    b.rect(cx + 9, cy - 22, 2, 11, 0x6b4b3a);
    b.rect(cx - 8, cy - 20, 17, 9, 0x8a5f43);
    bulb(b, cx, cy - 18);
    for (let i = -13; i <= 13; i++) {
      const stripe = Math.floor((i + 13) / 4) % 2 ? CREAM : colour;
      const top = cy - 28 + Math.floor(Math.abs(i) / 4);
      b.rect(cx + i, top, 1, cy - 22 - top, stripe);
      if (((i + 13) % 4) === 1 || ((i + 13) % 4) === 2) b.set(cx + i, cy - 22, stripe);
    }
    if (!cone) return;
    b.poly([[cx - 3, cy - 33], [cx + 4, cy - 33], [cx + 1, cy - 28]], 0xe6a04c);
    b.oval(cx, cy - 36, 4, 3, 0xf7a6c1);
    b.oval(cx, cy - 39, 2, 2, CREAM);
  });
  lamps.push({ x, y, r: 24 });
}
