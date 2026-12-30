/**
 * @file The painter (`Painter` in contracts/picture.js): WebGL2 without a library. It knows pictures and places, nothing of
 * parks. The park is drawn at the size of its pixels with a depth for each pixel, so nothing is sorted, and enlarged.
 */
import { TILES, N } from '../../shared/iso.js';
import { createProgram, createTexture } from './device.js';
import { EFFECT_PROGRAMS } from './effect-shaders.js';
import { createHealth, isFlat } from './health.js';
import { createJobs } from './jobs.js';
import { LAND_PROGRAMS } from './land-shader.js';
import { createLayers } from './layers.js';
import { CODES, fillLight } from './light-table.js';
import { createLines, createSparks } from './lines.js';
import { createList } from './instances.js';
import { createLive } from './live.js';
import { LIVE_PROGRAMS } from './live-shaders.js';
import { createPasses } from './passes.js';
import { createColourRows } from './rows.js';
import { PRINT_PROGRAMS } from './print-shaders.js';
import { createPrints } from './prints.js';
import { createSheets, webSource } from './sheets.js';
import { createSides } from './sides.js';
import { SPRITE_PROGRAMS } from './sprite-shaders.js';
import { createTurnedLight } from './turned-light.js';
import { createTurned, isBuilt } from './turned.js';
import { createView, QUALITIES } from './view.js';

const SHADERS = { ...SPRITE_PROGRAMS, ...LAND_PROGRAMS, ...EFFECT_PROGRAMS, ...LIVE_PROGRAMS, ...PRINT_PROGRAMS };
const NONE = new Float32Array(0);
/** The sets without which there is nothing to see. */
const FIRST_SETS = ['common', 'land'];
/** The pictures of a park after which the screen is looked at, to see that there is something on it. */
const LOOKS = [3, 30];
/** Bits of a byte of `map` (contracts/picture.js, `GroundByte`). */
const KIND = 7;
const PATH = 8;
const PUDDLE = 16;
const YARD = 32;

/**
 * The map as the land reads it: kind (with yard and wear above it), path, puddle and row of colours for each tile.
 * True when some of it is water that was drawn.
 */
