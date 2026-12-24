/**
 * How many megabytes of pictures a page may hold before iOS closes it. Each step is written down before it starts, so that the text is still
 * there when the page is gone.
 */
import { finish, nextFrame, wait } from './frames.js';

export const STEPS = [60, 100, 140, 200];
const SIDE = 1024, MB = (SIDE * SIDE * 4) / 1e6;

export async function memorySection({ stage, short, note }) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: 256, height: 256 });
  stage.appendChild(canvas);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  const program = gl.createProgram();
  const head = '#version 300 es\nprecision highp float;\n';
  for (const [type, text] of [
    [gl.VERTEX_SHADER, `${head}void main(){ gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }`],
    [gl.FRAGMENT_SHADER, `${head}uniform sampler2D uAll; out vec4 o; void main(){ o = texture(uAll, gl_FragCoord.xy / 256.0); }`],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  // Noise, so that the system cannot pack the memory smaller.
  const noise = new Uint8Array(SIDE * SIDE * 4);
  for (let i = 0, x = 2463534242; i < noise.length; i += 4) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    noise.set([x & 255, (x >> 8) & 255, (x >> 16) & 255, 255], i);
  }
  const textures = [];
  const drawAll = () => {
    for (const t of textures) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    finish(gl);
  };
  for (const target of short ? [STEPS[0]] : STEPS) {
    await note(`trying ${target} MB of pictures...`);
    while (textures.length * MB < target && !gl.isContextLost()) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      noise[0] = textures.length;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SIDE, SIDE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      textures.push(t);
      await nextFrame();
    }
    for (let i = 0; i < 5; i++) {
      drawAll();
      await wait(short ? 20 : 300);
    }
    const error = gl.getError();
    if (gl.isContextLost() || error !== gl.NO_ERROR) {
      await note(`${target} MB: FAILED (${gl.isContextLost() ? 'the graphics context was lost' : `error ${error}`})`);
      break;
    }
    await note(`${target} MB: stays open`);
  }
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  canvas.remove();
}
