/**
 * What the live rides of the game cost the chip, step by step. The painter has no switch for it, so its drawing calls are watched from
 * outside: a step is done four times over in the same picture, or all of them are left out.
 */
import { LIVE_PROGRAMS } from '../src/render/gl/live-shaders.js';
import { ms, withChip } from './frames.js';

export const LIVE_STEPS = { liveTriangles: 'triangles', liveResolve: 'down', livePicture: 'into the park', liveShadow: 'shadow' };

/** Watches `gl` from before the painter makes its programs. */
export function watchLive(gl) {
  const texts = new WeakMap(), sources = new WeakMap(), names = new WeakMap();
  const state = { step: null, times: 1, skip: false, drawings: 0, rides: 0 };
  const real = {
    shaderSource: gl.shaderSource.bind(gl), attachShader: gl.attachShader.bind(gl), useProgram: gl.useProgram.bind(gl),
    drawArrays: gl.drawArrays.bind(gl), drawArraysInstanced: gl.drawArraysInstanced.bind(gl),
  };
  let current = null;
  /** The live program that this one is, or null. A program is known by both its texts: some share one. */
  const nameOf = (program) => {
    if (!program) return null;
    if (!names.has(program)) {
      const own = sources.get(program) ?? [];
      names.set(program, Object.keys(LIVE_PROGRAMS).find((name) => LIVE_PROGRAMS[name].every((part) => own.some((t) => t.endsWith(part)))) ?? null);
    }
    return names.get(program);
  };
  gl.shaderSource = (shader, text) => {
    texts.set(shader, text);
    real.shaderSource(shader, text);
  };
  gl.attachShader = (program, shader) => {
    sources.set(program, [...(sources.get(program) ?? []), texts.get(shader) ?? '']);
    real.attachShader(program, shader);
  };
  gl.useProgram = (program) => {
    current = nameOf(program);
    real.useProgram(program);
  };
  const wrap = (kind) => (...args) => {
    if (current && state.skip) return;
    real[kind](...args);
    if (!current) return;
    state.drawings++;
    // One instance of this drawing is one ride in view.
    if (current === 'livePicture' && kind === 'drawArraysInstanced') state.rides = args[3];
    if (state.times === 1 || state.step !== current) return;
    // Again with MAX blending and equal depths let through: the picture stays the same, and every pixel is done again.
    const blend = gl.isEnabled(gl.BLEND), depth = gl.getParameter(gl.DEPTH_FUNC);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.depthFunc(gl.LEQUAL);
    for (let i = 1; i < state.times; i++) real[kind](...args);
    gl.blendEquation(gl.FUNC_ADD);
    gl.depthFunc(depth);
    if (!blend) gl.disable(gl.BLEND);
  };
  gl.drawArrays = wrap('drawArrays');
  gl.drawArraysInstanced = wrap('drawArraysInstanced');
  return { state };
}

/** Notes what the live drawing of this picture cost in all and in each step. `draw` draws the same picture every time. */
export async function liveSteps({ name, gl, spy, draw, note, short }) {
  const size = short ? { batches: 1, size: 2 } : { batches: 3, size: 4 };
  const { state } = spy;
  const time = async (change) => {
    Object.assign(state, change);
    const value = await withChip(gl, draw, size);
    Object.assign(state, { step: null, times: 1, skip: false });
    return value;
  };
  Object.assign(state, { rides: 0, drawings: 0 });
  draw();
  const { rides, drawings } = state;
  if (!drawings) {
    await note(`live drawing, ${name}: none`);
    return;
  }
  const once = await time({});
  const without = await time({ skip: true });
  const each = [];
  for (const [step, word] of Object.entries(LIVE_STEPS)) {
    each.push(`${word} ${ms(Math.max(0, ((await time({ step, times: 4 })) - once) / 3))}`);
  }
  await note(`live drawing, ${name}: ${rides} things in view (rides, train cars, ice creams), ${drawings} drawings, `
    + `${ms(Math.max(0, once - without))} more a picture with the chip`);
  await note(`  ${each.join(', ')}`);
}
