/**
 * @file One frame, in the order of docs/architecture.md section 5: what moves on rides into its small picture, shadows, the
 * glow of lamps on the ground, the park itself, the halo round the lamps, and the enlarging to the screen.
 */
import { HEIGHT_PX } from '../../shared/iso.js';
import { createBinder, createTarget } from './device.js';
import { TAPS } from '../../shared/ripples.js';
import { PAGES } from './glsl.js';
import { MIRRORS } from './water.js';

const PAGE_UNITS = Array.from({ length: PAGES }, (_, i) => i);
/** Units after those of the pages. */
const UNIT = { rect: PAGES, shade: PAGES + 1, palette: PAGES + 2, light: PAGES + 3 };
/** How thick a track is drawn at each size, itself and its shadow. */
const THICK = [1, 1.15, 1.8];
const THICK_SHADOW = [1, 1.3, 2.2];
/** How strong and how wide the halo is at each size. */
const HALO_GAIN = [0.34, 0.24, 0.16];
const HALO_WIDE = [1, 0.7, 0.45];
const SUNS = 13;
const NO_TAPS = new Float32Array(TAPS * 4);

/**
 * @param {Object} parts
 * @param {WebGL2RenderingContext} parts.gl
 * @param {Record<string, { program: WebGLProgram, u: Record<string, WebGLUniformLocation> }>} parts.programs
 * @param {any} parts.sheets @param {any} parts.layers @param {any} parts.rows @param {any} parts.lines @param {any} parts.sparks
 * @param {any} parts.live @param {any} parts.turned the shadows and lamps of what is turned (turned-light.js)
 * @param {ReturnType<typeof import('./view.js').createView>} parts.view
 * @param {{ none: WebGLTexture, map: WebGLTexture, light: WebGLTexture, water: boolean }} parts.textures `water`: the map has some
 */
