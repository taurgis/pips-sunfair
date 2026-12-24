/**
 * @file The shapes of what moves live, on the graphics chip (`ShapeHead` in contracts/picture.js). A shape is brought when
 * it is first asked for, from the one file of its set once that set was loaded; each of its sizes when it is first drawn:
 * its triangles in blocks of 32, every corner written out, so that one instanced drawing holds every part of every ride.
 */
import { createTexture } from './device.js';

/** Triangles in a block, and texels a block takes: three corners a triangle, two texels a corner. */
export const BLOCK = 32;
const TEXELS = BLOCK * 6;
/** Blocks in a row of the picture of corners. */
const ACROSS = 4;
export const WIDTH = TEXELS * ACROSS;

/** The corners of one size written out: x, height, y, colour, then the normal and whether it is a lamp. */
export function expand(data, [pointsAt, , indicesAt, used]) {
  const view = new DataView(data);
  const rows = Math.ceil(used / 3 / BLOCK / ACROSS);
  const out = new Int16Array(rows * WIDTH * 4);
  for (let i = 0; i < used; i++) {
    const at = pointsAt + view.getUint16(indicesAt + i * 2, true) * 12;
    out.set([view.getInt16(at, true), view.getInt16(at + 2, true), view.getInt16(at + 4, true), view.getUint8(at + 7),
      view.getInt8(at + 8), view.getInt8(at + 9), view.getInt8(at + 10), view.getUint8(at + 11)], i * 8);
  }
  return { texels: out, rows, blocks: Math.ceil(used / 3 / BLOCK), triangles: used / 3 };
}

/** The head of a `.shape.bin`, and the bytes to which its offsets count. @param {ArrayBuffer} bytes */
export function readShape(bytes) {
  const view = new DataView(bytes);
  if (view.getUint32(0, false) !== 0x50534831) throw new Error('not a shape');
  const length = view.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 8, length)));
  return { head, data: bytes.slice(8 + length) };
}

/**
 * @param {WebGL2RenderingContext} gl
 * @param {{ shape(model: string): Promise<ArrayBuffer|null>, file(name: string): Promise<ArrayBuffer|null> }} source
 */
export function createShapes(gl, source) {
  /** model → { promise, head, data } */
  const files = new Map();
  /** model → the file of its set and where in it its shapes lie; and each such file, brought once */
  const within = new Map();
  const whole = new Map();
  /** shape → for each size where it lies, once drawn */
  const placed = new Map();
  let store = new Int16Array(64 * WIDTH * 4);
  let used = 0;
  let texture = null;
  let height = 0;

  function make() {
    height = store.length / (WIDTH * 4);
    texture = createTexture(gl, WIDTH, height, gl.RGBA16I);
    if (used) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WIDTH, used, gl.RGBA_INTEGER, gl.SHORT, store);
  }

  async function bytesOf(model) {
    const found = within.get(model);
    if (!found) return source.shape(model);
    if (!whole.has(found.file)) whole.set(found.file, source.file(found.file));
    const bytes = await whole.get(found.file);
    return bytes && bytes.slice(found.at, found.at + found.length);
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
    file = { promise: null, head: null, data: null };
    files.set(model, file);
    file.promise = bytesOf(model)
      .then((bytes) => bytes && Object.assign(file, readShape(bytes)))
      .catch((error) => console.warn(`no shape of ${model}`, error))
      .then(() => {});
    return file.promise;
  }

  /** Room for more rows, then the corners go to the graphics chip. */
  function keep({ texels, rows }) {
    const top = used;
    let size = height;
    while (top + rows > size) size *= 2;
    if (size !== height) {
      const next = new Int16Array(size * WIDTH * 4);
      next.set(store);
      store = next;
    }
    store.set(texels, top * WIDTH * 4);
    used = top + rows;
    if (size !== height) {
      gl.deleteTexture(texture);
      make();
    } else {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, top, WIDTH, rows, gl.RGBA_INTEGER, gl.SHORT, texels);
    }
    return top * ACROSS;
  }

  make();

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
      const about = file?.head?.shapes[name] ?? null;
      if (!about) return null;
      let entry = placed.get(about);
      if (!entry) placed.set(about, (entry = { centre: about.centre, radius: about.radius, lods: about.lods, data: file.data, sizes: [] }));
      return entry;
    },
    /** Where the blocks of size `lod` of a shape begin, and how many. */
    size(entry, lod) {
      let size = entry.sizes[lod];
      if (!size) {
        const made = expand(entry.data, entry.lods[lod]);
        size = entry.sizes[lod] = { from: keep(made), blocks: made.blocks, triangles: made.triangles };
      }
      return size;
    },
    get texture() {
      return texture;
    },
    get bytes() {
      return height * WIDTH * 8;
    },
    /** After the graphics context came back: what was there is there again. */
    restore: make,
    free() {
      gl.deleteTexture(texture);
    },
  };
}
