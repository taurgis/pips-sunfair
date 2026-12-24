/**
 * Draws the live rides on the chip as docs/reference/live/ does, in four drawings: all triangles into a small picture of 2 by 2 samples for
 * each pixel; that down to one sample; the rides as pictures into the park, with their ink line and depth; and their shadow, laid flat.
 * The first three programs are taken from the reference as they are written there; the shadow is our own.
 */
import { HEAD } from '../docs/reference/park/site/js/draw.js';
import { DIRECTIONS, PALETTE } from '../src/shared/palette.js';
import { codeOf, INNER, OUTLINE } from '../tools/bake/colours.mjs';
import { BLOCK, parkDepth, poses, shadersOf, VALUES } from './live-data.js';

const SIZE = 512, SAMPLES = 1024, WIDE = 1024; // the small picture, its samples, and the width of the picture of corners
const PREFIX = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp isampler2D;\n';
const FULL = 'void main(){ gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }';
const SHADOW = (place) => `${place}layout(location=0) in vec2 aChunk; uniform highp isampler2D uVert; uniform highp sampler2D uPose;
uniform vec2 uGround[12]; uniform vec2 uLean;
void main(){ int v = (int(aChunk.x) * ${BLOCK} + gl_VertexID) * 2; ivec4 a = texelFetch(uVert, ivec2(v % ${WIDE}, v / ${WIDE}), 0);
  int k = int(aChunk.y) * 4; ivec2 q = ivec2(k & 127, k >> 7); vec4 p = vec4(vec3(a.xyz) / 2000.0, 1.0);
  vec3 w = vec3(dot(texelFetch(uPose, q, 0), p), dot(texelFetch(uPose, q + ivec2(1, 0), 0), p), dot(texelFetch(uPose, q + ivec2(2, 0), 0), p));
  vec2 g = uGround[int(aChunk.y) / 9]; w.x += g.x + w.y * uLean.x; w.z += g.y + w.y * uLean.y; w.y = 0.0;
  gl_Position = clip(onScreen(w), 0.0); }`;

function build(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(program, i);
    at[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

function texture(gl, width, height, inner, format, type, data) {
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.texImage2D(gl.TEXTURE_2D, 0, inner, width, height, 0, format, type, data);
  for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  return made;
}

/** Whether the two kinds of texture the live rides are kept in can be read in the vertex program: one point that looks. */
export function vertexReads(gl) {
  const restore = keep(gl);
  const { program, at } = build(gl, `${PREFIX}uniform sampler2D uFloat; uniform isampler2D uInt; out vec2 vSeen;
void main(){ vSeen = vec2(texelFetch(uFloat, ivec2(1, 0), 0) == vec4(1.5, -2.25, 1000.5, 4.0), texelFetch(uInt, ivec2(1, 0), 0) == ivec4(-32000, 2, 3, 32000));
  gl_Position = vec4(0.0, 0.0, 0.0, 1.0); gl_PointSize = 1.0; }`, `${PREFIX}in vec2 vSeen; out vec4 o; void main(){ o = vec4(vSeen, 0.0, 1.0); }`);
  gl.activeTexture(gl.TEXTURE0);
  const floats = texture(gl, 2, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, Float32Array.of(0, 0, 0, 0, 1.5, -2.25, 1000.5, 4));
  gl.activeTexture(gl.TEXTURE1);
  const ints = texture(gl, 2, 1, gl.RGBA16I, gl.RGBA_INTEGER, gl.SHORT, Int16Array.of(0, 0, 0, 0, -32000, 2, 3, 32000));
  const seen = texture(gl, 1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const frame = gl.createFramebuffer(), empty = gl.createVertexArray(), pixel = new Uint8Array(4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, seen, 0);
  gl.viewport(0, 0, 1, 1);
  for (const name of ['DEPTH_TEST', 'BLEND', 'SCISSOR_TEST', 'CULL_FACE']) gl.disable(gl[name]);
  gl.useProgram(program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, floats);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, ints); // making `seen` has taken its place
  gl.uniform1i(at.uFloat, 0);
  gl.uniform1i(at.uInt, 1);
  gl.bindVertexArray(empty);
  gl.drawArrays(gl.POINTS, 0, 1);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  restore();
  for (const made of [floats, ints, seen]) gl.deleteTexture(made);
  gl.deleteFramebuffer(frame);
  gl.deleteProgram(program);
  return { floats: pixel[0] > 127, ints: pixel[1] > 127, units: gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) };
}

/** The colours, the ink of each colour and the directions of the light codes, as the reference lays them out in three rows. */
function paletteBytes() {
  const out = new Uint8Array(256 * 3 * 4);
  PALETTE.forEach((hex, n) => out.set([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), n * 4));
  PALETTE.forEach((_, n) => out.set([OUTLINE[n], INNER[n]], 1024 + n * 4));
  DIRECTIONS.forEach((d, i) => out.set(d.map((v) => Math.round((v * 0.5 + 0.5) * 255)), 2048 + (i + 2) * 4));
  return out;
}

/** From a direction to its light code: a map of 64 by 64 over the folded ball. */
function codeBytes() {
  const out = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      let a = (x + 0.5) / 32 - 1, b = (y + 0.5) / 32 - 1;
      const up = 1 - Math.abs(a) - Math.abs(b);
      if (up < 0) [a, b] = [(1 - Math.abs(b)) * Math.sign(a), (1 - Math.abs(a)) * Math.sign(b)];
      out[(y * 64 + x) * 4] = codeOf(a, up, b);
    }
  }
  return out;
}

