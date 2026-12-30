/**
 * @file The sheets of pictures on the graphics chip (tools/pack/ makes them, `SetSheet` in contracts/picture.js). A set comes
 * in pieces and can be dropped. Every picture of every model has a number that stays the same, loaded or not.
 */
import { turnDir } from '../../shared/catalog/facing.js';
import { LIT } from '../../shared/shape.js';
import { createTexture } from './device.js';

/** @typedef {import('../../contracts/picture.js').SetSheet} SetSheet */
/** @typedef {import('../../contracts/picture.js').Cut} Cut */

/** Frames that are no part put over a model but the whole of it in another form: the station that lies the other way. */
const INSTEAD = { coaster: ['w'] };
/** A piece of a picture brought over in one step: at most this many pixels. */
const PIECE = 512 * 1024;
const RECT_ROWS = 32;
const CAST_ROWS = 4;

/** The numbers of a picture as they are: nothing multiplied in, no colour changed. */
const EXACT = /** @type {ImageBitmapOptions} */ ({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' });

/** @param {string} url @returns {Promise<HTMLImageElement>} */
function element(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      // Decoded before the first piece is asked for, so that no step has to wait for it.
      const ready = () => resolve(image);
      if (image.decode) image.decode().then(ready, ready);
      else ready();
    };
    image.onerror = () => reject(new Error(`no picture ${url}`));
    image.src = url;
  });
}

/**
 * A picture in pieces of `rows` rows, each to be brought over in one step.
 * @param {ImageBitmap|HTMLImageElement} image
 * @returns {Promise<{ top: number, height: number, from: ImageBitmap|HTMLImageElement, skip: number }[]>}
 */
async function cutUp(image, width, height, rows) {
  const tops = Array.from({ length: Math.ceil(height / rows) }, (_, i) => i * rows);
  const bitmap = window.ImageBitmap && image instanceof window.ImageBitmap ? image : null;
  const pieces = await Promise.all(tops.map(async (top) => {
    const piece = { top, height: Math.min(rows, height - top), from: image, skip: top };
    if (!bitmap) return piece;
    return { ...piece, from: await createImageBitmap(bitmap, 0, top, width, piece.height, EXACT), skip: 0 };
  }));
  bitmap?.close();
  return pieces;
}

/**
 * The sheets as they are served, from `base`. Each of these can be asked for `fresh`: past what the service worker and the
 * browser kept, which may be of another version of the game than the one that runs.
 */
export function webSource(base) {
  // The worker keeps files under their plain names, so with something behind the name it goes to the server.
  const ask = (name, fresh) => (fresh ? fetch(`${base}${name}?fresh`, { cache: 'reload' }) : fetch(`${base}${name}`));
  return {
    /** @param {string} set @param {boolean} [fresh] @returns {Promise<SetSheet>} */
    async sheet(set, fresh) {
      const answer = await ask(`${set}.json`, fresh);
      if (!answer.ok) throw new Error(`no sheet for ${set}: ${answer.status}`);
      const sheet = await answer.json();
      // Without `packed` it is a copy that a version from before kept for offline, with shapes in the old form.
      const shapes = sheet.packed ?? sheet.shapes;
      // A later version may write them in a way that this one does not know. Without them its rides would be half there.
      if (!shapes && Object.values(sheet.models).some((model) => model.live)) throw new Error(`the sheet of ${set} is of another version`);
      return { ...sheet, shapes };
    },
    /**
     * The picture of a page, decoded away from the screen where the browser can. Bringing a piece of an `ImageBitmap` to
     * the graphics chip costs a fraction of bringing a piece of an image, which is turned into pixels whole each time.
     * @param {string} file @param {boolean} [fresh] @returns {Promise<ImageBitmap|HTMLImageElement>}
     */
    async image(file, fresh) {
      if (window.createImageBitmap) {
        const answer = await ask(file, fresh);
        if (!answer.ok) throw new Error(`no picture ${file}: ${answer.status}`);
        const bitmap = await createImageBitmap(await answer.blob(), EXACT).catch(() => null);
        if (bitmap) return bitmap;
      }
      return element(`${base}${file}${fresh ? '?fresh' : ''}`);
    },
    /** Any file beside the sheets, as bytes. @param {string} name @param {boolean} [fresh] @returns {Promise<ArrayBuffer|null>} */
    async file(name, fresh) {
      const answer = await ask(name, fresh);
      return answer.ok ? answer.arrayBuffer() : null;
    },
  };
}

