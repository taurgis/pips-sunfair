/** @file Puts all pictures of one model into one strip: cut to what is drawn, the same picture only once. */

/** Takes off the empty rows and columns round a picture. */
export function crop({ width, height, ax, ay, data }) {
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 3]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  if (right <= left) [left, top, right, bottom] = [0, 0, 1, 1];
  const w = right - left, h = bottom - top;
  const out = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) out.set(data.subarray(((y + top) * width + left) * 3, ((y + top) * width + right) * 3), y * w * 3);
  return { width: w, height: h, ax: ax - left, ay: ay - top, data: out };
}

/** How wide a strip is at least; a wider picture makes a wider strip. */
const WIDTH = 1024;

/**
 * @param {ReturnType<typeof crop>[]} pictures
 * @returns the strip, and for each picture its cut, in the same order
 */
export function strip(pictures) {
  const width = Math.max(WIDTH, ...pictures.map((p) => p.width));
  const seen = new Map();
  const unique = [];
  const keys = pictures.map((p) => {
    const key = `${p.width}x${p.height}:${Buffer.from(p.data).toString('base64')}`;
    if (!seen.has(key)) seen.set(key, unique.push(p) - 1);
    return seen.get(key);
  });
  const order = unique.map((_, i) => i).sort((a, b) => unique[b].height - unique[a].height || unique[b].width - unique[a].width || a - b);
  const places = [];
  let x = 0, y = 0, row = 0, used = 1;
  for (const i of order) {
    const p = unique[i];
    if (x + p.width > width) [x, y, row] = [0, y + row, 0];
    places[i] = [x, y];
    x += p.width;
    used = Math.max(used, x);
    row = Math.max(row, p.height);
  }
  const height = Math.max(1, y + row);
  const data = new Uint8Array(used * height * 3);
  unique.forEach((p, i) => {
    const [px, py] = places[i];
    for (let v = 0; v < p.height; v++) data.set(p.data.subarray(v * p.width * 3, (v + 1) * p.width * 3), ((py + v) * used + px) * 3);
  });
  const cuts = pictures.map((p, n) => {
    const [px, py] = places[keys[n]];
    const first = unique[keys[n]];
    return { x: px, y: py, w: first.width, h: first.height, ax: p.ax, ay: p.ay };
  });
  return { width: used, height, data, cuts };
}