/** Keeps what these drawings change of the chip's state, and puts it back when the result is called. */
function keep(gl) {
  const of = (name) => gl.getParameter(gl[name]);
  const frame = of('FRAMEBUFFER_BINDING'), program = of('CURRENT_PROGRAM'), array = of('VERTEX_ARRAY_BINDING'), viewport = of('VIEWPORT');
  const clear = of('COLOR_CLEAR_VALUE'), depthFunc = of('DEPTH_FUNC'), depthMask = of('DEPTH_WRITEMASK'), active = of('ACTIVE_TEXTURE');
  const on = ['DEPTH_TEST', 'BLEND', 'SCISSOR_TEST', 'CULL_FACE'].map((name) => [gl[name], gl.isEnabled(gl[name])]);
  const units = [0, 1, 2].map((i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    return of('TEXTURE_BINDING_2D');
  });
  return () => {
    units.forEach((bound, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, bound);
    });
    gl.activeTexture(active);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.useProgram(program);
    gl.bindVertexArray(array);
    gl.viewport(...viewport);
    gl.clearColor(...clear);
    gl.depthFunc(depthFunc);
    gl.depthMask(depthMask);
    for (const [name, was] of on) (was ? gl.enable : gl.disable).call(gl, name);
  };
}

/**
 * The live rides as a layer for the spy. `scene` holds the rides (with their place on the island and in the small picture), the blocks of
 * corners, the instances of the picture and of the shadow (which may be swapped between pictures), the scale, and a clock. `text` is that of
 * the reference's t.js.
 */
