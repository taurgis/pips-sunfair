/**
 * @file The photos of the park as picture files: what is on the screen, and the portrait of one visitor.
 *
 * For a portrait the park is drawn once more with the camera on them, at a whole number of screen pixels for each pixel
 * of the pictures, so that all of its pixels are equally large. Nothing of the child's stands in front of them, nothing
 * hangs over a head, and the fireworks burst over the part that is kept. Then the park is drawn as it was again.
 */
import { fromPixel, TILE_W, toPixel } from '../../shared/iso.js';

/** Screen pixels for one pixel of the pictures while a portrait is drawn, and pixels of the photo for one. */
const DRAWN = 4;
const KEPT = 2;
/** The guest is in the middle, so many tiles above their feet. */
const MIDDLE = 0.4;
/** The box round their head: tiles to each side, and from where to where above their feet. */
const HEAD = { aside: 0.35, from: 0.15, to: 0.9 };
/** How much a colour has to differ for a pixel to be the guest's, and under this in every channel it is an eye's. */
const OTHER = 24;
const DARK = 90;
/** How much of the screen a photo keeps of somebody who is followed, so that the picture is of them. */
const CLOSE = 0.6;

/** The bytes of a `data:` address as a file. */
function fileOf(address) {
  const bytes = Uint8Array.from(atob(address.slice(address.indexOf(',') + 1)), (byte) => byte.charCodeAt(0));
  return new Blob([bytes], { type: 'image/png' });
}

const inside = (middle, side, all) => Math.max(0, Math.min(all - side, middle - side / 2));

/**
 * The middle of what is on a canvas, or the part around `at` (in its own pixels), at another size, as a picture file.
 * Made at once: `toBlob` waits for a quiet moment, on a slow device more than a second, and a game that is closed
 * meanwhile has no picture.
 */
export function snapshot(from, width, height, at = null) {
  const to = document.createElement('canvas');
  to.width = width || from.width;
  to.height = height || from.height;
  const scale = Math.max(to.width / from.width, to.height / from.height);
  const [w, h] = [to.width / scale, to.height / scale].map((side) => side * (at ? CLOSE : 1));
  const [cx, cy] = at ?? [from.width / 2, from.height / 2];
  to.getContext('2d')?.drawImage(from, inside(cx, w, from.width), inside(cy, h, from.height), w, h, 0, 0, to.width, to.height);
  return Promise.resolve(fileOf(to.toDataURL('image/png')));
}

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {{ portray(n: number|null, gone?: boolean): void, facing(): number }} crowd
 * @param {(n: number) => number[]|null} spot where a visitor is: x, y and height in tiles
 * @param {(at: number[], camera: import('../../contracts.js').Camera|null, screen: { width: number, height: number }|null) => void} draw
 * draws the park, with nothing in front of `at`; without a camera as it was
 */
export function createPortraits(painter, crowd, spot, draw) {
  /**
   * Draws the park for a portrait, gives the canvas and the part of it that is the photo to `use`, and draws it back.
   * @param {(canvas: HTMLCanvasElement, part: number[], head: number[]) => T} use
   * @template T
   * @returns {T|null}
   */
  function frame(n, width, height, gone, use) {
    const at = spot(n);
    if (!at) return null;
    const canvas = /** @type {HTMLCanvasElement} */ (painter.gl.canvas);
    const css = [canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height];
    const sharp = canvas.width / css[0];
    const zoom = DRAWN / sharp;
    const [x, y, up = 0] = at;
    const [px, py] = toPixel(...painter.seen?.(x, y) ?? [x, y], up + MIDDLE);
    /* The camera stands so that the pixels of the pictures begin at the corner of the screen. */
    const whole = (middle, side) => Math.round(middle - side / zoom / 2) + side / zoom / 2;
    const [cx, cy] = [whole(px, css[0]), whole(py, css[1])];
    const flat = fromPixel(cx, cy);
    const [tx, ty] = painter.back?.(...flat) ?? flat;
    const size = [width, height].map((side, i) => Math.min([canvas.width, canvas.height][i], (side / KEPT) * DRAWN));
    const corner = size.map((side, i) => DRAWN * Math.round(([canvas.width, canvas.height][i] - side) / 2 / DRAWN));
    const part = [...corner, ...size];
    crowd.portray(n, gone);
    draw(at, { x: tx, y: ty, zoom }, { width: size[0] / sharp, height: size[1] / sharp });
    const [gx, high] = painter.toScreen(x, y, up + HEAD.to);
    const [, low] = painter.toScreen(x, y, up + HEAD.from);
    const aside = HEAD.aside * TILE_W * zoom;
    const head = [(gx - aside) * sharp, high * sharp, 2 * aside * sharp, (low - high) * sharp].map(Math.round);
    const made = use(canvas, part, head);
    crowd.portray(null);
    draw(at, null, null);
    return made;
  }

  /**
   * The pixels of a box of the canvas as they are now.
   * @param {HTMLCanvasElement} canvas @param {number[]} box x, y, width, height
   */
  function read(canvas, box) {
    const [x, y, w, h] = box;
    const to = document.createElement('canvas');
    to.width = w;
    to.height = h;
    const pen = to.getContext('2d', { willReadFrequently: true });
    pen?.drawImage(canvas, x, y, w, h, 0, 0, w, h);
    return pen?.getImageData(0, 0, w, h).data ?? null;
  }

  /**
   * A canvas with the part of another at this size, its pixels sharp.
   * @param {HTMLCanvasElement} from @param {number[]} part x, y, width, height
   */
  function cut(from, part, width, height) {
    const [x, y, w, h] = part;
    const to = document.createElement('canvas');
    to.width = width;
    to.height = height;
    const pen = to.getContext('2d');
    if (pen) pen.imageSmoothingEnabled = false;
    pen?.drawImage(from, x, y, w, h, 0, 0, width, height);
    return to;
  }

  return {
    /** @returns {Blob|null} null when they are not there */
    take: (n, width, height) => frame(n, width, height, false, (canvas, part) => fileOf(cut(canvas, part, width, height).toDataURL('image/png'))),
    /**
     * The portrait as it would be now, and how good it is: how much they look our way (1 to -1), and how many pixels of
     * their head show, which is less when a beam or a pole crosses it, and how many are dark. `file` makes the picture file.
     * @returns {{ facing: number, clear: number, eyes: number, file: () => Blob }|null}
     */
    pose(n, width, height) {
      const shown = frame(n, width, height, false, (canvas, part, head) => ({ head, data: read(canvas, head), photo: cut(canvas, part, width, height) }));
      const bare = shown && frame(n, width, height, true, (canvas) => read(canvas, shown.head));
      if (!shown?.data || !bare) return null;
      let clear = 0;
      let eyes = 0;
      for (let i = 0; i < shown.data.length; i += 4) {
        const off = Math.abs(shown.data[i] - bare[i]) + Math.abs(shown.data[i + 1] - bare[i + 1]) + Math.abs(shown.data[i + 2] - bare[i + 2]);
        if (off <= OTHER) continue;
        clear++;
        if (Math.max(shown.data[i], shown.data[i + 1], shown.data[i + 2]) < DARK) eyes++;
      }
      return { facing: crowd.facing(), clear, eyes, file: () => fileOf(shown.photo.toDataURL('image/png')) };
    },
  };
}
