/**
 * @file One frame of the ride, in the park's order: shadows, the light of lamps on the ground, the park (land, shapes,
 * track, specks), ink and sky, the halo round the lamps, and the park's own enlarging to the screen with its rain.
 */
import { codePixels } from '../gl/live-poses.js';
import { createBinder, createTexture } from '../gl/device.js';
import { CODES, fillLight } from '../gl/light-table.js';
import { createColourRows } from '../gl/rows.js';
import { BLOCK } from '../gl/shapes.js';
import { N, TILES } from '../../shared/iso.js';
import { createBatch, rowsOf } from './batch.js';
import { createBuffers } from './buffers.js';
import { AHEAD, K, matrixOf } from './camera.js';
import { CORNERS, createLines, LINE } from './lines.js';
import { createOwn, dimmed } from './own.js';
import { createPrograms } from './programs.js';
import { MIRRORS } from '../gl/water.js';
import { POSE_WIDTH } from './shaders.js';
import { mapPixels, skyOf } from './sky.js';
import { createTargets, showing } from './targets.js';
import { TOO_NEAR } from './who.js';

const GLOW = 5;
const SPARK = 8;
const NONE = new Float32Array(0);
const NO_MIRRORS = new Float32Array(MIRRORS * 4);
const HALO = [0.34, 0.24];

/**
 * @param {WebGL2RenderingContext} gl
 * @param {ReturnType<typeof import('../gl/shapes.js').createShapes>} shapes
 */