export function createPasses({ gl, programs, sheets, layers, rows, lines, sparks, live, turned, view, textures }) {
  const mirrorData = new Float32Array(MIRRORS * 4);
  let targets = null;
  const empty = gl.createVertexArray();
  const stats = { calls: 0, sprites: 0 };
  const binder = createBinder(gl);
  const { bind, bindTo } = binder;
  /** What all programs are told alike, and a number that rises when it changes: a program keeps what it was told. */
  const shared = new Float32Array(17);
  const told = new WeakMap();
  /** Programs that already know the units of the pages. */
  const paged = new WeakSet();
  let version = 0;

  /** `dir`: towards the sun on the island as it is turned. */
  function share(out, light, dir, t) {
    const { sky, sun } = light;
    let same = true;
    const keep = (i, value) => {
      const rounded = Math.fround(value);
      same &&= shared[i] === rounded;
      shared[i] = rounded;
    };
    keep(0, out.left);
    keep(1, out.top);
    keep(2, t.world.width);
    keep(3, t.world.height);
    keep(4, out.scale);
    keep(5, light.night);
    for (let k = 0; k < 3; k++) {
      keep(6 + k, sky[k]);
      keep(9 + k, sun[k]);
      keep(12 + k, dir[k]);
    }
    keep(15, view.turned.cos);
    keep(16, view.turned.sin);
    if (!same) version++;
  }

  /** The pictures that are drawn into, made anew when the screen grew or shrank a lot. */
  function sized(width, height) {
    const w = Math.ceil(width / 64) * 64;
    const h = Math.ceil(height / 64) * 64;
    const now = targets?.world;
    if (now && now.width >= w && now.height >= h && now.width <= w * 2.2 && now.height <= h * 2.2) return targets;
    free();
    const quarter = () => createTarget(gl, w >> 2, h >> 2, { smooth: true });
    targets = {
      world: createTarget(gl, w, h, { depth: true, smooth: true }),
      shade: createTarget(gl, w, h, { format: gl.RG8 }),
      glow: quarter(),
      halo: [quarter(), quarter()],
    };
    return targets;
  }

  function free() {
    if (!targets) return;
    for (const target of [targets.world, targets.shade, targets.glow, ...targets.halo]) target.free();
    targets = null;
  }

  function full() {
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    stats.calls++;
  }

  /** @param {number[]} dir towards the sun on the turned island; `light.dir` is that in the park */
  function render(out, camera, size, light, dir, seconds, extra) {
    const t = sized(out.width, out.height);
    const rain = extra?.rain ?? 0;
    const lamps = light.night > 0.02;
    /* Where shadows fall, on the turned island and in the park: what is put there by a shader is turned there. */
    const sx = -dir[0] / dir[1];
    const sz = -dir[2] / dir[1];
    const px = -light.dir[0] / light.dir[1];
    const pz = -light.dir[2] / light.dir[1];
    stats.calls = 0;
    stats.sprites = 0;

    share(out, light, dir, t);
    binder.forget();

    /** Whether the chip made all of these (health.js): a part of the picture without its programs is left out. */
    const has = (...names) => names.every((name) => programs[name]);

    const use = (name) => {
      const entry = programs[name];
      const { program, u } = entry;
      gl.useProgram(program);
      if (u.uTime) gl.uniform1f(u.uTime, seconds);
      if (told.get(entry) === version) return u;
      told.set(entry, version);
      if (u.uCam) gl.uniform4f(u.uCam, out.left, out.top, t.world.width, t.world.height);
      if (u.uScale) gl.uniform1f(u.uScale, out.scale);
      if (u.uLv) gl.uniform1i(u.uLv, out.level);
      if (u.uNight) gl.uniform1f(u.uNight, light.night);
      if (u.uSky) gl.uniform3fv(u.uSky, light.sky);
      if (u.uSun) gl.uniform3fv(u.uSun, light.sun);
      if (u.uDir) gl.uniform3fv(u.uDir, dir);
      if (u.uView) gl.uniform2f(u.uView, view.turned.cos, view.turned.sin);
      return u;
    };

    /** Lists of pictures, once for each group of pages that fits on the units. */
    const pictures = (u, pages, lists) => {
      const groups = Math.ceil(pages.length / PAGES);
      for (let group = 0; group < groups; group++) {
        for (let i = 0; i < PAGES; i++) bind(i, pages[group * PAGES + i] ?? textures.none);
        if (!paged.has(u)) {
          paged.add(u);
          gl.uniform1iv(u.uPage, PAGE_UNITS);
        }
        gl.uniform1i(u.uGroup, group);
        for (const list of lists) {
          const drawn = list.draw();
          if (drawn) {
            stats.calls++;
            stats.sprites += drawn;
          }
        }
      }
    };

    const tracks = (u, thick, flat) => {
      gl.uniform1f(u.uThick, thick);
      gl.uniform3f(u.uFlat, flat ? px : 0, flat ? pz : 0, flat ? 1 : 0);
      const one = (entry) => {
        gl.uniform3fv(u.uAbout, entry.about);
        gl.uniformMatrix3fv(u.uTurn, false, entry.turn);
        gl.bindVertexArray(entry.array);
        gl.drawArrays(gl.TRIANGLES, 0, entry.corners);
        stats.calls++;
      };
      let veiled = false;
      for (const [name, entry] of lines.kept) {
        if (name.startsWith('veil')) {
          veiled = !flat;
          continue;
        }
        // A bridge shades the water, not who walks on it: its shadow stays out of the second layer (see `shadows`).
        if (flat) gl.colorMask(true, name !== 'bridges', true, true);
        gl.uniform1f(u.uGhost, name.startsWith('ghost') ? 1 : 0);
        one(entry);
      }
      if (flat) gl.colorMask(true, true, true, true);
      if (!veiled) return;
      // Colour on the ground: over what lies there, under whoever comes after, and no shadow of its own.
      gl.uniform1f(u.uGhost, 0);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA, gl.ZERO, gl.ONE);
      for (const [name, entry] of lines.kept) {
        if (!name.startsWith('veil') || !entry.much) continue;
        gl.blendColor(0, 0, 0, entry.much);
        one(entry);
      }
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    };

    const area = () => {
      gl.viewport(0, 0, t.world.width, t.world.height);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, t.world.height - out.height, out.width, out.height);
    };

    function shadows() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.shade.frame);
      area();
      gl.disable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (Math.max(0, 1 - light.night * 1.1) * (1 - 0.8 * rain) <= 0.08) return;
      // Two layers: all shade for the ground, and in the second only what stands still and is large, for who walks
      // about (sprite-shaders.js). What is small or moves writes the first only.
      const stillToo = (on) => gl.colorMask(true, on, true, true);
      stillToo(false);
      if (has('lean')) {
        const u = use('lean');
        bindTo(u.uRect, UNIT.rect, sheets.tables.rect);
        gl.uniform2f(u.uLean, ((sx - sz) * 32) / HEIGHT_PX, ((sx + sz) * 16) / HEIGHT_PX);
        pictures(u, sheets.colour, layers.of('main'));
      }
      stillToo(true);
      if (has('cast')) {
        const u = use('cast');
        bindTo(u.uCast, UNIT.rect, sheets.tables.cast);
        gl.uniform1i(u.uStep, Math.round(light.along * (SUNS - 1)));
        pictures(u, sheets.shade, layers.of('cast'));
      }
      if (turned.any && has('turnedShadow')) {
        stats.calls += turned.draw(use('turnedShadow'), px, pz);
        binder.forget();
      }
      if (lines.kept.size && has('lines')) tracks(use('lines'), THICK_SHADOW[out.level], true);
      if (live.pictured && has('liveShadow')) {
        stillToo(false);
        stats.calls += live.shadows(use('liveShadow'), sx, sz);
        binder.forget();
        stillToo(true);
      }
    }

    function glows() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.glow.frame);
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, t.glow.width, t.glow.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      use('glow');
      for (const list of layers.of('glow')) if (list.draw()) stats.calls++;
      if (extra?.glowList.draw()) stats.calls++;
      stats.calls += turned.lights() + live.lights();
      gl.disable(gl.BLEND);
    }

    function park() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.world.frame);
      area();
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.ALWAYS);
      gl.clearDepth(1);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.depthMask(false);
      let u = use(textures.water && has('landWet') ? 'landWet' : 'land');
      bindTo(u.uMap, 0, textures.map);
      bindTo(u.uShade, UNIT.shade, t.shade.texture);
      bindTo(u.uLand, UNIT.palette, rows.land);
      bindTo(u.uLight, UNIT.light, textures.light);
      gl.uniform1f(u.uWet, light.wet);
      gl.uniform1f(u.uRain, rain);
      const brush = extra?.brush;
      gl.uniform4f(u.uBrush, brush?.[0] ?? 0, brush?.[1] ?? 0, brush?.[2] ?? 0, brush?.[3] ?? 0);
      mirrorData.fill(0);
      const mirrors = extra?.mirrors;
      for (let i = 0; i < (mirrors?.length ?? 0) / 3 && i < MIRRORS; i++) mirrorData.set(mirrors.subarray(i * 3, i * 3 + 3), i * 4);
      gl.uniform4fv(u.uMirrors, mirrorData);
      gl.uniform4fv(u.uTaps, extra?.taps ?? NO_TAPS);
      gl.uniform1f(u.uCalm, extra?.calm ? 1 : 0);
      gl.uniform1f(u.uUnlit, 1); // on water no round glow: a lamp shows in it as a streak
      full();
      u = use('floor');
      bindTo(u.uRect, UNIT.rect, sheets.tables.rect);
      bindTo(u.uShade, UNIT.shade, t.shade.texture);
      bindTo(u.uPalette, UNIT.palette, rows.palette);
      bindTo(u.uLight, UNIT.light, textures.light);
      gl.uniform2f(u.uRest, layers.rest[0], layers.rest[1]);
      pictures(u, sheets.colour, layers.of('floor'));
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      if (live.pictured && has('livePicture')) {
        live.draw(use('livePicture'), { shade: t.shade.texture, palette: rows.palette, light: textures.light });
        stats.calls++;
        binder.forget();
      }
      if (lines.kept.size && has('lines')) tracks(use('lines'), THICK[out.level], false);
      u = use('sprite');
      bindTo(u.uRect, UNIT.rect, sheets.tables.rect);
      bindTo(u.uShade, UNIT.shade, t.shade.texture);
      bindTo(u.uPalette, UNIT.palette, rows.palette);
      bindTo(u.uLight, UNIT.light, textures.light);
      pictures(u, sheets.colour, layers.of('main'));
      if (extra?.sparks?.length && has('sparks')) {
        use('sparks');
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
        stats.calls += sparks.draw(extra.sparks);
        gl.disable(gl.BLEND);
      }
    }

    function halo() {
      const [first, second] = t.halo;
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, first.width, first.height);
      let u = use('keep');
      gl.bindFramebuffer(gl.FRAMEBUFFER, first.frame);
      bindTo(u.uWorld, 0, t.world.texture);
      gl.uniform1f(u.uGain, HALO_GAIN[out.level]);
      full();
      u = use('soft');
      for (const [from, to, x, y] of [[first, second, 1 / first.width, 0], [second, first, 0, 1 / first.height]]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
        bindTo(u.uPic, 0, from.texture);
        gl.uniform2f(u.uStep, x, y);
        gl.uniform1f(u.uWide, HALO_WIDE[out.level]);
        full();
      }
    }

    function show() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      const u = use('show');
      bindTo(u.uWorld, 0, t.world.texture);
      bindTo(u.uGlow, 1, t.glow.texture);
      bindTo(u.uHalo, 2, t.halo[0].texture);
      gl.uniform4f(u.uWin, out.x, out.y, size.width / out.enlarge, size.height / out.enlarge);
      gl.uniform2f(u.uSize, t.world.width, t.world.height);
      gl.uniform1f(u.uSoft, Math.min(1, 1 / (out.enlarge * size.ratio)));
      gl.uniform1f(u.uRain, rain);
      const fall = extra?.fall;
      gl.uniform4f(u.uFall, fall?.[0] ?? 0, fall?.[1] ?? 0, fall?.[2] ?? 0, fall?.[3] ?? 0);
      gl.uniform4f(u.uMore, fall?.[5] ?? 0, fall?.[6] ?? 0, fall?.[7] ?? 0, fall?.[4] ?? 0);
      gl.uniform1f(u.uRise, fall?.[8] ?? 0);
      const pool = extra?.pool;
      gl.uniform3f(u.uPool, pool?.[0] ?? 1.02, pool?.[1] ?? 0.83, pool?.[2] ?? 0.56);
      gl.uniform2f(u.uOrg, out.left, out.top);
      full();
    }

    if (has('liveTriangles', 'liveResolve', 'livePicture')) stats.calls += live.prepare(out, sx, sz);
    binder.forget();
    gl.disable(gl.BLEND);
    shadows();
    if (lamps && has('glow')) glows();
    park();
    if (lamps && has('glow', 'keep', 'soft')) halo();
    show();
  }

  return {
    stats,
    render,
    /** Bytes of the pictures that are drawn into. */
    get bytes() {
      return targets ? [targets.world, targets.shade, targets.glow, ...targets.halo].reduce((sum, t) => sum + t.bytes, 0) : 0;
    },
    /** After the graphics context came back. */
    lost() {
      targets = null;
    },
    free() {
      free();
      gl.deleteVertexArray(empty);
    },
  };
}
