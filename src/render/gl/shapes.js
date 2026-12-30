/**
 * @file The shapes of what moves live, on the graphics chip (`ShapeHead` in contracts/picture.js). A shape is brought when
 * it is first asked for, from the one file of its set once that set was loaded; each of its sizes when it is first drawn.
 * Its points are there once, one texel each, and its triangles are the numbers of their corners, in blocks of 32, so that one
 * instanced drawing holds every part of every ride. Nothing is kept twice: what is sent comes from the file again.
 */
import { HEIGHT_PX } from '../../shared/iso.js';
import { unpackShape } from '../../shared/shapes-packed.js';
import { createStrip } from './strip.js';

/**
 * So many milliseconds of reading shapes before the page may do something else. A pause lasts until the park has drawn
 * its picture, so short turns cost a slow device a picture for every few models.
 */
const AT_ONCE = 20;
/** Triangles in a block. */
export const BLOCK = 32;
/** Texels in a row of the picture of points, and of that of corners: sixteen blocks. */
export const POINTS_WIDE = 1024;
export const CORNERS_WIDE = BLOCK * 3 * 16;

/** The points of one size as texels: the 12 bytes of the file in three of the four numbers. */
export function pointsOf(bytes, at, count) {
  const out = new Uint32Array(count * 4);
  const view = new DataView(bytes.buffer, bytes.byteOffset + at, count * 12);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) out[i * 4 + k] = view.getUint32(i * 12 + k * 4, true);
  }
  return out;
}

/** The corners of one size, three for a triangle, filled up to whole blocks: a triangle of three times point 0 is nothing. */
export function cornersOf(bytes, at, used) {
  const out = new Uint16Array(Math.ceil(used / 3 / BLOCK) * BLOCK * 3);
  const view = new DataView(bytes.buffer, bytes.byteOffset + at, used * 2);
  for (let i = 0; i < used; i++) out[i] = view.getUint16(i * 2, true);
  return out;
}

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** How far along `way` from `from` the triangle a, b, c is met (Möller and Trumbore), or 0 when it is not. */
export function crosses(from, way, a, b, c) {
  const one = minus(b, a), two = minus(c, a);
  const p = cross(way, two);
  const det = dot(one, p);
  if (Math.abs(det) < 1e-9) return 0;
  const s = minus(from, a);
  const u = dot(s, p) / det;
  const q = cross(s, one);
  const v = dot(way, q) / det;
  return u < 0 || v < 0 || u + v > 1 ? 0 : Math.max(0, dot(two, q) / det);
}

/** The head of a `.shape.bin`, and the bytes to which its offsets count. @param {Uint8Array} file */
export function readShape(file) {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (view.getUint32(0, false) !== 0x50534831) throw new Error('not a shape');
  const length = view.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(file.subarray(8, 8 + length)));
  return { head, data: file.subarray(8 + length) };
}

/**
 * @param {WebGL2RenderingContext} gl
 * @param {{ file(name: string, fresh?: boolean): Promise<ArrayBuffer|null> }} source
 */
