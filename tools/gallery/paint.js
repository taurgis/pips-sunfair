/** @file From the numbers of a picture to pixels on a canvas, with one plain daylight. */
import { CODE_INK, CODE_LAMP, DIRECTIONS, PALETTE, ROLES } from '../../src/shared/palette.js';

/** To the sun at noon and the colours of sky and sun, as the sketch has them (docs/reference/park/site/js/light.js). */
export const SUN = [0.6, 0.7, 0.39];
export const SKY_LIGHT = [0.7, 0.75, 0.86];
export const SUN_LIGHT = [0.4, 0.37, 0.24];
const LOUD = ['#ff00ff', '#00ffff', '#ffff00', '#00ff00', '#ff0000', '#0000ff', '#ff8800', '#8800ff', '#00ff88', '#ff0088'];

/** The colour of each number. With `loud`, every role in a colour that hurts, so one that is missing is seen. */
export function colours(loud) {
  return PALETTE.map((hex, n) => {
    const role = n > 0 && n <= ROLES.length * 4 ? Math.floor((n - 1) / 4) : -1;
    const shown = loud && role >= 0 && (n - 1) % 4 !== 3 ? LOUD[role] : hex;
    return [1, 3, 5].map((i) => parseInt(shown.slice(i, i + 2), 16));
  });
}

export const legend = () => ROLES.map((role, i) => ({ role, colour: LOUD[i] }));

/**
 * The colour `rgb` on a surface that faces `n` (x, height, y), lit in three steps, as the sketch lights its park: by
 * that, neighbouring directions look alike.
 */
export function lit(rgb, n) {
  const facing = n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2];
  const step = facing > 0.62 ? 1 : facing > 0.22 ? 0.62 : 0.12;
  return rgb.map((v, i) => Math.min(255, v * (SKY_LIGHT[i] * (0.86 + 0.14 * n[1]) + SUN_LIGHT[i] * step)));
}
export const greyOf = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/** A canvas of the pixels of a picture that `at(x, y)` gives: [number, code, depth]. With `shadow` it is a shadow. */
export function canvasOf(w, h, at, { grey = false, loud = false, shadow = false } = {}) {
  const table = colours(loud);
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const image = new ImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [number, code] = at(x, y);
      if (!number) continue;
      if (shadow) {
        image.data.set([20, 40, 30, 170], (y * w + x) * 4);
        continue;
      }
      let rgb = code === CODE_LAMP || code === CODE_INK ? table[number] : lit(table[number], DIRECTIONS[code - 2]);
      if (grey) rgb = Array.from({ length: 3 }, () => greyOf(...rgb));
      image.data.set([...rgb, 255], (y * w + x) * 4);
    }
  }
  canvas.getContext('2d').putImageData(image, 0, 0);
  return canvas;
}

/** The pixels of an image file, untouched by the browser. */
export async function pixelsOf(url) {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  return context.getImageData(0, 0, bitmap.width, bitmap.height);
}

/** One cut of a strip as a canvas. */
export function cutCanvas(image, cut, options) {
  const at = (x, y) => {
    const i = ((cut.y + y) * image.width + cut.x + x) * 4;
    return [image.data[i], image.data[i + 1], image.data[i + 2]];
  };
  return canvasOf(cut.w, cut.h, at, options);
}

/** Shows a canvas `zoom` times as large, with its pixels sharp. */
export function show(canvas, zoom, title) {
  canvas.style.width = `${canvas.width * zoom}px`;
  canvas.style.height = `${canvas.height * zoom}px`;
  const box = document.createElement('figure');
  const name = document.createElement('figcaption');
  name.textContent = title;
  box.append(canvas, name);
  return box;
}
