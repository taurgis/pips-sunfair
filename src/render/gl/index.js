/**
 * @file The painter (`Painter` in contracts/picture.js): WebGL2 without a library. It knows pictures and places, nothing of
 * parks. The park is drawn at the size of its pixels with a depth for each pixel, so nothing is sorted, and enlarged.
 */
import { TILES, N } from '../../shared/iso.js';
import { createProgram, createTexture } from './device.js';
import { EFFECT_PROGRAMS } from './effect-shaders.js';
import { createJobs } from './jobs.js';
import { LAND_PROGRAMS } from './land-shader.js';
import { createLayers } from './layers.js';
import { CODES, ROWS, fillLight } from './light-table.js';
import { createLines, createSparks } from './lines.js';
import { createList } from './instances.js';
import { createLive } from './live.js';
import { createPrints } from './prints.js';
import { LIVE_PROGRAMS } from './live-shaders.js';
import { createPasses } from './passes.js';
import { createColourRows } from './rows.js';
import { createSheets, webSource } from './sheets.js';
import { SPRITE_PROGRAMS } from './sprite-shaders.js';
import { createView, QUALITIES } from './view.js';

const SHADERS = { ...SPRITE_PROGRAMS, ...LAND_PROGRAMS, ...EFFECT_PROGRAMS, ...LIVE_PROGRAMS };
const NONE = new Float32Array(0);
/** Bits of a byte of `map` (contracts/picture.js, `GroundByte`). */
const KIND = 7;
const PATH = 8;
const PUDDLE = 16;
const YARD = 32;

/** The map as the land reads it: kind (with yard and wear above it), path, puddle and row of colours for each tile. */
function mapPixels(into, ground, paint) {
  for (let i = 0; i < TILES; i++) {
    into[i * 4] = (ground[i] & KIND) | (ground[i] & YARD ? 8 : 0) | ((ground[i] >> 6) << 4);
    into[i * 4 + 1] = ground[i] & PATH ? 255 : 0;
    into[i * 4 + 2] = ground[i] & PUDDLE ? 255 : 0;
    into[i * 4 + 3] = paint?.[i] ?? 0;
  }
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ source?: ReturnType<typeof webSource> }} [options] where the sheets come from
 * @returns {import('../../contracts.js').Painter}
 */
