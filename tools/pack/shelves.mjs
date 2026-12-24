/**
 * @file Lays rectangles on pages: highest first, each as low as it fits (a skyline), as many pages as it takes.
 * Several widths are tried, and the one that needs the least room wins.
 */

export const PAGE = 2048;
const GAP = 0;

/** Where a box of width `w` lies lowest on the skyline `line`: pieces [x, width, height used]. */
function lowest(line, width, w) {
  let best = null;
  for (let i = 0; i < line.length; i++) {
    const x = line[i][0];
    if (x + w > width) break;
    let y = 0;
    for (let j = i; j < line.length && line[j][0] < x + w; j++) y = Math.max(y, line[j][2]);
    if (!best || y < best.y) best = { x, y };
  }
  return best;
}

/** The skyline after a box from `x`, `w` wide, up to `top`. */
function raise(line, x, w, top) {
  const out = [];
  for (const [at, wide, high] of line) {
    if (at + wide <= x || at >= x + w) out.push([at, wide, high]);
    else {
      if (at < x) out.push([at, x - at, high]);
      if (at + wide > x + w) out.push([x + w, at + wide - x - w, high]);
    }
  }
  out.push([x, w, top]);
  return out.sort((a, b) => a[0] - b[0]);
}

function lay(boxes, order, width) {
  const places = [];
  const pages = [];
  let line;
  for (const i of order) {
    const { w, h } = boxes[i];
    let spot = pages.length ? lowest(line, width + GAP, w + GAP) : null;
    if (!spot || spot.y + h > PAGE) {
      pages.push({ w: width, h: 0 });
      line = [[0, width + GAP, 0]];
      spot = { x: 0, y: 0 };
    }
    places[i] = { page: pages.length - 1, x: spot.x, y: spot.y };
    pages.at(-1).h = Math.max(pages.at(-1).h, spot.y + h);
    line = raise(line, spot.x, w + GAP, spot.y + h + GAP);
  }
  return { places, pages };
}

const room = ({ pages }) => pages.reduce((sum, p) => sum + p.w * p.h, 0);

/**
 * @param {{ w: number, h: number }[]} boxes
 * @returns for each box its `page`, `x`, `y`, and the size of each page
 */
export function shelves(boxes) {
  const widest = Math.max(1, ...boxes.map((b) => b.w));
  if (widest > PAGE) throw new Error(`a picture of ${widest} pixels is wider than a page`);
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b].h - boxes[a].h || boxes[b].w - boxes[a].w || a - b);
  const area = boxes.reduce((sum, b) => sum + (b.w + GAP) * (b.h + GAP), 0);
  const least = Math.max(widest, Math.ceil(Math.sqrt(area) / 2));
  const widths = [PAGE];
  for (let w = Math.ceil(least / 64) * 64; w < Math.min(PAGE, Math.max(least, Math.sqrt(area)) * 2); w += 64) widths.push(w);
  return widths.map((width) => lay(boxes, order, width)).reduce((best, next) => (room(next) < room(best) ? next : best));
}
