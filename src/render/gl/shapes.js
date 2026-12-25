/**
 * @file The shapes of what moves live, on the graphics chip (`ShapeHead` in contracts/picture.js). A shape is brought when
 * it is first asked for, from the one file of its set once that set was loaded; each of its sizes when it is first drawn.
 * Its points are there once, one texel each, and its triangles are the numbers of their corners, in blocks of 32, so that one
 * instanced drawing holds every part of every ride. Nothing is kept twice: what is sent comes from the file again.
 */
import { HEIGHT_PX } from '../../shared/iso.js';
import { createStrip } from './strip.js';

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
 * @param {{ file(name: string): Promise<ArrayBuffer|null> }} source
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

  async function bytesOf(model) {
    const found = within.get(model);
    if (!found) return null;
    if (!whole.has(found.file)) whole.set(found.file, source.file(found.file));
    const bytes = await whole.get(found.file);
    return bytes && new Uint8Array(bytes, found.at, found.length);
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
      within.set(model, { file: shapes.file, at, length });
      const known = files.get(model);
      if (known && !known.head) files.delete(model);
    }
  }

  /** Brings the shapes of a model; a model without any is not asked again. */
  function request(model) {
    let file = files.get(model);
    if (file) return file.promise;
    // `found`: each shape under its name, once asked. A frame asks by names that shows have just put together, and
    // a `Map` answers those much faster than the object of the file.
    file = { promise: null, head: null, data: null, found: new Map() };
    files.set(model, file);
    file.promise = bytesOf(model)
      .then((bytes) => bytes && Object.assign(file, readShape(bytes)))
      .catch((error) => console.warn(`no shape of ${model}`, error))
      .then(() => {});
    return file.promise;
  }

  return {
    register,
    request,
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
      file.found.set(name, (entry = { centre: about.centre, radius: about.radius, lods: about.lods, data: file.data, sizes: [] }));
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
