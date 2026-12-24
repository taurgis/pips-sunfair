/**
 * The turning parts of twelve running rides, drawn live as shapes in the pixel picture: four kinds of ride, three of each, one drawing for a
 * kind. The shapes are those of the bake (art/baked/), in their finest size, about 26,000 triangles together. What it measures is the cost, so
 * they turn as a whole, round their own middle, and stand where they can be seen, not where the park has its rides.
 */
import { HEAD, LIT } from '../docs/reference/park/site/js/draw.js';
import { PALETTE } from '../src/shared/palette.js';
import { ms, paced, withChip } from './frames.js';
import { POINT, readShape } from './shape.js';
import { DUSK, NOON } from './sketch.js';
import { stepSeries } from './steps.js';

export const RIDES = ['octopus-ride', 'turtle-ride', 'frog-tower', 'swan-pond'];
const EACH = 3;

/** Twelve places in four columns and three rows round the middle of the close and the middle view, in tiles. */
export function places(x, y) {
  const out = [];
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 4; column++) {
      const across = (x + (column - 1.5) * 260) / 32, down = (y + (row - 1) * 220) / 16;
      out.push([(across + down) / 2, (down - across) / 2]);
    }
  }
  return out;
}

const VERTEX = (place) => `${place}layout(location=0) in vec3 aPos; layout(location=1) in vec2 aKind; layout(location=2) in vec4 aNor;
layout(location=3) in vec4 aAt; uniform float uTime; uniform vec3 uCentre; uniform sampler2D uPalette; out vec3 vC; out vec3 vN; flat out float vLamp;
void main(){ float a = aAt.z + uTime * aAt.w; mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a)); vec3 p = aPos / 2000.0;
  p.xz = turn * (p.xz - uCentre.xz); vec3 w = p + vec3(aAt.x, 0.0, aAt.y); vN = vec3(0.0); vN.xz = turn * aNor.xz; vN.y = aNor.y;
  vC = texelFetch(uPalette, ivec2(int(aKind.y), 0), 0).rgb; vLamp = aNor.w; gl_Position = clip(onScreen(w), w.x + w.z); }`;
const FRAGMENT = `${HEAD}${LIT} in vec3 vC; in vec3 vN; flat in float vLamp; out vec4 o;
void main(){ if (vLamp > 0.0) { o = vec4(mix(light(vC, vec3(0.0, 1.0, 0.0), 1.0), vC * vec3(1.05, 1.0, 0.86), uNight), uNight < 0.3 ? 0.0 : 0.5);
  return; } o = vec4(light(vC, normalize(vN), 1.0), 0.0); }`;

/**
 * The layer for the spy: it draws the rides into the picture of the park just before that is enlarged. `shapes` are read with readShape;
 * `at` holds the twelve places.
 */
export function createTurning(gl, state, shapes, at, now) {
  let program = null, palette = null, kinds = [];
  const triangles = shapes.reduce((sum, s) => sum + (s.corners.length / 3) * EACH, 0);

  function compile(place) {
    const made = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX(place)], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
    return made;
  }

  function load() {
    palette = gl.createTexture();
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, palette);
    const colours = Uint8Array.from(PALETTE.flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255)));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PALETTE.length, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, colours);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST);
    kinds = shapes.map((shape, k) => {
      const array = gl.createVertexArray();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, shape.points, gl.STATIC_DRAW);
      for (const [place, size, type, normalized, offset] of [[0, 3, gl.SHORT, false, 0], [1, 2, gl.UNSIGNED_BYTE, false, 6],
        [2, 4, gl.BYTE, true, 8]]) {
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, size, type, normalized, POINT, offset);
      }
      const where = at.filter((_, i) => i % shapes.length === k).slice(0, EACH);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(where.flatMap(([x, z], i) => [x, z, i * 2.1 + k, 0.8 + k * 0.15])), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 16, 0);
      gl.vertexAttribDivisor(3, 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shape.corners, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { array, count: shape.corners.length, centre: shape.centre, instances: where.length };
    });
  }

  function rides() {
    const times = state.step === 'turning' ? state.times : 1;
    for (const { array, count, centre, instances } of kinds) {
      gl.bindVertexArray(array);
      gl.uniform3fv(gl.getUniformLocation(program, 'uCentre'), centre);
      const draw = () => gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0, instances);
      draw();
      if (times === 1) continue;
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      for (let i = 1; i < times; i++) draw();
      gl.blendEquation(gl.FUNC_ADD);
      gl.disable(gl.BLEND);
      state.repeated++;
    }
    gl.bindVertexArray(null);
  }

  return {
    triangles,
    drawings: shapes.length,
    draw({ drawIt, show, world, sprite, place, copyValues }) {
      if (!program) {
        program = compile(place);
        load();
      }
      const [w, h] = gl.getUniform(show, gl.getUniformLocation(show, 'uSize'));
      const viewport = gl.getParameter(gl.VIEWPORT);
      gl.useProgram(program);
      copyValues(sprite, program); // the camera and the light of this picture
      gl.uniform1f(gl.getUniformLocation(program, 'uTime'), now());
      gl.uniform1i(gl.getUniformLocation(program, 'uPalette'), 4);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, palette);
      gl.bindFramebuffer(gl.FRAMEBUFFER, world);
      gl.viewport(0, 0, w, h);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.BLEND);
      rides();
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(...viewport);
      gl.useProgram(show);
      drawIt();
    },
  };
}

export async function turningSection({ sketch, short, note }) {
  const S = await sketch();
  const shapes = [];
  for (const name of RIDES) {
    const reply = await fetch(`shapes/${name}.shape.bin`);
    if (!reply.ok) throw new Error(`no shape ${name}: ${reply.status}`);
    shapes.push(readShape(await reply.arrayBuffer()));
  }
  const [close, middle] = S.views();
  const layer = createTurning(S.gl, S.hook.state, shapes, places(close.x, close.y), S.now);
  note(`twelve rides, ${layer.drawings} drawings, ${layer.triangles} triangles`);
  const count = short ? 5 : 60;
  const size = short ? { batches: 1, size: 2 } : { batches: 3, size: 10 };
  try {
    for (const view of [close, middle]) {
      for (const [label, on] of [['without', false], ['with', true]]) {
        S.hook.lay(on ? layer : null);
        S.look(view);
        S.world.t = NOON;
        await paced(short ? 2 : 10, () => S.picture());
        const still = await paced(count, () => S.picture());
        const chip = await withChip(S.gl, () => S.picture(0), size);
        note(`${view.name}, ${label} them: ${Math.round(still.fps)}/s, slowest of ${count} ${ms(still.longest)}, `
          + `own work ${ms(still.work)}, one picture with the chip ${ms(chip)}`);
      }
    }
    S.hook.lay(layer);
    S.look(close);
    S.world.t = DUSK;
    S.picture(0);
    await stepSeries(S, note, size)('turning', 'the turning rides, close by at 18:30');
  } finally {
    S.hook.lay(null);
  }
}