export function createShapes(gl, source) {
  /** model → { promise, head, data } */
  const files = new Map();
  /** model → the file of its set and where in it its shapes lie; and each such file, brought once */
  const within = new Map();
  const whole = new Map();
  const points = createStrip(gl, {
    width: POINTS_WIDE, rows: 16, format: gl.RGBA32UI, layout: gl.RGBA_INTEGER, type: gl.UNSIGNED_INT, numbers: 4, bytes: 16,
  });
  const corners = createStrip(gl, {
    width: CORNERS_WIDE, rows: 64, format: gl.R16UI, layout: gl.RED_INTEGER, type: gl.UNSIGNED_SHORT, numbers: 1, bytes: 2,
  });

  let turn = Promise.resolve();
  let worked = 0;

  /**
   * One after the other, with a pause now and then: a whole set is asked for at once, and putting all its shapes back
   * into the form that is read (shared/shapes-packed.js) in one step would be a long one on a slow tablet.
   */
  function inTurn(run) {
    const done = turn.then(async () => {
      if (worked > AT_ONCE) {
        await new Promise((resolve) => { setTimeout(resolve); });
        worked = 0;
      }
      const from = performance.now();
      run();
      worked += performance.now() - from;
    });
    turn = done.catch(() => {});
    return done;
  }

  /** Reads the shapes of a model. A file that did not come, or cannot be read, is not kept: the next one to ask gets it anew. */
  async function read(model, file, fresh) {
    const found = within.get(model);
    if (!found) return;
    const coming = whole.get(found.file) ?? source.file(found.file, fresh);
    whole.set(found.file, coming);
    try {
      const bytes = await coming;
      if (!bytes) throw new Error(`no ${found.file}`);
      await inTurn(() => Object.assign(file, readShape(unpackShape(new Uint8Array(bytes, found.at, found.length)))));
    } catch (error) {
      if (whole.get(found.file) === coming) whole.delete(found.file);
      throw error;
    }
  }

  /**
   * One size of one shape into the two pictures. A function of its own: what `pointsOf` waits for is then only made when
   * a size is brought, not each time `size` is asked.
   */
  function bring(entry, lod) {
    const [pointsAt, count, cornersAt, used] = entry.lods[lod];
    const blocks = Math.ceil(used / 3 / BLOCK);
    return {
      points: points.add(count, () => pointsOf(entry.data, pointsAt, count)),
      from: corners.add(blocks * BLOCK * 3, () => cornersOf(entry.data, cornersAt, used)) / (BLOCK * 3),
      blocks,
      triangles: used / 3,
    };
  }

  /**
   * Where the shapes of the models of a loaded set lie (`SetSheet.shapes`). A model that was not found before is tried again.
   * @param {{ file: string, at: Record<string, [number, number]> }} [shapes]
   */
  function register(shapes) {
    for (const [model, [at, length]] of Object.entries(shapes?.at ?? {})) {
      const known = files.get(model);
      // One that is on its way stays: whoever waits for it asks afterwards whether it is here.
      if (known && !known.head && (known.failed || !within.has(model))) files.delete(model);
      within.set(model, { file: shapes.file, at, length });
    }
  }

  /**
   * Brings the shapes of a model. Those that did not come are tried again by who asks once more, not by a frame that
   * would draw them. `fresh`: past what the browser kept.
   */
  function request(model, fresh = false) {
    let file = files.get(model);
    if (file && !file.failed) return file.promise;
    // `found`: each shape under its name, once asked. A frame asks by names that shows have just put together, and
    // a `Map` answers those much faster than the object of the file.
    file = { promise: null, head: null, data: null, failed: false, found: new Map() };
    files.set(model, file);
    file.promise = read(model, file, fresh).catch((error) => {
      file.failed = true;
      console.warn(`no shape of ${model}`, error);
    });
    return file.promise;
  }

  return {
    register,
    request,
    /** Whether the shapes of a model are here. @param {string} model */
    has: (model) => Boolean(files.get(model)?.head),
    /**
     * A shape that is here, or null while its file is on its way. `centre`, `radius` and its three `sizes`.
     * @param {string} model @param {string} name
     */
    find(model, name) {
      const file = files.get(model);
      if (!file) request(model);
      let entry = file?.found.get(name);
      if (entry) return entry;
      const about = file?.head?.shapes[name];
      if (!about) return null;
      const { centre, radius, lods, runs } = about;
      file.found.set(name, (entry = { centre, radius, lods, runs, data: file.data, sizes: [] }));
      return entry;
    },
    /** Where a hat goes on a shape, or null while its file is on its way. @param {string} model @param {string} name */
    head(model, name) {
      const file = files.get(model);
      if (!file) request(model);
      return file?.head?.shapes[name]?.head ?? null;
    },
    /** Where size `lod` of a shape lies: `from` its first block and how many `blocks`, and the texel of its `points`. */
    size: (entry, lod) => (entry.sizes[lod] ??= bring(entry, lod)),
    /**
     * How far a shape reaches as it is seen `face` quarters turned, in large pixels: left, top, right, bottom. A ball round
     * it would be much larger. With `below`, only of the points lower than that, in tiles.
     */
    reach(entry, face, below = Infinity) {
      const [at, count] = entry.lods[0];
      const list = pointsOf(entry.data, at, count);
      const [cos, sin] = [[1, 0], [0, 1], [-1, 0], [0, -1]][face];
      const box = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < count * 4; i += 4) {
        const x = ((list[i] << 16) >> 16) / 2000, h = (list[i] >> 16) / 2000, y = ((list[i + 1] << 16) >> 16) / 2000;
        if (h >= below) continue;
        const u = cos * x + sin * y, v = cos * y - sin * x;
        const across = (u - v) * 32, down = (u + v) * 16 - h * HEIGHT_PX;
        box[0] = Math.min(box[0], across);
        box[1] = Math.min(box[1], down);
        box[2] = Math.max(box[2], across);
        box[3] = Math.max(box[3], down);
      }
      return box;
    },
    /**
     * Whether something of a shape lies between a point of it, x, height, y, and the eye that sees it `face` quarters turned.
     * What is nearer to the point than a quarter of a tile does not count: a lamp is inside its own lantern.
     */
    hides(entry, face, [x, h, y]) {
      const [at, count, indices, used] = entry.lods[1];
      const list = pointsOf(entry.data, at, count);
      const corners = new DataView(entry.data.buffer, entry.data.byteOffset + indices, used * 2);
      // Towards the eye: the screen looks down along (1, 1) of the ground, turned back into the shape.
      const [cos, sin] = [[1, 0], [0, 1], [-1, 0], [0, -1]][face];
      const way = [cos - sin, 32 / HEIGHT_PX, sin + cos];
      const point = (k) => {
        const i = corners.getUint16(k * 2, true) * 4;
        return [((list[i] << 16) >> 16) / 2000, (list[i] >> 16) / 2000, ((list[i + 1] << 16) >> 16) / 2000];
      };
      for (let t = 0; t < used; t += 3) {
        if (crosses([x, h, y], way, point(t), point(t + 1), point(t + 2)) > 0.25) return true;
      }
      return false;
    },
    /** The two pictures, to bind. */
    get textures() {
      return { points: points.texture, corners: corners.texture };
    },
    get bytes() {
      return points.bytes + corners.bytes;
    },
    /** After the graphics context came back: what was there is there again. */
    restore() {
      points.restore();
      corners.restore();
    },
    free() {
      points.free();
      corners.free();
    },
  };
}
