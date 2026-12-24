/**
 * The new picture format, on a real device: are the numbers of a picture file read back exactly, and does a sheet drawn from colour numbers
 * look like the old one, and what does it cost to draw?
 */
import { convert, FIRST_NORMAL, STEPS } from './convert.js';
import { PATTERN, valueAt } from './pattern.js';
import { ms, wait, withChip } from './frames.js';

const W = 384, H = 512;
const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n';
const CORNERS = `${HEAD}uniform vec2 uFrom; out vec2 vUv; void main(){ vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
vUv = uFrom + c * vec2(${W}.0, ${H}.0); gl_Position = vec4(c * 2.0 - 1.0, 0.0, 1.0); }`;
const LIGHT = `out vec4 o; vec3 light(vec3 c, vec3 n){ float d = dot(n, normalize(vec3(0.5, 0.7, 0.5)));
float k = d > 0.62 ? 1.0 : d > 0.22 ? 0.62 : 0.12; return c * (vec3(0.7, 0.75, 0.86) * (0.86 + 0.14 * n.y) + vec3(0.4, 0.37, 0.24) * k); }
vec3 up(vec2 h){ return vec3(h.x, sqrt(max(0.0, 1.0 - dot(h, h))), h.y); }`;
const OLD = `${HEAD}${LIGHT} uniform sampler2D uPark, uFace; in vec2 vUv; void main(){ ivec2 q = ivec2(vUv); vec4 c = texelFetch(uPark, q, 0);
if (c.a < 0.5) discard; vec2 f = texelFetch(uFace, q, 0).rg; vec3 n = f.x + f.y < 0.01 ? vec3(0.0, 1.0, 0.0) : up(f * 2.0 - 1.0);
o = vec4(light(c.rgb, n), 1.0); }`;
const NEW = `${HEAD}${LIGHT} uniform sampler2D uData, uPalette; in vec2 vUv; void main(){ vec3 t = texelFetch(uData, ivec2(vUv), 0).rgb * 255.0;
int n = int(t.r + 0.5); if (n == 0) discard; int code = int(t.g + 0.5); vec3 c = texelFetch(uPalette, ivec2(n, 0), 0).rgb;
if (code == 0) { o = vec4(light(c, vec3(0.0, 1.0, 0.0)), 1.0); return; } vec2 h = vec2(0.0);
if (code >= ${FIRST_NORMAL}) h = vec2(float((code - ${FIRST_NORMAL}) / ${STEPS}), float((code - ${FIRST_NORMAL}) % ${STEPS})) / 14.0 * 2.0 - 1.0;
o = vec4(light(c, up(h)), 1.0); }`;

async function picture(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function setUp() {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: W, height: H });
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const texture = (unit, upload) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    upload();
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    return t;
  };
  return { canvas, gl, texture };
}

/** Uploads a picture as a texture, has the chip read it back and counts the numbers that differ from what the file holds. */
function wrongNumbers({ gl, texture }, source, inside, format) {
  const t = texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl[inside], gl[format], gl.UNSIGNED_BYTE, source));
  const buffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const out = new Uint8Array(PATTERN * PATTERN * 4);
  gl.readPixels(0, 0, PATTERN, PATTERN, gl.RGBA, gl.UNSIGNED_BYTE, out);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(buffer);
  gl.deleteTexture(t);
  let wrong = 0, most = 0;
  for (let y = 0; y < PATTERN; y++) {
    for (let x = 0; x < PATTERN; x++) {
      for (let c = 0; c < 3; c++) {
        const off = Math.abs(out[(y * PATTERN + x) * 4 + c] - valueAt(x, y, c));
        if (off) wrong++;
        most = Math.max(most, off);
      }
    }
  }
  return wrong ? `WRONG: ${wrong} of ${PATTERN * PATTERN * 3} numbers differ, by up to ${most}` : 'exact';
}

async function readBack(at, note) {
  for (const kind of ['png', 'webp']) {
    const url = `test/pattern.${kind}`;
    const sources = [['as an image', () => picture(url)]];
    if (self.createImageBitmap) {
      const options = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
      sources.push(['as a bitmap', async () => createImageBitmap(await (await fetch(url)).blob(), options)]);
    }
    for (const [label, load] of sources) {
      try {
        const source = await load();
        const rgb = wrongNumbers(at, source, 'RGB8', 'RGB'), rgba = wrongNumbers(at, source, 'RGBA8', 'RGBA');
        note(`${kind} ${label}: RGB ${rgb}, RGBA ${rgba}`);
      } catch (error) {
        note(`${kind} ${label}: did not work (${error.message})`);
      }
    }
  }
}

function program(gl, fragment, names) {
  const p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  names.forEach((name, i) => gl.uniform1i(gl.getUniformLocation(p, name), i));
  return { p, from: gl.getUniformLocation(p, 'uFrom') };
}

const bytesOf = (image) => {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: image.width, height: image.height });
  const flat = canvas.getContext('2d', { willReadFrequently: true });
  flat.drawImage(image, 0, 0);
  return flat.getImageData(0, 0, image.width, image.height).data;
};

async function beside(at, stage, note, short) {
  const { gl, texture, canvas } = at;
  const park = await picture('sketch/img/park1.webp'), face = await picture('sketch/img/face1.webp');
  const before = performance.now();
  const made = convert(bytesOf(park), bytesOf(face));
  note(`sheet ${park.width}x${park.height} turned over in ${ms(performance.now() - before)}: ${made.colours} colours to 255, `
    + `mean colour difference ${made.meanError.toFixed(2)} of 255`);
  const images = [park, face].map((image, i) => texture(i, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image)));
  const data = texture(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, park.width, park.height, 0, gl.RGB, gl.UNSIGNED_BYTE, made.data));
  const palette = texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, made.palette));
  const programs = { old: program(gl, OLD, ['uPark', 'uFace']), new: program(gl, NEW, ['uData', 'uPalette']) };
  const bound = { old: images, new: [data, palette] };
  const draw = (kind, times) => {
    const { p, from } = programs[kind];
    gl.useProgram(p);
    bound[kind].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.viewport(0, 0, W, H);
    gl.clearColor(0.36, 0.66, 0.31, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(from, 0, 0);
    for (let i = 0; i < times; i++) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const read = (kind) => {
    draw(kind, 1);
    const out = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, out);
    return out;
  };
  const a = read('old'), b = read('new');
  let sum = 0, far = 0;
  for (let i = 0; i < a.length; i += 4) {
    const off = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
    sum += off;
    if (off > 16) far++;
  }
  note(`drawn old beside new: mean difference ${(sum / (W * H)).toFixed(2)} of 255, ${((100 * far) / (W * H)).toFixed(1)}% of pixels off by more than 16`);
  const times = short ? { batches: 1, size: 2 } : {};
  for (const kind of ['old', 'new']) note(`drawing ${W}x${H} eight times over, ${kind} format: ${ms(await withChip(gl, () => draw(kind, 8), times))}`);
  // Both, side by side, to look at for a moment.
  const show = document.createElement('canvas');
  Object.assign(show, { width: W * 2, height: H });
  show.style.objectFit = 'contain';
  stage.appendChild(show);
  const flat = show.getContext('2d');
  for (const [i, kind] of ['old', 'new'].entries()) {
    draw(kind, 1);
    flat.drawImage(canvas, i * W, 0);
  }
  await wait(short ? 100 : 2500);
  show.remove();
}

export async function formatSection({ stage, short, note }) {
  const at = setUp();
  try {
    await readBack(at, note);
    await beside(at, stage, note, short);
  } finally {
    at.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
