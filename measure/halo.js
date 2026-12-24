/**
 * The soft halo of lamps from docs/reference/themes/, laid over the park of the sketch: three small drawings of a quarter of the size, and a few
 * more lines in the enlarging. Its shaders are taken from that sketch as they are written there, so there is no second copy.
 */
import { HEAD } from '../docs/reference/park/site/js/draw.js';
import { haloSources, withHalo } from './halo-sources.js';

const GAIN = 0.34, WIDE = 1; // the values of the themes sketch for the largest pictures

/**
 * Makes the halo for one sketch; text is that of the themes sketch's draw.js. The result goes to the spy: it is called in place of the
 * enlarging, with that drawing still set up.
 */
export function createHalo(gl, state, text) {
  const source = haloSources(text);
  const compile = (vertex, fragment) => {
    const program = gl.createProgram();
    for (const [type, body] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, body);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    return program;
  };
  let lamps = null, soft = null, variant = null, targets = [], size = '';

  function makeTargets(w, h) {
    size = `${w}x${h}`;
    free();
    targets = [0, 1].map(() => {
      const texture = gl.createTexture(), frame = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, frame };
    });
  }
  function free() {
    for (const { texture, frame } of targets) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(frame);
    }
    targets = [];
  }

  /** The three small drawings: the lamps alone, then soft across and soft down. */
  function passes(world, w, h) {
    const times = state.step === 'halo' ? state.times : 1;
    const small = () => {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (times === 1) return;
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      for (let i = 1; i < times; i++) gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.blendEquation(gl.FUNC_ADD);
      gl.disable(gl.BLEND);
      state.repeated++;
    };
    gl.viewport(0, 0, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets[0].frame);
    gl.useProgram(lamps);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, world);
    gl.uniform1i(gl.getUniformLocation(lamps, 'uWorld'), 0);
    gl.uniform1f(gl.getUniformLocation(lamps, 'uGain'), GAIN);
    small();
    gl.useProgram(soft);
    gl.activeTexture(gl.TEXTURE3);
    gl.uniform1i(gl.getUniformLocation(soft, 'uPic'), 3);
    gl.uniform1f(gl.getUniformLocation(soft, 'uWide'), WIDE);
    for (const i of [0, 1]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[1 - i].frame);
      gl.bindTexture(gl.TEXTURE_2D, targets[i].texture);
      gl.uniform2f(gl.getUniformLocation(soft, 'uStep'), i ? 0 : 1 / w, i ? 1 / h : 0);
      small();
    }
  }

  return {
    /** drawIt draws the enlarging with whatever program is in use; show is the program of the sketch, source its two texts. */
    draw({ drawIt, show, source: [vertex, fragment], copyValues }) {
      if (!variant) {
        lamps = compile(HEAD + source.lamps[0], HEAD + source.lamps[1]);
        soft = compile(HEAD + source.soft[0], HEAD + source.soft[1]);
        variant = compile(vertex, withHalo(fragment, source.lines));
      }
      const [w, h] = gl.getUniform(show, gl.getUniformLocation(show, 'uSize'));
      const viewport = gl.getParameter(gl.VIEWPORT);
      gl.activeTexture(gl.TEXTURE0);
      const world = gl.getParameter(gl.TEXTURE_BINDING_2D);
      if (size !== `${w >> 2}x${h >> 2}`) makeTargets(w >> 2, h >> 2);
      // The sketch's own world picture is on unit 0; making a target took its place there.
      gl.bindTexture(gl.TEXTURE_2D, world);
      passes(world, w >> 2, h >> 2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(...viewport);
      gl.useProgram(variant);
      copyValues(show, variant);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, targets[0].texture);
      gl.uniform1i(gl.getUniformLocation(variant, 'uHalo'), 2);
      drawIt();
      gl.useProgram(show);
    },
  };
}
