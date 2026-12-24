/** @file A shape of a `.shape.bin` as the ride shows it: in perspective, without ink, turned with a finger. */
import { SCALE } from '../bake/shapes.mjs';
import { colours, SKY_LIGHT, SUN, SUN_LIGHT } from './paint.js';

const VERTEX = `#version 300 es
layout(location = 0) in vec3 place;
layout(location = 1) in vec2 kind;
layout(location = 2) in vec3 normal;
layout(location = 3) in float lamp;
uniform mat4 view;
uniform sampler2D palette;
flat out vec3 base;
flat out float shines;
out vec3 facing;
void main() {
  gl_Position = view * vec4(place / ${SCALE.toFixed(1)}, 1.0);
  base = texelFetch(palette, ivec2(int(kind.y), 0), 0).rgb;
  shines = lamp;
  facing = normal;
}`;
const FRAGMENT = `#version 300 es
precision mediump float;
flat in vec3 base;
flat in float shines;
in vec3 facing;
uniform bool grey;
out vec4 pixel;
void main() {
  vec3 n = normalize(facing);
  float d = dot(n, vec3(${SUN.join(', ')}));
  float k = d > 0.62 ? 1.0 : d > 0.22 ? 0.62 : 0.12;
  vec3 light = vec3(${SKY_LIGHT.join(', ')}) * (0.86 + 0.14 * n.y) + vec3(${SUN_LIGHT.join(', ')}) * k;
  vec3 colour = base * (shines > 0.5 ? vec3(1.0) : light);
  if (grey) colour = vec3(dot(colour, vec3(0.299, 0.587, 0.114)));
  pixel = vec4(colour, 1.0);
}`;

function program(gl) {
  const made = gl.createProgram();
  for (const [type, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return made;
}

/** The head of a `.shape.bin` and the bytes to which its offsets count. */
export async function fetchShapes(url) {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  const length = new DataView(bytes.buffer).getUint32(4, true);
  return { head: JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + length))), data: bytes.subarray(8 + length) };
}

/** Looks at `centre` from `far` away, `across` radians round and `up` above the ground: a matrix for WebGL. */
function viewOf(centre, far, across, up, wide) {
  const [cx, cy, cz] = centre;
  const back = [Math.sin(across) * Math.cos(up), Math.sin(up), Math.cos(across) * Math.cos(up)];
  const right = [Math.cos(across), 0, -Math.sin(across)];
  const above = [-Math.sin(across) * Math.sin(up), Math.cos(up), -Math.cos(across) * Math.sin(up)];
  const eye = [cx + back[0] * far, cy + back[1] * far, cz + back[2] * far];
  const dot = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
  const look = [
    [...right, -dot(right)],
    [...above, -dot(above)],
    [...back, -dot(back)],
  ];
  const f = 2.4;
  const [near, end] = [0.05, far + 40];
  const rows = [
    look[0].map((v) => (v * f) / wide),
    look[1].map((v) => v * f),
    look[2].map((v, i) => (v * (end + near)) / (near - end) + (i === 3 ? (2 * end * near) / (near - end) : 0)),
    look[2].map((v) => -v),
  ];
  return new Float32Array([0, 1, 2, 3].flatMap((column) => rows.map((row) => row[column])));
}

export function createRideView(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
  const made = program(gl);
  const palette = gl.createTexture();
  let shape = null;
  let data = null;
  let buffers = null;
  const state = { name: null, size: 0, across: 0.7, up: 0.35, grey: false, loud: false };

  function upload() {
    const table = colours(state.loud);
    gl.bindTexture(gl.TEXTURE_2D, palette);
    const bytes = new Uint8Array(256 * 4);
    table.forEach((rgb, n) => bytes.set([...rgb, 255], n * 4));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }

  function choose(name, size) {
    state.name = name;
    state.size = size;
    const [from, count, at, used] = shape.shapes[name].lods[size];
    if (buffers) for (const buffer of buffers.all) gl.deleteBuffer(buffer);
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    const points = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(from, from + count * 12), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, 0);
    gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, false, 12, 6);
    gl.vertexAttribPointer(2, 3, gl.BYTE, true, 12, 8);
    gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, false, 12, 11);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    const indices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.subarray(at, at + used * 2), gl.STATIC_DRAW);
    buffers = { array, used, all: [points, indices], triangles: used / 3 };
  }

  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.36, 0.66, 0.31, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!shape) return;
    const { centre, radius } = shape.shapes[state.name];
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.useProgram(made);
    const view = viewOf(centre, radius * 2.7, state.across, state.up, canvas.width / canvas.height);
    gl.uniformMatrix4fv(gl.getUniformLocation(made, 'view'), false, view);
    gl.uniform1i(gl.getUniformLocation(made, 'grey'), state.grey ? 1 : 0);
    gl.bindTexture(gl.TEXTURE_2D, palette);
    gl.bindVertexArray(buffers.array);
    gl.drawElements(gl.TRIANGLES, buffers.used, gl.UNSIGNED_SHORT, 0);
  }

  let held = null;
  canvas.addEventListener('pointerdown', (e) => {
    held = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', () => (held = null));
  canvas.addEventListener('pointermove', (e) => {
    if (!held) return;
    state.across -= (e.clientX - held[0]) / 120;
    state.up = Math.max(-0.2, Math.min(1.5, state.up + (e.clientY - held[1]) / 160));
    held = [e.clientX, e.clientY];
    draw();
  });

  return {
    state,
    /** Takes the shapes of one file (`fetchShapes`); returns their names. */
    load({ head, data: bytes }) {
      shape = head;
      data = bytes;
      return Object.keys(shape.shapes);
    },
    set(changes) {
      Object.assign(state, changes);
      upload();
      choose(changes.name ?? state.name, changes.size ?? state.size);
      draw();
      return buffers.triangles;
    },
  };
}