export function createPainter(canvas, options = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'default' });
  if (!gl) throw new Error('webgl2');
  const view = createView();
  const jobs = createJobs();
  const source = options.source ?? webSource(new URL('sheets/', document.baseURI).href);
  const mapData = new Uint8Array(TILES * 4);
  const lightData = new Uint8Array(CODES * ROWS * 4);
  /** The sky, sun and direction that the table of light was last made for. */
  const lit = new Float32Array(9).fill(-1);
  let quality = /** @type {import('../../contracts/picture.js').Quality} */ ('high');
  let lost = false;
  let ratio = 1;
  /** @type {Record<string, ReturnType<typeof createProgram>>} */
  const programs = {};
  const textures = { none: null, map: null, light: null };

  function makeTextures() {
    textures.none = createTexture(gl, 1, 1, gl.RGBA8);
    textures.map = createTexture(gl, N, N, gl.RGBA8);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, mapData);
    textures.light = createTexture(gl, CODES, ROWS, gl.RGBA8);
  }

  const names = Object.keys(SHADERS);
  let built = 0;
  const build = (name) => {
    if (programs[name]) return;
    programs[name] = createProgram(gl, name, SHADERS[name][0], SHADERS[name][1]);
    built++;
  };
  /** One program a frame, behind the start screen. */
  const compile = () => Promise.all(names.map((name) => jobs.add(() => build(name))));
  let compiled = compile();
  compiled.catch(() => {}); // whoever loads or draws hears of it

  makeTextures();
  const sheets = createSheets(gl, jobs, source);
  const rows = createColourRows(gl);
  const lines = createLines(gl);
  const sparks = createSparks(gl);
  const live = createLive({ gl, programs, source, view });
  const prints = createPrints({ gl, sheets, live });
  const layers = createLayers(gl, sheets, live, prints, view);
  let glowList = createList(gl);
  const makePasses = () => createPasses({ gl, programs, sheets, layers, rows, lines, sparks, live, textures, view });
  let passes = makePasses();

  /** The soft lights that are given for this frame only. @param {Float32Array} glows */
  function fillGlows(glows) {
    glowList.rows.clear();
    for (let i = 0; i + 4 < glows.length; i += 5) {
      glowList.rows.add(glows[i], glows[i + 1], glows[i + 2], glows[i + 3], glows[i + 4], 0, 0);
    }
    glowList.send();
  }

  function resize(width, height, deviceRatio) {
    ratio = deviceRatio;
    const used = Math.min(deviceRatio, QUALITIES[quality].ratio);
    Object.assign(view.size, { width: width || 1, height: height || 1, ratio: used });
    canvas.width = Math.round(view.size.width * used);
    canvas.height = Math.round(view.size.height * used);
  }
  resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1);

  const onLost = (event) => {
    event.preventDefault();
    lost = true;
  };
  const onRestored = () => {
    lost = false;
    for (const name of names) delete programs[name];
    built = 0;
    lit.fill(-1);
    compiled = compile();
    compiled.catch(() => {});
    makeTextures();
    rows.restore();
    lines.restore();
    sparks.restore();
    prints.lost();
    layers.restore();
    live.restore();
    glowList = createList(gl);
    passes = makePasses();
    sheets.restore().catch((error) => console.warn('The pictures did not come back', error));
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  /** The table that a pixel looks its light up in, made and sent only when the light changed. */
  function relight(light) {
    const { sky, sun } = light;
    const { cos, sin } = view.turned;
    const [a, b, c] = light.dir;
    const dir = [cos * a - sin * c, b, sin * a + cos * c];
    let same = true;
    for (let k = 0; k < 9; k++) {
      const value = Math.fround((k < 3 ? sky : k < 6 ? sun : dir)[k % 3]);
      same &&= lit[k] === value;
      lit[k] = value;
    }
    if (same) return;
    fillLight(lightData, { ...light, dir }, view.turned.quarters ? light.dir : null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures.light);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CODES, ROWS, gl.RGBA, gl.UNSIGNED_BYTE, lightData);
  }

  /** @param {import('../../contracts.js').Light} light @param {number} seconds @param {any} extra */
  function draw(light, seconds, extra) {
    if (built < names.length) names.forEach(build);
    const out = view.aim(quality);
    layers.prepare(out.left / out.scale, out.top / out.scale, (out.left + out.width) / out.scale, (out.top + out.height) / out.scale);
    relight(light);
    fillGlows(extra?.glows ?? NONE);
    passes.render(out, view.camera, view.size, light, seconds, extra && { ...extra, glowList });
  }

  return {
    gl,
    load: (set) => compiled.then(() => sheets.load(set)).then(() => live.load(sheets.moving(set), sheets.shapes(set))).then(() => {}),
    drop: (set) => sheets.drop(set),
    has: (set) => sheets.has(set),
    id: (model, frame) => sheets.id(model, frame),
    still(block, items, count) {
      layers.still(block, items, count);
    },
    put(id, x, height, y, front, how, paint) {
      layers.put(id, x, height, y, front, how, paint);
    },
    live: (x, y, how, paint, parts, count) => live.add(x, y, how, paint, parts, count),
    facts: (model) => sheets.facts(model),
    headOf: (model, shape) => live.headOf(model, shape),
    lines: (name, triangles) => lines.set(name, triangles),
    turn: (name, middle, axis, angle) => lines.turn(name, middle, axis, angle),
    colours: (row, colours) => rows.set(row, colours),
    map(ground, paint) {
      mapPixels(mapData, ground, paint);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.map);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, mapData);
    },
    frame(camera, light, seconds, extra) {
      Object.assign(view.camera, camera);
      // Without a light there is nothing to see by: only the camera is taken over.
      if (light && !lost) draw(light, seconds, extra);
      layers.done();
      live.clear();
    },
    /** Turns the view: whole quarters, and parts of one on the way. @param {number} quarters */
    look(quarters) {
      view.turn(quarters);
      layers.look(quarters);
    },
    seen: view.seen,
    back: view.back,
    /** The side that the view is nearest to, 0 to 3. */
    get side() {
      return Math.round(view.turned.quarters) % 4;
    },
    toScreen: view.toScreen,
    toTile: view.toTile,
    resize,
    setQuality(next) {
      quality = next;
      resize(view.size.width, view.size.height, ratio);
    },
    stats: {
      get calls() {
        return passes.stats.calls;
      },
      get sprites() {
        return passes.stats.sprites;
      },
      get blocks() {
        return layers.stats.blocks;
      },
      get bytes() {
        return prints.bytes + sheets.bytes + rows.bytes + passes.bytes + layers.bytes + lines.bytes + live.bytes + mapData.length + lightData.length;
      },
      /** What turning the view takes: pictures made here, shapes drawn in this frame, and rides that did not fit. */
      get turning() {
        return { ...prints.stats, bytes: prints.bytes, shapes: layers.stats.shapes, missed: live.missed, live: live.bytes, sheets: sheets.bytes };
      },
      get pixels() {
        return view.out.width * view.out.height;
      },
    },
    lose() {
      const extension = gl.getExtension('WEBGL_lose_context');
      extension?.loseContext();
      window.setTimeout(() => extension?.restoreContext(), 200);
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      for (const set of sheets.names) sheets.drop(set);
      passes.free();
      layers.free();
      lines.free();
      sparks.free();
      glowList.free();
      live.free();
    },
  };
}
