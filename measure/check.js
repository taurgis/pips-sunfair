/**
 * The check page, `measure/check.html`: for a device that shows no park. It makes every shader program of the game, one
 * by one, draws a small park with the painter of the game, and writes down what failed. The text is copied by hand;
 * nothing is sent.
 */
import { ALONG_PROGRAMS } from '../src/render/along/shaders.js';
import { createProgram } from '../src/render/gl/device.js';
import { EFFECT_PROGRAMS } from '../src/render/gl/effect-shaders.js';
import { isFlat } from '../src/render/gl/health.js';
import { createPainter } from '../src/render/gl/index.js';
import { LAND_PROGRAMS } from '../src/render/gl/land-shader.js';
import { LIVE_PROGRAMS } from '../src/render/gl/live-shaders.js';
import { PRINT_PROGRAMS } from '../src/render/gl/print-shaders.js';
import { webSource } from '../src/render/gl/sheets.js';
import { SPRITE_PROGRAMS } from '../src/render/gl/sprite-shaders.js';
import { lightAt } from '../src/render/sky/index.js';
import { language, translator } from './messages.js';

const PROGRAMS = {
  ...SPRITE_PROGRAMS, ...LAND_PROGRAMS, ...EFFECT_PROGRAMS, ...LIVE_PROGRAMS, ...PRINT_PROGRAMS,
  ...Object.fromEntries(Object.entries(ALONG_PROGRAMS).map(([name, texts]) => [`along.${name}`, texts])),
};

const t = translator(language(navigator.languages ?? [navigator.language]));
const $ = (id) => document.getElementById(id);
const lines = [`Pip's Sunfair check, build ${__BUILD__}`];

function write(line) {
  lines.push(line);
  $('result').textContent = lines.join('\n');
}

const short = (error) => String(error?.message ?? error).replace(/\s+/g, ' ').slice(0, 300);

/** What the chip is and can do, and whether it makes each program. */
function programs() {
  const gl = document.createElement('canvas').getContext('webgl2');
  write(`browser: ${navigator.userAgent}`);
  write(`screen: ${window.screen.width}x${window.screen.height} at ${window.devicePixelRatio}`);
  if (!gl) return write('webgl2: NO');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  write(`chip: ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'not told'}`);
  const high = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  write(`limits: texture ${gl.getParameter(gl.MAX_TEXTURE_SIZE)}, units ${gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)}`
    + `+${gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)}, varyings ${gl.getParameter(gl.MAX_VARYING_VECTORS)}, highp ${high.precision}`);
  let bad = 0;
  for (const [name, [vertex, fragment]] of Object.entries(PROGRAMS)) {
    try {
      createProgram(gl, name, vertex, fragment);
    } catch (error) {
      bad += 1;
      write(`FAILED ${short(error)}`);
    }
  }
  write(`programs: ${Object.keys(PROGRAMS).length - bad} of ${Object.keys(PROGRAMS).length} made`);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return undefined;
}

/** A meadow with a path and some things, drawn by the painter of the game, and looked at. */
async function park() {
  const canvas = /** @type {HTMLCanvasElement} */ ($('picture'));
  canvas.addEventListener('paintfailed', (event) => write(`painter gave up: ${/** @type {CustomEvent} */ (event).detail}`));
  const base = new URL('../sheets/', document.baseURI);
  const painter = createPainter(canvas, { source: webSource(base.href) });
  const sets = ['common', 'land', 'meadow'];
  for (const set of sets) await painter.load(set);
  write('pictures: loaded');
  const ground = new Uint8Array(4096).fill(1);
  for (let x = 0; x < 64; x++) ground[40 * 64 + x] |= 8;
  painter.map(ground);
  painter.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1);
  const index = await (await fetch(new URL('index.json', base))).json();
  const models = sets.flatMap((set) => index[set].models).filter((model) => painter.id(model)).slice(0, 24);
  const items = models.flatMap((model, i) => [painter.id(model), 27 + (i % 6) * 2, 0, 36 + Math.floor(i / 6) * 2, 0.5, 0, 0]);
  painter.still(0, new Float32Array(items), models.length);
  const gl = painter.gl;
  gl.getError();
  const frame = () => painter.frame({ x: 32, y: 40, zoom: 0.5 }, lightAt(500), 0);
  for (let i = 0; i < 3; i++) {
    await new Promise((done) => window.requestAnimationFrame(done));
    frame();
  }
  frame();
  write(`drawing: error 0x${gl.getError().toString(16)}, ${isFlat(gl) ? 'ONE COLOUR, no park' : 'a picture'}`);
  // Once more for the eye: what was drawn stays only until the next step of the page.
  const show = () => {
    frame();
    window.requestAnimationFrame(show);
  };
  show();
}

async function copy() {
  try {
    await navigator.clipboard.writeText($('result').textContent);
    $('status').textContent = t('copied');
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('result'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $('status').textContent = document.execCommand('copy') ? t('copied') : t('select');
  }
}

async function start() {
  document.documentElement.lang = language(navigator.languages ?? [navigator.language]);
  $('title').textContent = t('checkTitle');
  $('intro').textContent = t('checkIntro');
  $('status').textContent = t('checkRunning');
  $('copy').textContent = t('copy');
  $('copy').addEventListener('click', copy);
  try {
    programs();
  } catch (error) {
    write(`check stopped: ${short(error)}`);
  }
  try {
    await park();
  } catch (error) {
    write(`park: ${short(error)}`);
  }
  write('END');
  $('status').textContent = t('checkDone');
  $('copy').hidden = false;
}

start();