export function createLive(gl, state, scene, text) {
  const { rides, data, scale, now } = scene;
  let made = null, camera = null;
  const posed = new Float32Array(128 * 4 * 4);
  const ground = Float32Array.from(rides.flatMap((r) => r.at));

  function make(sprite) {
    const source = shadersOf(text, VALUES);
    const programs = {
      tri: build(gl, PREFIX + source.tri[0], PREFIX + source.tri[1]),
      res: build(gl, PREFIX + FULL, PREFIX + source.res[0]),
      pic: build(gl, PREFIX + source.pic[0], PREFIX + parkDepth(source.pic[1])),
      shadow: build(gl, SHADOW(sprite), `${HEAD}out vec4 o; void main(){ o = vec4(1.0); }`),
    };
    const height = Math.ceil(data.length / 4 / WIDE);
    const corners = new Int16Array(WIDE * height * 4);
    corners.set(data);
    const textures = {
      corners: texture(gl, WIDE, height, gl.RGBA16I, gl.RGBA_INTEGER, gl.SHORT, corners),
      poses: texture(gl, 128, 4, gl.RGBA32F, gl.RGBA, gl.FLOAT, null),
      codes: texture(gl, 64, 64, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, codeBytes()),
      palette: texture(gl, 256, 3, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paletteBytes()),
      samples: texture(gl, SAMPLES, SAMPLES, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null),
      small: texture(gl, SIZE, SIZE, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null),
    };
    const target = (colour, depth) => {
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0);
      if (depth) {
        const buffer = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SAMPLES, SAMPLES);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, buffer);
      }
      return frame;
    };
    const list = (values, sizes) => {
      const array = gl.createVertexArray(), buffer = gl.createBuffer();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, values, gl.STREAM_DRAW);
      const stride = sizes.reduce((sum, n) => sum + n, 0) * 4;
      let offset = 0;
      sizes.forEach((n, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, offset);
        gl.vertexAttribDivisor(i, 1);
        offset += n * 4;
      });
      gl.bindVertexArray(null);
      return { array, buffer };
    };
    return {
      programs, textures, big: target(textures.samples, true), small: target(textures.small, false), empty: gl.createVertexArray(),
      picture: list(scene.picture, [2]), shadow: list(scene.shadow, [2]), cuts: list(new Float32Array(rides.length * 8), [4, 4]),
    };
  }

  /** One drawing, done again as often as the steps ask, with MAX blending so that the chip does every pixel. */
  function drawn(step, draw) {
    draw();
    const times = state.step === step ? state.times : 1;
    if (times === 1) return;
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    for (let i = 1; i < times; i++) draw();
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);
    state.repeated++;
  }

  const bind = (unit, value, location) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, value);
    gl.uniform1i(location, unit);
  };

  return {
    /** Before the land: the poses of this moment, the small picture, and the flat shadow into the park's shadow picture. */
    before({ land, shade, place }) {
      const restore = keep(gl);
      made ??= make(place);
      const read = (name) => gl.getUniform(land, gl.getUniformLocation(land, name));
      camera = { cam: read('uCam'), scale: read('uScale'), sun: read('uDir') };
      poses(posed, rides, scale, now());
      const { programs, textures } = made;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.poses);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 4, gl.RGBA, gl.FLOAT, posed);
      gl.disable(gl.SCISSOR_TEST);
      gl.disable(gl.BLEND);
      // 1. every triangle of every ride and rider, into the samples
      gl.bindFramebuffer(gl.FRAMEBUFFER, made.big);
      gl.viewport(0, 0, SAMPLES, SAMPLES);
      gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.CULL_FACE);
      gl.frontFace(gl.CW);
      gl.useProgram(programs.tri.program);
      bind(0, textures.poses, programs.tri.at.uPose);
      bind(1, textures.corners, programs.tri.at.uVert);
      bind(2, textures.codes, programs.tri.at.uCode);
      gl.bindVertexArray(made.picture.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, made.picture.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, scene.picture, gl.STREAM_DRAW); // anew each time, as the game does
      drawn('live1', () => gl.drawArraysInstanced(gl.TRIANGLES, 0, BLOCK, scene.picture.length / 2));
      gl.disable(gl.CULL_FACE);
      gl.frontFace(gl.CCW);
      gl.disable(gl.DEPTH_TEST);
      // 2. four samples become one pixel
      gl.bindFramebuffer(gl.FRAMEBUFFER, made.small);
      gl.viewport(0, 0, SIZE, SIZE);
      gl.useProgram(programs.res.program);
      bind(0, textures.samples, programs.res.at.uBig);
      gl.bindVertexArray(made.empty);
      drawn('live2', () => gl.drawArrays(gl.TRIANGLES, 0, 3));
      // 4. the shadow, at the coarsest size, laid flat along the sun
      if (shade) { // at night the park draws no shadows
        const [dx, dy, dz] = camera.sun, [, , w, h] = camera.cam;
        gl.bindFramebuffer(gl.FRAMEBUFFER, shade);
        gl.viewport(0, 0, w, h);
        gl.useProgram(programs.shadow.program);
        gl.uniform4fv(programs.shadow.at.uCam, camera.cam);
        gl.uniform1f(programs.shadow.at.uScale, camera.scale);
        gl.uniform2fv(programs.shadow.at.uGround, ground);
        gl.uniform2f(programs.shadow.at.uLean, -dx / dy, -dz / dy);
        bind(0, textures.poses, programs.shadow.at.uPose);
        bind(1, textures.corners, programs.shadow.at.uVert);
        gl.bindVertexArray(made.shadow.array);
        gl.bindBuffer(gl.ARRAY_BUFFER, made.shadow.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, scene.shadow, gl.STREAM_DRAW);
        drawn('live4', () => gl.drawArraysInstanced(gl.TRIANGLES, 0, BLOCK, scene.shadow.length / 2));
      }
      restore();
    },

    /** 3. Before the enlarging: the twelve rides as pictures in the park, with their ink line and depth. */
    draw({ drawIt, show, world }) {
      const [ox, oy, w, h] = camera.cam, a = camera.scale;
      const [vw, vh] = gl.getUniform(show, gl.getUniformLocation(show, 'uSize'));
      const cuts = Float32Array.from(rides.flatMap(({ cell, at: [x, z] }) => [
        cell.x, cell.y, cell.w, cell.h, Math.floor((x - z) * 32 * a + 0.5) - ox - cell.ax, Math.floor((x + z) * 16 * a + 0.5) - oy - cell.ay,
        x + z, 0,
      ]));
      const restore = keep(gl);
      const { programs, textures } = made;
      gl.bindFramebuffer(gl.FRAMEBUFFER, world);
      gl.viewport(0, 0, vw, vh);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.BLEND);
      gl.disable(gl.SCISSOR_TEST);
      gl.useProgram(programs.pic.program);
      const { at } = programs.pic;
      bind(0, textures.small, at.uSheet);
      bind(1, textures.palette, at.uPal);
      gl.uniform2f(at.uSize, w, h);
      gl.uniform1i(at.uInk, 1);
      gl.uniform1i(at.uPart, 1);
      gl.uniform1i(at.uFloor, 0);
      gl.uniform1f(at.uStep, 7);
      const sun = [0.25, 0.8, 0.55], length = Math.hypot(...sun);
      gl.uniform3f(at.uDir, ...sun.map((v) => v / length));
      gl.bindVertexArray(made.cuts.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, made.cuts.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, cuts, gl.STREAM_DRAW);
      drawn('live3', () => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rides.length));
      restore();
      drawIt();
    },
  };
}
