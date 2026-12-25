/**
 * @file The programs of the ride, built before it. Where the browser compiles beside the page
 * (KHR_parallel_shader_compile) all are asked for at once, and each is taken when it is done; else one at a call.
 */
import { beginProgram, finishProgram } from '../gl/device.js';
import { ALONG_PROGRAMS } from './shaders.js';

/** @param {WebGL2RenderingContext} gl */
export function createPrograms(gl) {
  /** @type {Record<string, ReturnType<typeof finishProgram>>} */
  const made = {};
  const names = Object.keys(ALONG_PROGRAMS);
  const beside = gl.getExtension('KHR_parallel_shader_compile');
  let asked = /** @type {Map<string, ReturnType<typeof beginProgram>>|null} */ (null);
  const begin = (name) => beginProgram(gl, ALONG_PROGRAMS[name][0], ALONG_PROGRAMS[name][1]);

  return {
    made,
    names,
    /** Builds one program, where there is one done; true while more are left. */
    build() {
      const left = names.filter((name) => !made[name]);
      if (beside) asked ??= new Map(left.map((name) => [name, begin(name)]));
      const next = beside ? left.find((name) => gl.getProgramParameter(asked.get(name).program, beside.COMPLETION_STATUS_KHR)) : left[0];
      if (next) made[next] = finishProgram(gl, next, asked?.get(next) ?? begin(next));
      return names.some((name) => !made[name]);
    },
    free() {
      for (const { program } of Object.values(made)) gl.deleteProgram(program);
      for (const [name, { program }] of asked ?? []) if (!made[name]) gl.deleteProgram(program);
    },
  };
}