export function createScene(gl, shapes) {
  const programs = createPrograms(gl);
  const binder = createBinder(gl);
  const targets = createTargets(gl);
  const batch = createBatch(shapes);
  const rows = createColourRows(gl);
  const code = createTexture(gl, 64, 64, gl.R8);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RED, gl.UNSIGNED_BYTE, codePixels());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  const map = createTexture(gl, N, N, gl.RGBA8);
  const mapData = new Uint8Array(TILES * 4);
  const light = createTexture(gl, CODES, 2, gl.RGBA8);
  const lightData = new Uint8Array(CODES * 2 * 4);
  let mapVersion = -1;
  let water = false;
  let pose = null;
  let poseRows = 0;
  const matrix = new Float32Array(16);
  const empty = gl.createVertexArray();
  const stats = { calls: 0, triangles: 0, bytes: 0 };

  const buffers = createBuffers(gl), { buffer, fill, free } = buffers;

  const block = [[0, 4, 0]];
  const instances = buffer(4, block, 1);
  const casts = buffer(4, block, 1);
  const puffs = buffer(8, [[0, 4, 0], [1, 4, 4]], 1);
  const glows = buffer(GLOW, [[0, 4, 0], [1, 1, 4]], 1);
  const sparks = buffer(SPARK, [[0, 4, 0], [1, 4, 4]], 1);
  const lines = createLines(gl, buffers);
  const extras = createOwn(gl, buffers, LINE, CORNERS);

  /** @param {string} [only] a program that draws by itself, to ready it: the rails wait for their own */
  function takeRecords(recorder, only) {
    // Rails that are not yet made round would be made so here, all at once.
    if (!only || only === 'lines') lines.take(recorder);
    for (const row of recorder.newColours) rows.set(row, recorder.colours.get(row));
    recorder.newColours.clear();
    if (recorder.map.version !== mapVersion && recorder.map.ground) {
      mapVersion = recorder.map.version;
      water = mapPixels(mapData, recorder.map.ground, recorder.map.paint);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, mapData);
    }
  }

  function sendPoses(count, from) {
    const need = rowsOf(count);
    gl.activeTexture(gl.TEXTURE0);
    if (need > poseRows) {
      if (pose) gl.deleteTexture(pose);
      poseRows = need + 16;
      pose = createTexture(gl, POSE_WIDTH, poseRows, gl.RGBA32F);
      from = 0;
    } else gl.bindTexture(gl.TEXTURE_2D, pose);
    const first = Math.floor((from * 4) / POSE_WIDTH);
    batch.poses.take(Math.max(0, need * POSE_WIDTH * 4 - batch.poses.length));
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first, POSE_WIDTH, need - first, gl.RGBA, gl.FLOAT,
      batch.poses.data, first * POSE_WIDTH * 4);
  }

  /** The soft lights of this frame, five numbers each, spread out for the buffer. */
  function sendGlows(list) {
    fill(glows, list, list.length);
    return list.length / GLOW;
  }

  return {
    stats,
    batch,
    programs: programs.names,
    /** The rods of the tracks, made round in slices. */
    rods: lines.ready,
    build: programs.build,
    /**
     * @param {Object} now
     * @param {import('./record.js').Recorder} now.recorder
     * @param {any} now.gather @param {boolean} now.changed what stands still is another list
     * @param {import('./camera.js').View} now.view
     * @param {import('../../contracts.js').Light} now.light
     * @param {number} now.seconds
     * @param {{ width: number, height: number }} now.size of the picture that is drawn
     * @param {number} now.soft how sharp it is enlarged @param {number} now.haze 0 to 1
     * @param {boolean} now.strict whether it keeps to its triangles
     * @param {Float32Array} now.fire the fireworks of this frame (fireworks.js)
     * @param {string} [now.only] draws nothing that can be seen, and with this program alone: so that the driver readies
     *   one program a frame before the ride, and not all of them in its first picture
     * @param {any} [now.own] what the ride draws of its own (veins.js)
     * @param {number} [now.roof] how much of a station's roof is gone, 0 to 1 (who.js, `ROOF_FROM`)
     */
    draw(now) {
      const { recorder, gather, changed, view, light: given, seconds, size, soft, haze, strict, only, own = null, roof = 0 } = now;
      let quiet = false;
      const lit = own?.dim ? dimmed(given, own.dim) : given; // in the shut Moonflower the day comes through petals
      const { width, height } = size, aspect = width / height;
      const t = targets.sized(width, height);
      const extra = recorder.frame.extra ?? {};
      const rain = extra.rain ?? 0;
      const lamps = lit.night > 0.02;
      const sun = Math.max(0, 1 - lit.night * 1.1) * (1 - 0.8 * rain) > 0.08;
      const fallX = -lit.dir[0] / lit.dir[1];
      const fallY = -lit.dir[2] / lit.dir[1];
      stats.calls = 0;
      takeRecords(recorder, only);
      if (changed) batch.still(gather.still.list, gather.still.count);
      const all = batch.frame(gather, view, aspect, height, sun, strict, Math.max(0, 1 - Math.sqrt(haze) / 0.6));
      sendPoses(all, changed ? 0 : batch.fixed);
      fill(instances, batch.blocks.data, batch.blocks.length);
      fill(casts, batch.casts.data, batch.casts.length);
      fill(puffs, batch.puffs.data, batch.puffs.length);
      const depth = matrixOf(view, aspect, matrix);
      // Nothing while the eyes are in the seat: there they stand `AHEAD` from the point looked at.
      const near = view.p > 1e-3 ? Math.min(TOO_NEAR, Math.max(0, 1 / view.p - AHEAD - 0.01) * 0.8) : 0;
      /* How far the eyes stand behind the point looked at; far off when the view has no eye. */
      const back = view.p > 1e-4 ? 1 / view.p : 1e6;
      fillLight(lightData, lit);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, light);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CODES, 2, gl.RGBA, gl.UNSIGNED_BYTE, lightData);

      binder.forget();
      const use = (name) => {
        quiet = only !== undefined && name !== only;
        const { program, u } = programs.made[name];
        gl.useProgram(program);
        if (u.uMatrix) gl.uniformMatrix4fv(u.uMatrix, false, matrix);
        if (u.uTime) gl.uniform1f(u.uTime, seconds);
        if (u.uCut) gl.uniform1f(u.uCut, near * view.p);
        if (u.uRoof) gl.uniform1f(u.uRoof, roof);
        if (u.uEyeAt) gl.uniform2f(u.uEyeAt, view.c[0] - view.f[0] * back, view.c[2] - view.f[2] * back);
        if (u.uNight) gl.uniform1f(u.uNight, lit.night);
        if (u.uSky) gl.uniform3fv(u.uSky, lit.sky);
        if (u.uSun) gl.uniform3fv(u.uSun, lit.sun);
        if (u.uDir) gl.uniform3fv(u.uDir, lit.dir);
        return u;
      };
      /** Every drawing of the frame goes through here. */
      const paint = (mode, corners, times) => {
        if (quiet) return;
        if (times === undefined) gl.drawArrays(mode, 0, corners);
        else gl.drawArraysInstanced(mode, 0, corners, times);
      };
      const full = () => {
        gl.bindVertexArray(empty);
        paint(gl.TRIANGLES, 3);
        stats.calls++;
      };
      const shaped = (u, into, count) => {
        if (!count) return;
        const textures = shapes.textures;
        binder.bindTo(u.uPoints, 0, textures.points);
        binder.bindTo(u.uCorners, 3, textures.corners);
        binder.bindTo(u.uPose, 1, pose);
        gl.bindVertexArray(into.array);
        gl.enable(gl.CULL_FACE);
        paint(gl.TRIANGLES, BLOCK * 3, count);
        gl.disable(gl.CULL_FACE);
        stats.calls++;
      };
      /** The sparks' buffer, laid over what is there by its alpha. */
      const blended = (drawing) => {
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
        gl.bindVertexArray(sparks.array);
        drawing();
        gl.disable(gl.BLEND);
        stats.calls++;
      };
      /** The fireworks hang in the sky, so they are drawn after it. */
      const hang = (fire) => {
        if (!fire.length) return;
        fill(sparks, fire, fire.length);
        const u = use('fire');
        binder.bindTo(u.uDeep, 1, t.world.deep);
        gl.uniform2f(u.uSize, width, height);
        blended(() => paint(gl.TRIANGLE_STRIP, 4, fire.length / SPARK));
      };
      const tracks = (flat) => {
        if (!lines.list.size) return;
        const u = use('lines');
        gl.uniform1f(u.uThick, 1);
        gl.uniform3f(u.uFlat, flat ? fallX : 0, flat ? fallY : 0, flat ? 1 : 0);
        for (const [name, entry] of lines.list) {
          if (flat && name.startsWith('feast')) continue; // a feast throws no shadow
          // A bridge shades the water, not who walks on it: they read the second layer.
          if (flat) gl.colorMask(true, name !== 'bridges', true, true);
          gl.uniform1f(u.uGhost, name.startsWith('ghost') ? 1 : 0);
          gl.bindVertexArray(entry.array);
          paint(gl.TRIANGLES, entry.corners);
          stats.calls++;
        }
        if (flat) gl.colorMask(true, true, true, true);
      };

      gl.disable(gl.BLEND);
      showing(gl, only === undefined);
      gl.disable(gl.CULL_FACE);
      gl.frontFace(gl.CCW);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, t.shade.frame);
      gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (sun) {
        const u = use('cast');
        gl.uniform2f(u.uFall, fallX, fallY);
        shaped(u, casts, batch.casts.length / 4);
        tracks(true);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, t.world.frame);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.clearDepth(1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      binder.forget();
      let u = use(water ? 'landWet' : 'land');
      binder.bindTo(u.uMap, 0, map);
      binder.bindTo(u.uShade, 1, t.shade.texture);
      binder.bindTo(u.uLand, 2, rows.land);
      binder.bindTo(u.uLight, 3, light);
      // The ride is in the park's own places, however the park's view is turned.
      gl.uniform2f(u.uView, 1, 0);
      gl.uniform2f(u.uAt, view.c[0], view.c[2]);
      gl.uniform1f(u.uWet, lit.wet);
      gl.uniform1f(u.uRain, rain);
      gl.uniform4f(u.uBrush, 0, 0, 0, 0);
      // no streaks of lamps in the water here: they hang on the screen of the park, and this eye looks another way
      gl.uniform4fv(u.uMirrors, NO_MIRRORS);
      gl.uniform4fv(u.uTaps, NO_MIRRORS); gl.uniform1f(u.uScale, 1); // nobody taps the water of a ride
      gl.uniform1f(u.uCalm, 0);
      gl.uniform1f(u.uUnlit, 0); // here the alpha of the ground says how much the haze takes of it
      gl.bindVertexArray(empty);
      paint(gl.TRIANGLE_STRIP, 4);
      stats.calls++;
      tracks(false);
      if (own?.corners) {
        extras.triangles(use('lines'), own, paint);
        stats.calls++;
      }
      binder.forget();
      u = use('shape');
      binder.bindTo(u.uShade, 2, t.shade.texture);
      binder.bindTo(u.uPalette, 4, rows.palette);
      binder.bindTo(u.uCode, 5, code);
      binder.bindTo(u.uLight, 6, light);
      shaped(u, instances, batch.blocks.length / 4);
      if (batch.puffs.length) {
        u = use('puff');
        binder.bindTo(u.uLight, 6, light);
        gl.uniform3fv(u.uR, view.r);
        gl.uniform3fv(u.uU, view.u);
        gl.uniform1f(u.uRide, haze);
        gl.bindVertexArray(puffs.array);
        paint(gl.TRIANGLE_STRIP, 4, batch.puffs.length / 8);
        stats.calls++;
      }
      const spark = extras.sparks(extra.sparks, own);
      if (spark?.length) {
        fill(sparks, spark.data, spark.length);
        u = use('sparks');
        gl.uniform2f(u.uSize, width, height);
        gl.uniform1f(u.uPixel, height / 2 / (view.half * K));
        gl.depthMask(false);
        blended(() => paint(gl.TRIANGLE_STRIP, 4, spark.length / SPARK));
        gl.depthMask(true);
      }

      gl.disable(gl.DEPTH_TEST);   // The lamps' pools come after the world: what stands before their ground takes none of their light.
      if (lamps) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.glow.frame);
        gl.viewport(0, 0, t.glow.width, t.glow.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const glowing = sendGlows(extra.glows ?? NONE);
        if (glowing) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          const g = use('glow');
          binder.bindTo(g.uDeep, 1, t.world.deep);
          gl.uniform3f(g.uDepth, depth.a, depth.b, view.p);
          gl.uniform2f(g.uSize, t.glow.width, t.glow.height);
          gl.bindVertexArray(glows.array);
          paint(gl.TRIANGLE_STRIP, 4, glowing);
          gl.disable(gl.BLEND);
          stats.calls++;
        }
        gl.viewport(0, 0, width, height);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, t.inked.frame);
      binder.forget();
      u = use('ink');
      binder.bindTo(u.uColour, 0, t.world.colour);
      binder.bindTo(u.uDeep, 1, t.world.deep);
      gl.uniform3f(u.uDepth, depth.a, depth.b, view.p);
      const [top, low] = skyOf(lit.night, rain);
      gl.uniform3fv(u.uTop, top);
      gl.uniform3fv(u.uLow, low);
      gl.uniform3fv(u.uF, view.f);
      gl.uniform3fv(u.uR, view.r);
      gl.uniform3fv(u.uU, view.u);
      gl.uniform4f(u.uLens, view.half * aspect, view.half, 0, 0);
      gl.uniform1f(u.uHaze, haze);
      full();
      hang(now.fire);

      if (lamps) {
        const [first, second] = t.halo;
        gl.viewport(0, 0, first.width, first.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, first.frame);
        u = use('keep');
        binder.bindTo(u.uWorld, 0, t.inked.texture);
        gl.uniform1f(u.uGain, HALO[0]);
        full();
        u = use('soft');
        for (const [from, to, x, y] of [[first, second, 1 / first.width, 0], [second, first, 0, 1 / first.height]]) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
          binder.bindTo(u.uPic, 0, from.texture);
          gl.uniform2f(u.uStep, x, y);
          gl.uniform1f(u.uWide, 1);
          full();
        }
      }

      targets.onto(only === undefined);
      binder.forget();
      u = use('show');
      binder.bindTo(u.uWorld, 0, t.inked.texture);
      binder.bindTo(u.uGlow, 1, t.glow.texture);
      binder.bindTo(u.uHalo, 2, t.halo[0].texture);
      gl.uniform4f(u.uWin, 0, 0, width, height);
      gl.uniform2f(u.uSize, width, height);
      gl.uniform1f(u.uSoft, soft);
      gl.uniform1f(u.uRain, rain);
      const fall = extra.fall;
      gl.uniform4f(u.uFall, fall?.[0] ?? 0, fall?.[1] ?? 0, fall?.[2] ?? 0, fall?.[3] ?? 0);
      gl.uniform4f(u.uMore, fall?.[5] ?? 0, fall?.[6] ?? 0, fall?.[7] ?? 0, fall?.[4] ?? 0);
      gl.uniform1f(u.uRise, fall?.[8] ?? 0);
      const pool = extra.pool;
      gl.uniform3f(u.uPool, pool?.[0] ?? 1.02, pool?.[1] ?? 0.83, pool?.[2] ?? 0.56);
      gl.uniform2f(u.uOrg, 0, 0);
      full();

      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.SCISSOR_TEST);
      stats.triangles = batch.stats.triangles + (own?.corners ?? 0) / 3;
      stats.bytes = shapes.bytes + targets.bytes + rows.bytes + poseRows * POSE_WIDTH * 16
        + (instances.room + casts.room + puffs.room + glows.room + sparks.room) * 4 + mapData.length + lightData.length + 4096;
      stats.bytes += lines.bytes + extras.bytes;
    },
    /** Everything is given back. */
    free() {
      targets.free();
      programs.free();
      for (const texture of [code, map, light, pose, rows.palette, rows.land]) if (texture) gl.deleteTexture(texture);
      for (const made of [instances, casts, puffs, glows, sparks]) free(made);
      lines.free();
      extras.free();
      gl.deleteVertexArray(empty);
    },
  };
}
