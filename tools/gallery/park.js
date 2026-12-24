/**
 * @file A shape as the park shows it when it is live: in the park's view and pixels, turning, with its ink line. Drawn
 * here by the bake's own code, so that it can be held against a baked picture.
 */
import { picture, project } from '../bake/picture.mjs';
import { SCALE } from '../bake/shapes.mjs';
import { LAMP } from '../bake/triangles.mjs';
import { screenY, SIZES } from '../bake/view.mjs';
import { PALETTE } from '../../src/shared/palette.js';
import { canvasOf } from './paint.js';

/** Seconds for once round. */
const ROUND = 6;

/** Turns `[x, height, y]` about the upright axis, 0 to 1 round: 0 leaves it looking to +y, a quarter to +x. */
function turned([x, h, y], turn) {
  const a = turn * Math.PI * 2;
  return [x * Math.cos(a) + y * Math.sin(a), h, -x * Math.sin(a) + y * Math.cos(a)];
}

/** One of the three sizes of a shape as the bake takes a model apart: three corners for each triangle. */
function meshOf(shape, data, size) {
  const [from, , at, used] = shape.lods[size];
  const view = new DataView(data.buffer, data.byteOffset);
  const mesh = {
    position: new Float64Array(used * 3),
    normal: new Float64Array(used * 3),
    colour: new Float64Array(used * 3),
    slot: new Uint8Array(used / 3),
    flags: new Uint8Array(used / 3),
  };
  for (let i = 0; i < used; i++) {
    const o = from + view.getUint16(at + i * 2, true) * 12;
    const number = view.getUint8(o + 7);
    mesh.position.set([0, 2, 4].map((k) => view.getInt16(o + k, true) / SCALE), i * 3);
    mesh.normal.set([8, 9, 10].map((k) => view.getInt8(o + k) / 127), i * 3);
    mesh.colour.set([1, 3, 5].map((k) => parseInt(PALETTE[number].slice(k, k + 2), 16)), i * 3);
    mesh.slot[(i / 3) | 0] = number;
    mesh.flags[(i / 3) | 0] = view.getUint8(o + 11) ? LAMP : 0;
  }
  return mesh;
}

export function createParkView(canvases) {
  let shown = null;
  let asked = 0;

  /** The picture at `turn`, on a canvas that is as large however it is turned. */
  function shot(turn) {
    const { shape, mesh, level, look } = shown;
    const at = { ...mesh, position: new Float64Array(mesh.position.length), normal: new Float64Array(mesh.normal.length) };
    for (let i = 0; i < mesh.position.length; i += 3) {
      at.position.set(turned(mesh.position.subarray(i, i + 3), turn), i);
      at.normal.set(turned(mesh.normal.subarray(i, i + 3), turn), i);
    }
    const made = picture(at, project(at), level);
    const zoom = SIZES[level];
    const [cx, cy, cz] = shape.centre;
    const reach = Math.ceil((Math.hypot(cx, cz) + shape.radius) * 48 * zoom) + 3;
    const tall = Math.ceil(shape.radius * 48 * zoom) + reach;
    const canvas = Object.assign(document.createElement('canvas'), { width: reach * 2, height: tall });
    const pixels = (x, y) => made.data.subarray((y * made.width + x) * 3, (y * made.width + x) * 3 + 3);
    const origin = [reach, Math.round(tall / 2 - screenY(0, cy, 0) * zoom)];
    canvas.getContext('2d').drawImage(canvasOf(made.width, made.height, pixels, look), origin[0] - made.ax, origin[1] - made.ay);
    return canvas;
  }

  function draw(seconds) {
    const picture = shot((seconds / ROUND) % 1);
    for (const [canvas, zoom] of canvases) {
      if (canvas.width !== picture.width || canvas.height !== picture.height) {
        Object.assign(canvas, { width: picture.width, height: picture.height });
        canvas.style.width = `${picture.width * zoom}px`;
      }
      const context = canvas.getContext('2d');
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(picture, 0, 0);
    }
  }

  const tick = (now) => {
    if (shown) draw(now / 1000);
    asked = requestAnimationFrame(tick);
  };

  return {
    /** Turns this shape, in one of the three sizes: 64, 32 or 16 pixels for a tile. */
    show(shapes, name, size, look = {}) {
      const shape = shapes.head.shapes[name];
      shown = { shape, mesh: meshOf(shape, shapes.data, size), level: size, look };
      draw(performance.now() / 1000);
      if (!asked) asked = requestAnimationFrame(tick);
    },
    stop() {
      shown = null;
    },
  };
}
