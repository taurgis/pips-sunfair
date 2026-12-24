/** Which device this is: the screen, the browser and what WebGL2 tells about the chip. Nothing that names anybody. */
import { paced } from './frames.js';

export function chipLines(gl) {
  if (!gl) return ['WebGL2: NO'];
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const high = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const get = (name) => gl.getParameter(gl[name]);
  return [
    `WebGL2: yes, ${get('VERSION')}`,
    `chip: ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : get('RENDERER')}`,
    `largest texture ${get('MAX_TEXTURE_SIZE')}, largest canvas ${[...get('MAX_VIEWPORT_DIMS')].join('x')}, samples ${get('MAX_SAMPLES')}`,
    `precision for each pixel: ${high.precision} bits, textures at once ${get('MAX_TEXTURE_IMAGE_UNITS')}`,
  ];
}

export async function device({ short }) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  const lines = [
    `screen ${screen.width}x${screen.height}, window ${innerWidth}x${innerHeight}, pixel ratio ${devicePixelRatio}`,
    `browser: ${navigator.userAgent}`,
    `touch points ${navigator.maxTouchPoints}, cores ${navigator.hardwareConcurrency ?? '?'}`,
    ...chipLines(gl),
  ];
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  const idle = await paced(short ? 10 : 60, () => {});
  lines.push(`empty screen: ${Math.round(idle.fps)} pictures a second${idle.fps < 45 ? ' (LOW: is Low Power Mode on?)' : ''}`);
  return lines;
}
