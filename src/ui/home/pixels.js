/**
 * @file A small drawing board of whole pixels, for the island behind the start screen. No canvas and no DOM: a
 * layer is an array of colours (0xRRGGBB, -1 is nothing), so a test draws it in Node and a screen copies it.
 * `glow` marks the pixels that shine by themselves: lamps, which the evening does not darken.
 */

export const INK = 0x173f45;

/** A fixed number from 0 to 1 for a place, so that grass and waves are the same every time. */
export function noise(x, y, salt = 0) {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt, 2246822519)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** 4x4 ordered dithering: a threshold from 0 to 1 for a pixel. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

/** Between two colours. @param {number} a @param {number} b @param {number} k 0 to 1 */
export function mix(a, b, k) {
  const t = k < 0 ? 0 : Math.min(1, k);
  const r = (a >> 16) + (((b >> 16) - (a >> 16)) * t);
  const g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const l = (a & 255) + (((b & 255) - (a & 255)) * t);
  return ((r | 0) << 16) | ((g | 0) << 8) | (l | 0);
}

/** Lighter above 0, darker below. */
export const shade = (colour, k) => (k > 0 ? mix(colour, 0xffffff, k) : mix(colour, 0x0d1b2a, -k));

export class Layer {
  /** @param {number} width @param {number} height */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Int32Array(width * height).fill(-1);
    this.glow = new Uint8Array(width * height);
  }

  set(x, y, colour, glow = 0) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= this.width || py >= this.height) return;
    this.pixels[(py * this.width) + px] = colour;
    this.glow[(py * this.width) + px] = glow;
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return -1;
    return this.pixels[(y * this.width) + x];
  }

  rect(x, y, width, height, colour, glow = 0) {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) this.set(x + i, y + j, colour, glow);
  }

  /** A filled oval round `cx`, `cy`. */
  oval(cx, cy, rx, ry, colour, glow = 0) {
    for (let j = -ry; j <= ry; j++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((j * j) / ((ry + 0.4) * (ry + 0.4))))));
      for (let i = -half; i <= half; i++) this.set(cx + i, cy + j, colour, glow);
    }
  }

  /** A filled shape with these corners. @param {number[][]} corners */
  poly(corners, colour, glow = 0) {
    const ys = corners.map(([, y]) => y);
    const top = Math.floor(Math.min(...ys));
    const bottom = Math.ceil(Math.max(...ys));
    for (let y = top; y <= bottom; y++) {
      const at = y + 0.01;
      const cuts = [];
      for (let i = 0; i < corners.length; i++) {
        const [x0, y0] = corners[i];
        const [x1, y1] = corners[(i + 1) % corners.length];
        if ((y0 <= at && y1 > at) || (y1 <= at && y0 > at)) cuts.push(x0 + (((at - y0) / (y1 - y0)) * (x1 - x0)));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        for (let x = Math.round(cuts[i]); x < Math.round(cuts[i + 1]); x++) this.set(x, y, colour, glow);
      }
    }
  }

  line(x0, y0, x1, y1, colour, glow = 0) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) this.set(x0 + (((x1 - x0) * i) / steps), y0 + (((y1 - y0) * i) / steps), colour, glow);
  }

  /** The ink line of the series round everything that is drawn so far. */
  outline(colour = INK) {
    const { width, height, pixels } = this;
    const marks = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width) + x;
        if (pixels[i] !== -1) continue;
        if ((x > 0 && pixels[i - 1] !== -1) || (x < width - 1 && pixels[i + 1] !== -1)
          || (y > 0 && pixels[i - width] !== -1) || (y < height - 1 && pixels[i + width] !== -1)) marks.push(i);
      }
    }
    for (const i of marks) pixels[i] = colour;
  }

  /** Put this layer on another one, its corner at `x`, `y`. @param {Layer} target */
  stamp(target, x, y) {
    const dx = Math.round(x);
    const dy = Math.round(y);
    for (let j = 0; j < this.height; j++) {
      for (let i = 0; i < this.width; i++) {
        const at = (j * this.width) + i;
        if (this.pixels[at] !== -1) target.set(dx + i, dy + j, this.pixels[at], this.glow[at]);
      }
    }
  }
}

/**
 * One thing with its ink line, drawn around a point on the ground and put there.
 * @param {Layer} target @param {number} x @param {number} y where its foot is on `target`
 * @param {number} half half its width @param {number} up how high it reaches @param {number} down below the foot
 * @param {(board: Layer, x: number, y: number) => void} draw
 */
export function thing(target, x, y, half, up, down, draw) {
  const board = new Layer((half * 2) + 3, up + down + 3);
  draw(board, half + 1, up + 1);
  board.outline();
  board.stamp(target, Math.round(x) - half - 1, Math.round(y) - up - 1);
}
