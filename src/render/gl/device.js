/** @file Small helpers round WebGL2: programs, pictures on the graphics chip, and pictures that are drawn into. */

/** The first lines of every shader. */
const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n';

/**
 * A program, with the places of its uniforms by name. Throws with the compiler's words.
 * @param {WebGL2RenderingContext} gl @param {string} name @param {string} vertex @param {string} fragment
 */
export function createProgram(gl, name, vertex, fragment) {
  return finishProgram(gl, name, beginProgram(gl, vertex, fragment));
}

/**
 * The first half of `createProgram`: asks for the program. Where the browser compiles beside the page
 * (KHR_parallel_shader_compile), this waits for nothing, and `finishProgram` waits for nothing once it is done.
 * @param {WebGL2RenderingContext} gl @param {string} vertex @param {string} fragment
 */
export function beginProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, text]) => {
    const shader = gl.createShader(Number(type));
    gl.shaderSource(shader, HEAD + text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  return { program, shaders };
}

/**
 * Safari now and then refuses a sound shader when it links it (IM5, as the engine does for the other Pip games). So it
 * gets one more try, with a comment at the end: other text and nothing else, so that nothing remembered of the first
 * try is used again. The words of a refusal are those of the second try.
 * @param {WebGL2RenderingContext} gl @param {WebGLProgram} program @param {WebGLShader[]} shaders
 */
function linkAgain(gl, program, shaders) {
  for (const shader of shaders) {
    gl.shaderSource(shader, `${gl.getShaderSource(shader)}\n// again\n`);
    gl.compileShader(shader);
  }
  gl.linkProgram(program);
  return Boolean(gl.getProgramParameter(program, gl.LINK_STATUS));
}

/** @param {WebGL2RenderingContext} gl @param {string} name @param {ReturnType<typeof beginProgram>} begun */
export function finishProgram(gl, name, { program, shaders }) {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    if (linkAgain(gl, program, shaders)) console.warn(`Shader ${name} was refused once and linked on the second try.`);
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const why = shaders.map((shader) => gl.getShaderInfoLog(shader)).join(' ') + gl.getProgramInfoLog(program);
    throw new Error(`shader ${name}: ${why}`);
  }
  shaders.forEach((shader) => gl.deleteShader(shader));
  /** @type {Record<string, WebGLUniformLocation>} */
  const u = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0;
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    const key = info.name.replace('[0]', '');
    u[key] = gl.getUniformLocation(program, info.name);
  }
  return { program, u };
}

/**
 * A picture on the graphics chip, read pixel by pixel unless it is `smooth`. It stays bound on unit 0.
 * @param {WebGL2RenderingContext} gl @param {number} width @param {number} height @param {number} format such as gl.RGBA8
 */
export function createTexture(gl, width, height, format, smooth = false) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
  const filter = smooth ? gl.LINEAR : gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

/** Bytes a pixel of the formats used here. RGB takes four on a graphics chip. */
const bytesPerPixel = (gl, format) => (format === gl.R8 ? 1 : format === gl.RG8 ? 2 : format === gl.RGBA32F ? 16 : 4);

/**
 * A picture that is drawn into, with a depth of its own when asked for; `depth` 16 takes half the room.
 * @param {WebGL2RenderingContext} gl @param {number} width @param {number} height
 * @param {{ format?: number, smooth?: boolean, depth?: boolean|16 }} [how]
 */
export function createTarget(gl, width, height, { format = gl.RGBA8, smooth = false, depth = false } = {}) {
  const texture = createTexture(gl, width, height, format, smooth);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  let renderbuffer = null;
  if (depth) {
    renderbuffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, renderbuffer);
    gl.renderbufferStorage(gl.RENDERBUFFER, depth === 16 ? gl.DEPTH_COMPONENT16 : gl.DEPTH_COMPONENT24, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, renderbuffer);
  }
  return {
    texture, frame, width, height,
    bytes: width * height * (bytesPerPixel(gl, format) + (depth === 16 ? 2 : depth ? 4 : 0)),
    free() {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(frame);
      if (renderbuffer) gl.deleteRenderbuffer(renderbuffer);
    },
  };
}

/**
 * Binds pictures to units, and says nothing twice: what a unit holds since `forget`, and the unit a program was told. Call
 * `forget` whenever somebody else may have bound a picture.
 * @param {WebGL2RenderingContext} gl
 */
export function createBinder(gl) {
  const held = [];
  const said = new WeakMap();
  /** @param {number} unit @param {WebGLTexture} texture */
  const bind = (unit, texture) => {
    if (held[unit] === texture) return;
    held[unit] = texture;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  };
  return {
    bind,
    /** Binds, and tells the program in use which unit. */
    bindTo(location, unit, texture) {
      if (!location) return;
      bind(unit, texture);
      if (said.get(location) === unit) return;
      said.set(location, unit);
      gl.uniform1i(location, unit);
    },
    forget() {
      held.length = 0;
    },
  };
}