/**
 * @param {WebGL2RenderingContext} gl
 * @param {{ add(run: () => unknown): Promise<unknown> }} jobs
 * @param {ReturnType<typeof webSource>} source
 */
export function createSheets(gl, jobs, source) {
  /** name → { floor: number, frames: Map<string, number>, first: string, cast: number, lamps: number[][], lantern: boolean, set: string } */
  const models = new Map();
  /** number → the model that it is a picture of; 0 is nothing. And number → the name of its frame. */
  const owners = [null];
  const named = [''];
  /** number → how far it reaches round its foot, in large pixels: left, right, up, down. */
  const reaches = [[0, 0, 0, 0]];
  let casting = 0;
  /** set → { promise, pages, shades, sheet, bytes, gone } */
  const sets = new Map();
  /** slot → the picture that is bound there, or null. */
  const colour = [];
  const shade = [];
  const rects = new Float32Array(1024 * RECT_ROWS * 4);
  const casts = new Float32Array(1024 * CAST_ROWS * 4);
  let tables = null;

  function makeTables() {
    tables = { rect: createTexture(gl, 1024, RECT_ROWS, gl.RGBA32F), cast: createTexture(gl, 1024, CAST_ROWS, gl.RGBA32F) };
    sendTables();
  }

  function sendTables() {
    for (const [texture, data, rows] of [[tables.rect, rects, RECT_ROWS], [tables.cast, casts, CAST_ROWS]]) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, /** @type {WebGLTexture} */ (texture));
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, Number(rows), gl.RGBA, gl.FLOAT, /** @type {Float32Array} */ (data));
    }
  }

  function register(set, name, model) {
    if (models.has(name)) return models.get(name);
    const names = Object.keys(model.frames);
    const info = {
      name, set, floor: 0, frames: new Map(), first: names.includes('e') ? 'e' : names[0],
      cast: model.casts ? casting++ : -1, lamps: model.lamps ?? [], lantern: Boolean(model.lantern),
      // The frames that have a shape of their name, for another side; and what was made for other sides.
      parts: new Set(model.turned ?? []), sides: new Map(),
    };
    for (const frame of names) {
      info.frames.set(frame, owners.length);
      named[owners.length] = frame;
      owners.push(info);
    }
    if (model.floor) {
      info.floor = owners.length;
      owners.push(info);
    }
    if (owners.length * 6 > 1024 * RECT_ROWS || casting * 26 > 1024 * CAST_ROWS) throw new Error('too many pictures');
    models.set(name, info);
    return info;
  }

  /** Six numbers of a cut into a table, at cut number `at` (two texels each). */
  function write(table, at, cut, slot) {
    table.set([cut.x, cut.y, cut.w, cut.h, cut.ax, cut.ay, slot, 0], at * 8);
  }

  /** The places of all pictures of a loaded set into the tables; without `entry.pages` they are emptied. */
  function place(entry) {
    for (const [name, model] of Object.entries(entry.sheet.models)) {
      const info = models.get(name);
      const all = [...Object.entries(model.frames).map(([frame, cuts]) => [info.frames.get(frame), cuts]),
        ...(model.floor ? [[info.floor, model.floor]] : [])];
      for (const [id, cuts] of all) {
        const [big] = cuts;
        reaches[id] = [big.ax, big.w - big.ax, big.ay, big.h - big.ay];
        cuts.forEach((cut, level) => {
          if (entry.gone) rects.fill(0, (id * 3 + level) * 8, (id * 3 + level + 1) * 8);
          else write(rects, id * 3 + level, cut, entry.pages[cut.page ?? 0].slot);
        });
      }
      // A baked shadow is half the large size, and belongs to every picture of its model.
      for (const cut of model.casts ?? []) {
        const shadow = [cut.ax * 2, (cut.w - cut.ax) * 2, cut.ay * 2, (cut.h - cut.ay) * 2];
        for (const id of info.frames.values()) reaches[id] = reaches[id].map((v, i) => Math.max(v, shadow[i]));
      }
      (model.casts ?? []).forEach((cut, step) => {
        const at = info.cast * 13 + step;
        if (entry.gone) casts.fill(0, at * 8, at * 8 + 8);
        else write(casts, at, cut, entry.shades[cut.page ?? 0].slot);
      });
    }
    sendTables();
  }

  /**
   * What a model looks like turned `face` quarters, made on the device (prints.js): a number for its picture, one for its
   * floor and one for its string of lamps, empty until they are stamped. `cast` -2: its shadow is laid from its shape
   * (turned-light.js). `all`: its lamps, where they are in the shape and where turned; `shines`: those that are seen from
   * this side, once the picture was made. `part`: which part of the shape the picture is of (shared/shape.js), 0 all.
   * `bare`: it stands for the picture without what moves, which from another side is the same.
   * @param {string} name @param {number} face 1 to 3
   * @param {string} [frame] `bare`, or another frame that has a shape of its name (`turned` of the baked model): a part
   * that is put over it, or what stands there in its place (`INSTEAD`)
   */
  function printed(name, face, frame) {
    const base = models.get(name);
    const bare = frame === 'bare';
    const named_ = bare ? undefined : frame;
    if (!base || (named_ && !base.parts.has(named_) && !INSTEAD[name]?.includes(named_))) return null;
    const key = frame ? `${face}/${frame}` : face;
    const made = base.sides.get(key);
    if (made) return made;
    // Who has no shape `e`, such as a giant asleep under her own name of frames, is printed from the shape of the first.
    const shaped = named_ ?? (base.frames.has('e') ? undefined : base.first);
    const id = owners.length;
    const all = base.lamps.map(([dx, dy, up, radius]) => ({ inShape: [dx, up, dy], turned: [...turnDir([dx, dy], face), up, radius] }));
    const over = named_ !== undefined && !INSTEAD[name]?.includes(named_);
    // A part throws no shadow of its own where the whole, `e`, throws one; a fence has no whole.
    const cast = base.cast >= 0 && !(over && base.frames.has('e')) ? -2 : -1;
    const floor = base.floor && !over ? id + 1 : 0;
    const info = { ...base, name, face, frame: shaped, over, bare, id, floor, cast, lamps: [], all, shines: null, part: 0, lit: null, around: null };
    owners.push(info);
    if (info.floor) owners.push(info);
    // Turned, it may be as wide on either side of its foot as the baked one is altogether.
    const [left, right, up, down] = reaches[base.frames.get(base.first)];
    const reach = [left + right, left + right, up + down, Math.max(down, (left + right) / 2)];
    reaches[id] = reach;
    if (info.floor) reaches[info.floor] = reach;
    if (!frame && base.frames.has('lit')) {
      info.lit = { ...info, id: owners.length, floor: 0, cast: -1, part: LIT, lit: null };
      owners.push(info.lit);
      reaches[info.lit.id] = reach;
    }
    if (owners.length * 6 > 1024 * RECT_ROWS) throw new Error('too many pictures');
    base.sides.set(key, info);
    return info;
  }

  /** The place of a picture made on the device, or nothing for it again; `sendRects` after the last. */
  function stamp(id, level, cut, slot) {
    if (cut) write(rects, id * 3 + level, cut, slot);
    else rects.fill(0, (id * 3 + level) * 8, (id * 3 + level + 1) * 8);
  }

  function sendRects() {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tables.rect);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, RECT_ROWS, gl.RGBA, gl.FLOAT, rects);
  }

  function takeSlot(slots, texture) {
    let slot = slots.indexOf(null);
    if (slot < 0) slot = slots.length;
    slots[slot] = texture;
    return slot;
  }

  /** Brings the pictures of one page over, a piece a step. */
  async function upload(entry, page, slots, format, layout) {
    const image = await source.image(page.file, entry.fresh);
    if (entry.gone) return null;
    const texture = createTexture(gl, page.w, page.h, format);
    const placed = { slot: takeSlot(slots, texture), texture, w: page.w, h: page.h };
    (slots === colour ? entry.pages : entry.shades).push(placed);
    const pieces = await cutUp(image, page.w, page.h, Math.max(16, Math.floor(PIECE / page.w)));
    const steps = pieces.map((piece) => jobs.add(() => {
      if (!entry.gone) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, piece.skip);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, piece.top, page.w, piece.height, layout, gl.UNSIGNED_BYTE, piece.from);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      }
      if ('close' in piece.from) piece.from.close();
    }));
    await Promise.all(steps);
    return placed;
  }

  async function bring(set, entry) {
    entry.sheet = await source.sheet(set, entry.fresh);
    const { sheet } = entry;
    // Pages are placed in the order of the sheet, whichever picture arrives first.
    const colours = [];
    for (const page of sheet.pages) colours.push(await upload(entry, page, colour, gl.RGB8, gl.RGB));
    const shades = [];
    // A page of shadows holds eight pixels in a byte (`SetSheet`).
    for (const page of sheet.shades) shades.push(await upload(entry, { ...page, w: page.w / 8 }, shade, gl.R8, gl.RED));
    await jobs.add(() => {
      if (entry.gone) return;
      entry.pages = colours;
      entry.shades = shades;
      for (const [name, model] of Object.entries(sheet.models)) register(set, name, model);
      place(entry);
      entry.ready = true;
    });
  }

  /** @param {string} set @param {boolean} [fresh] past what the browser kept */
  function load(set, fresh = false) {
    const known = sets.get(set);
    if (known) return known.promise;
    const entry = { pages: [], shades: [], sheet: null, ready: false, gone: false, promise: null, fresh };
    sets.set(set, entry);
    entry.promise = bring(set, entry).catch((error) => {
      // It may be tried again.
      drop(set);
      throw error;
    });
    return entry.promise;
  }

  function drop(set) {
    const entry = sets.get(set);
    if (!entry) return;
    entry.gone = true;
    sets.delete(set);
    if (entry.ready) place(entry);
    for (const [list, slots] of [[entry.pages, colour], [entry.shades, shade]]) {
      for (const placed of list) {
        gl.deleteTexture(placed.texture);
        slots[placed.slot] = null;
      }
    }
  }

  /** After the graphics context came back. Returns the sets that were there, to be brought again. Numbers stay. */
  function restore() {
    const names = [...sets.keys()];
    for (const entry of sets.values()) entry.gone = true;
    sets.clear();
    colour.length = 0;
    shade.length = 0;
    rects.fill(0);
    casts.fill(0);
    makeTables();
    return names;
  }

  makeTables();

  return {
    load,
    drop,
    restore,
    /** @param {string} set */
    has: (set) => Boolean(sets.get(set)?.ready),
    /**
     * The models of a loaded set that move live: they have shapes instead of pictures; and those that `also` names.
     * @param {string} set @param {(name: string) => boolean} also
     */
    moving: (set, also) => Object.entries(sets.get(set)?.sheet?.models ?? {}).filter(([name, model]) => model.live || also(name)).map(([name]) => name),
    /** Where the shapes of a loaded set lie, when it has them in one file. @param {string} set */
    shapes: (set) => sets.get(set)?.sheet?.shapes,
    /** The number of a picture, or 0 for one that no loaded set ever had. @param {string} model @param {string} [frame] */
    id(model, frame) {
      const info = models.get(model);
      return info?.frames.get(frame ?? info.first) ?? 0;
    },
    /** What the bake wrote of a model of a loaded set, or null. @param {string} name */
    facts(name) {
      const info = models.get(name);
      return (info && sets.get(info.set)?.sheet?.models[name]) ?? null;
    },
    /** What the picture with this number belongs to. */
    of: (id) => owners[id] ?? null,
    reach: (id) => reaches[id] ?? reaches[0],
    colour,
    shade,
    printed,
    /** The frame that the picture with this number is of, for a baked one. */
    frameOf: (id) => named[id],
    stamp,
    sendRects,
    /** A place among the pages for a picture that is made on the device, and that place given back. */
    takeSlot: (texture) => takeSlot(colour, texture),
    freeSlot(slot) {
      colour[slot] = null;
    },
    get tables() {
      return tables;
    },
    get names() {
      return [...sets.keys()];
    },
    get bytes() {
      let total = (RECT_ROWS + CAST_ROWS) * 1024 * 16;
      for (const entry of sets.values()) {
        for (const page of entry.pages) total += page.w * page.h * 4;
        for (const page of entry.shades) total += page.w * page.h;
      }
      return total;
    },
  };
}