function mapPixels(into, ground, paint) {
  let water = false;
  for (let i = 0; i < TILES; i++) {
    // A yard is always a path too: the bit of a yard alone is water that a child drew.
    const wet = ground[i] & YARD && !(ground[i] & PATH);
    into[i * 4] = (ground[i] & KIND) | (wet ? 64 : ground[i] & YARD ? 8 : 0) | (wet ? 0 : (ground[i] >> 6) << 4);
    into[i * 4 + 1] = ground[i] & PATH ? 255 : 0;
    into[i * 4 + 2] = ground[i] & PUDDLE ? 255 : 0;
    into[i * 4 + 3] = paint?.[i] ?? 0;
    if (wet) water = true;
  }
  return water;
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
  const health = createHealth(gl, canvas);
  /** Pictures of a park that were drawn, up to the last look at the screen. */
  let shownFrames = 0;
  const jobs = createJobs();
  const source = options.source ?? webSource(new URL('sheets/', document.baseURI).href);
  const mapData = new Uint8Array(TILES * 4);
  const lightData = new Uint8Array(CODES * 2 * 4);
  /** The sky, sun and direction that the table of light was last made for. */
  const lit = new Float32Array(9).fill(-1);
  /** Towards the sun on the island as it is turned: the sun stays over the park, not over the screen. */
  const toSun = [0, 1, 0];
  const lamp = /** @type {any} */ ({ sky: null, sun: null, dir: toSun });
  let quality = /** @type {import('../../contracts/picture.js').Quality} */ ('high');
  let lost = false;
  let gone = false;
  let ratio = 1;
  /** @type {Record<string, ReturnType<typeof createProgram>>} */
  const programs = {};
  const textures = { none: null, map: null, light: null, water: false };

  function makeTextures() {
    textures.none = createTexture(gl, 1, 1, gl.RGBA8);
    textures.map = createTexture(gl, N, N, gl.RGBA8);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, mapData);
    textures.light = createTexture(gl, CODES, 2, gl.RGBA8);
  }

  const names = Object.keys(SHADERS);
  let built = 0;
  const build = (name) => {
    if (programs[name] || health.failed.has(name)) return;
    const made = health.build(name, () => createProgram(gl, name, SHADERS[name][0], SHADERS[name][1]));
    if (made) programs[name] = made;
    if (made || health.failed.has(name)) built++;
  };
  /** One program a frame, behind the start screen. */
  const compile = () => Promise.all(names.map((name) => jobs.add(() => {
    build(name);
    if (health.dead) throw new Error('webgl2: no park without its programs');
  })));
  let compiled = compile();
  compiled.catch(() => {}); // whoever loads or draws hears of it

  makeTextures();
  const sheets = createSheets(gl, jobs, source);
  const rows = createColourRows(gl);
  const lines = createLines(gl);
  const sparks = createSparks(gl);
  const live = createLive({ gl, programs, source, view });
  const prints = createPrints({ gl, programs, sheets, tools: live.tools });
  const turnedLight = createTurnedLight({ gl, tools: live.tools });
  const turned = createTurned({ sheets, live, prints, light: turnedLight });
  const sides = createSides(sheets, turned.id);
  const layers = createLayers({ gl, sheets, turned, light: turnedLight, sides, seen: view.seen });
  const lampsOf = (info) => sides.lamps(info, sides.state.quarter);
  let glowList = createList(gl);
  const makePasses = () => createPasses({ gl, programs, sheets, layers, rows, lines, sparks, live, turned: turnedLight, view, textures });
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
    if (health.lost()) lighter();
    for (const name of names) delete programs[name];
    built = 0;
    lit.fill(-1);
    compiled = compile();
    compiled.catch(() => {});
    makeTextures();
    rows.restore();
    lines.restore();
    sparks.restore();
    layers.restore();
    live.restore();
    prints.lost();
    turnedLight.lost();
    glowList = createList(gl);
    passes = makePasses();
    for (const set of sheets.restore()) bringBack(set);
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  /** Fewer pixels, for a chip that could not do the sharp ones. */
  function lighter() {
    quality = 'low';
    resize(view.size.width, view.size.height, ratio);
  }

  /** A chip that says something is wrong and shows one colour draws no park: try the lighter way, then tell. */
  function look() {
    if (lost || !sheets.has('land') || !LOOKS.includes(++shownFrames)) return;
    const error = gl.getError();
    if (error === gl.NO_ERROR || !isFlat(gl)) return;
    if (quality === 'low') health.tell(`empty picture, error 0x${error.toString(16)}`);
    else {
      lighter();
      shownFrames = 0;
    }
  }

  /** The pictures of a set, with a second try. @param {string} set */
  const twice = (set) => sheets.load(set)
    .catch(() => new Promise((done) => window.setTimeout(done, 1500)).then(() => sheets.load(set, true)));
  const bring = (set) => twice(set).catch((error) => {
    if (FIRST_SETS.includes(set) && !lost) health.tell(`pictures ${set}: ${error?.message ?? error}`);
    throw error;
  });

  /** Pictures that went with a lost context: nobody else asks for them again, so that goes on until they are there. */
  function bringBack(set, wait = 2000) {
    twice(set).catch((error) => {
      console.warn('The pictures did not come back', error);
      window.setTimeout(() => {
        if (!lost && !gone && !sheets.has(set)) bringBack(set, Math.min(wait * 2, 60_000));
      }, wait);
    });
  }

  /**
   * The shapes of a loaded set, with a second try where its sheet is asked for anew as well: one that the browser kept
   * may name a file that is gone. Without its shapes a set does not count as loaded: of a ride only the frame would
   * stand there, and nothing at all of one that is turned.
   */
  async function bringShapes(set) {
    const models = sheets.moving(set, isBuilt);
    if (await live.load(models, sheets.shapes(set))) return;
    const { shapes } = await source.sheet(set, true);
    if (!await live.load(models, shapes, true)) throw new Error(`no shapes of ${set}`);
  }

  /** The table that a pixel looks its light up in, made and sent only when the light changed. */
  function relight(light) {
    const { sky, sun, dir } = light;
    const { cos, sin } = view.turned;
    toSun[0] = cos * dir[0] + sin * dir[2];
    toSun[1] = dir[1];
    toSun[2] = cos * dir[2] - sin * dir[0];
    let same = true;
    for (let k = 0; k < 9; k++) {
      const value = Math.fround((k < 3 ? sky : k < 6 ? sun : toSun)[k % 3]);
      same &&= lit[k] === value;
      lit[k] = value;
    }
    if (same) return;
    lamp.sky = sky;
    lamp.sun = sun;
    fillLight(lightData, lamp);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures.light);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CODES, 2, gl.RGBA, gl.UNSIGNED_BYTE, lightData);
  }

  /** @param {import('../../contracts.js').Light} light @param {number} seconds @param {any} extra */
  function draw(light, seconds, extra) {
    if (built < names.length) names.forEach(build);
    const out = view.aim(quality);
    layers.prepare(out.left / out.scale, out.top / out.scale, (out.left + out.width) / out.scale, (out.top + out.height) / out.scale);
    turned.frame(out.level, lampsOf);
    relight(light);
    fillGlows(extra?.glows ?? NONE);
    passes.render(out, view.camera, view.size, light, toSun, seconds, extra && { ...extra, glowList });
  }

  return {
    gl,
    load: (set) => compiled.then(() => bring(set)).then(() => bringShapes(set)),
    drop(set) {
      // The pictures made from its shapes go as well: what is still seen is made again.
      prints.clear();
      sheets.drop(set);
    },
    has: (set) => sheets.has(set),
    id: turned.id,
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
    veil: (name, much) => lines.veil(name, much),
    turn: (name, middle, axis, angle) => lines.turn(name, middle, axis, angle),
    colours: (row, colours) => rows.set(row, colours),
    map(ground, paint) {
      textures.water = mapPixels(mapData, ground, paint);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.map);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, mapData);
    },
    frame(camera, light, seconds, extra) {
      Object.assign(view.camera, camera);
      // Without a light there is nothing to see by: only the camera is taken over.
      try {
        if (light && !lost && !health.dead) {
          health.watch(() => draw(light, seconds, extra));
          look();
        }
      } finally {
        layers.done();
        turned.done();
        live.clear();
      }
    },
    toScreen: view.toScreen,
    toTile: view.toTile,
    look(quarters) {
      view.turn(quarters);
      if (sides.turn(view.turned.quarters)) layers.again();
    },
    get side() {
      return sides.state.quarter;
    },
    seen: view.seen,
    back: view.back,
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
        return sheets.bytes + rows.bytes + passes.bytes + layers.bytes + lines.bytes + live.bytes + prints.bytes + turnedLight.bytes
          + mapData.length + lightData.length;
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
      gone = true;
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      prints.clear();
      for (const set of sheets.names) sheets.drop(set);
      turnedLight.free();
      passes.free();
      layers.free();
      lines.free();
      sparks.free();
      glowList.free();
      live.free();
    },
  };
}
