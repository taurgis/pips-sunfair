/**
 * @file One frame, in the order of docs/architecture.md section 5: shadows, the glow of lamps on the ground, the park itself,
 * the halo round the lamps, and the enlarging to the screen.
 */
import { HEIGHT_PX } from '../../shared/iso.js';
import { bindTo, createTarget } from './device.js';
import { PAGES } from './glsl.js';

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

/**
 * @param {Object} parts
 * @param {WebGL2RenderingContext} parts.gl
 * @param {Record<string, { program: WebGLProgram, u: Record<string, WebGLUniformLocation> }>} parts.programs
 * @param {any} parts.sheets @param {any} parts.layers @param {any} parts.rows @param {any} parts.lines @param {any} parts.sparks
 * @param {{ none: WebGLTexture, map: WebGLTexture, light: WebGLTexture }} parts.textures
 */
export function createPasses({ gl, programs, sheets, layers, rows, lines, sparks, textures }) {
  let targets = null;
  const empty = gl.createVertexArray();
  const stats = { calls: 0, sprites: 0 };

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
      shade: createTarget(gl, w, h, { format: gl.R8 }),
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

  function render(out, camera, size, light, seconds, extra) {
    const t = sized(out.width, out.height);
    const rain = extra?.rain ?? 0;
    const lamps = light.night > 0.02;
    const sx = -light.dir[0] / light.dir[1];
    const sz = -light.dir[2] / light.dir[1];
    stats.calls = 0;
    stats.sprites = 0;

    const use = (name) => {
      const { program, u } = programs[name];
      gl.useProgram(program);
      gl.uniform4f(u.uCam ?? null, out.left, out.top, t.world.width, t.world.height);
      gl.uniform1f(u.uScale ?? null, out.scale);
      gl.uniform1i(u.uLv ?? null, out.level);
      gl.uniform1f(u.uNight ?? null, light.night);
      gl.uniform1f(u.uTime ?? null, seconds);
      gl.uniform3fv(u.uSky ?? null, light.sky);
      gl.uniform3fv(u.uSun ?? null, light.sun);
      gl.uniform3fv(u.uDir ?? null, light.dir);
      return u;
    };

    /** Lists of pictures, once for each group of pages that fits on the units. */
    const pictures = (u, pages, lists) => {
      const groups = Math.ceil(pages.length / PAGES);
      for (let group = 0; group < groups; group++) {
        for (let i = 0; i < PAGES; i++) {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, pages[group * PAGES + i] ?? textures.none);
        }
        gl.uniform1iv(u.uPage, PAGE_UNITS);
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
      gl.uniform3f(u.uFlat, flat ? sx : 0, flat ? sz : 0, flat ? 1 : 0);
      for (const [name, entry] of lines.kept) {
        gl.uniform1f(u.uGhost, name.startsWith('ghost') ? 1 : 0);
        gl.uniform3fv(u.uAbout, entry.about);
        gl.uniformMatrix3fv(u.uTurn, false, entry.turn);
        gl.bindVertexArray(entry.array);
        gl.drawArrays(gl.TRIANGLES, 0, entry.corners);
        stats.calls++;
      }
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
      let u = use('lean');
      bindTo(gl, u.uRect, UNIT.rect, sheets.tables.rect);
      gl.uniform2f(u.uLean, ((sx - sz) * 32) / HEIGHT_PX, ((sx + sz) * 16) / HEIGHT_PX);
      pictures(u, sheets.colour, layers.of('main'));
      u = use('cast');
      bindTo(gl, u.uCast, UNIT.rect, sheets.tables.cast);
      gl.uniform1i(u.uStep, Math.round(light.along * (SUNS - 1)));
      pictures(u, sheets.shade, layers.of('cast'));
      if (lines.kept.size) tracks(use('lines'), THICK_SHADOW[out.level], true);
    }

    function glows() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.glow.frame);
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, t.glow.width, t.glow.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      use('glow');
      for (const list of [...layers.of('glow'), extra?.glowList]) if (list?.draw()) stats.calls++;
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
      let u = use('land');
      bindTo(gl, u.uMap, 0, textures.map);
      bindTo(gl, u.uShade, UNIT.shade, t.shade.texture);
      bindTo(gl, u.uLand, UNIT.palette, rows.land);
      bindTo(gl, u.uLight, UNIT.light, textures.light);
      gl.uniform1f(u.uWet, light.wet);
      gl.uniform1f(u.uRain, rain);
      const brush = extra?.brush;
      gl.uniform4f(u.uBrush, brush?.[0] ?? 0, brush?.[1] ?? 0, brush?.[2] ?? 0, brush?.[3] ?? 0);
      full();
      u = use('floor');
      bindTo(gl, u.uRect, UNIT.rect, sheets.tables.rect);
      bindTo(gl, u.uShade, UNIT.shade, t.shade.texture);
      bindTo(gl, u.uPalette, UNIT.palette, rows.palette);
      bindTo(gl, u.uLight, UNIT.light, textures.light);
      pictures(u, sheets.colour, layers.of('floor'));
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      if (lines.kept.size) tracks(use('lines'), THICK[out.level], false);
      u = use('sprite');
      bindTo(gl, u.uRect, UNIT.rect, sheets.tables.rect);
      bindTo(gl, u.uShade, UNIT.shade, t.shade.texture);
      bindTo(gl, u.uPalette, UNIT.palette, rows.palette);
      bindTo(gl, u.uLight, UNIT.light, textures.light);
      pictures(u, sheets.colour, layers.of('main'));
      if (extra?.sparks?.length) {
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
      bindTo(gl, u.uWorld, 0, t.world.texture);
      gl.uniform1f(u.uGain, HALO_GAIN[out.level]);
      full();
      u = use('soft');
      for (const [from, to, x, y] of [[first, second, 1 / first.width, 0], [second, first, 0, 1 / first.height]]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
        bindTo(gl, u.uPic, 0, from.texture);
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
      bindTo(gl, u.uWorld, 0, t.world.texture);
      bindTo(gl, u.uGlow, 1, t.glow.texture);
      bindTo(gl, u.uHalo, 2, t.halo[0].texture);
      gl.uniform4f(u.uWin, out.x, out.y, size.width / out.enlarge, size.height / out.enlarge);
      gl.uniform2f(u.uSize, t.world.width, t.world.height);
      gl.uniform1f(u.uSoft, Math.min(1, 1 / (out.enlarge * size.ratio)));
      gl.uniform1f(u.uRain, rain);
      full();
    }

    gl.disable(gl.BLEND);
    shadows();
    if (lamps) glows();
    park();
    if (lamps) halo();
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
