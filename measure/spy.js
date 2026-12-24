/**
 * Watches the drawing calls of the sketch, so that one step of a picture can be done twice or four times over, and the sprites can be drawn with
 * one depth for each picture in place of one for each pixel. The sketch itself is not changed.
 */
/** The programs of draw.js, in the order in which it makes them. */
const NAMES = ['sprite', 'deck', 'lean', 'cast', 'glow', 'dot', 'track', 'land', 'show'];

/** To which step a drawing belongs. The track is drawn twice: flat for its shadow, before the land, and as itself after it. */
export function stepOf(name, afterLand) {
  if (name === 'lean' || name === 'cast') return 'shadows';
  if (name === 'glow') return 'lamps';
  if (name === 'land' || name === 'deck') return 'land';
  if (name === 'sprite' || name === 'dot') return 'sprites';
  if (name === 'track') return afterLand ? 'sprites' : 'shadows';
  return name === 'show' ? 'enlarge' : null;
}

/** The sprite program with one depth for each picture: the depth moves from the pixel shader to the corners. */
export function onePictureDepth(vertex, fragment) {
  const v = vertex.replace('gl_Position = clip(p, 0.0);', 'gl_Position = clip(p, vS);');
  const f = fragment.replace(/gl_FragDepth = [^;]*;/, '');
  if (v === vertex || f === fragment) throw new Error('the sprite shader of the sketch changed');
  return [v, f];
}

export function spy(gl) {
  const kinds = new Map(), sources = new Map(), texts = new Map(), programs = {};
  const own = (name) => gl[name].bind(gl);
  const real = {
    createProgram: own('createProgram'), shaderSource: own('shaderSource'), attachShader: own('attachShader'), useProgram: own('useProgram'),
    drawArrays: own('drawArrays'), drawArraysInstanced: own('drawArraysInstanced'),
  };
  let made = 0, learning = true, current = null, afterLand = false, variant = null, flat = false, layer = null, around = false;
  let world = null; // the framebuffer of the park's picture, seen when the land is drawn into it
  let shade = null; // that of its shadows, seen when a shadow is drawn into it; at night there is none
  const state = { step: null, times: 1, repeated: 0 };
  gl.createProgram = () => {
    const program = real.createProgram();
    if (learning) {
      kinds.set(program, NAMES[made]);
      programs[NAMES[made++]] = program;
    }
    return program;
  };
  gl.shaderSource = (shader, text) => {
    texts.set(shader, text);
    real.shaderSource(shader, text);
  };
  gl.attachShader = (program, shader) => {
    sources.set(program, [...(sources.get(program) ?? []), texts.get(shader)]);
    real.attachShader(program, shader);
  };
  gl.useProgram = (program) => {
    current = kinds.get(program) ?? null;
    if (current === 'land') afterLand = true;
    if (current === 'show') afterLand = false;
    real.useProgram(program);
  };

  /** Gives the second sprite program the values that the first one has at this moment. */
  function copyValues(from, to) {
    for (let i = 0; i < gl.getProgramParameter(from, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(from, i);
      const value = gl.getUniform(from, gl.getUniformLocation(from, name));
      const at = gl.getUniformLocation(to, name);
      if (type === gl.FLOAT) gl.uniform1f(at, value);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, value);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, value);
      else gl.uniform1i(at, value);
    }
  }

  const draw = (name, args) => {
    const swap = flat && current === 'sprite';
    if (swap) {
      real.useProgram(variant);
      copyValues(programs.sprite, variant);
    }
    real[name](...args);
    if (state.times > 1 && state.step === stepOf(current, afterLand)) {
      // Again with MAX blending: the picture stays the same, and a chip that skips hidden pixels has to do every one of them.
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      for (let i = 1; i < state.times; i++) real[name](...args);
      state.repeated++;
      gl.blendEquation(gl.FUNC_ADD);
      if (current !== 'glow') gl.disable(gl.BLEND);
    }
    if (swap) real.useProgram(programs.sprite);
  };
  /** The sketch's way from a tile to the picture: the start of its sprite program. */
  const placeOf = () => {
    const [vertex] = sources.get(programs.sprite);
    return vertex.slice(0, vertex.indexOf('layout(location=0)'));
  };
  const wrap = (name) => (...args) => {
    if (!around || current !== 'show') {
      if (around && current === 'lean') shade = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      if (around && current === 'land') {
        world = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        // Once the shadows are drawn and before the land reads them: a layer may add its own.
        layer.before?.({ land: programs.land, shade, place: placeOf() });
        shade = null;
      }
      return draw(name, args);
    }
    // A layer does its own drawings first and then asks for this one.
    const drawIt = () => {
      current = 'show';
      draw(name, args);
    };
    const source = sources.get(programs.show);
    around = false;
    layer.draw({ drawIt, show: programs.show, sprite: programs.sprite, source, place: placeOf(), world, copyValues });
    around = true;
  };
  gl.drawArrays = wrap('drawArrays');
  gl.drawArraysInstanced = wrap('drawArraysInstanced');

  return {
    state,
    /** Called once the sketch has made its programs: what comes later (the ride) is left alone. */
    ready() {
      learning = false;
      if (made !== NAMES.length) throw new Error(`the sketch makes ${made} programs, expected ${NAMES.length}`);
    },
    /** Lays something (halo.js, live.js) over every picture from now on, before it is enlarged; null takes it away. */
    lay(what) {
      layer = what;
      around = !!what;
    },
    /** true: sprites with one depth for each picture. */
    pictureDepth(on) {
      if (on && !variant) {
        const [v, f] = onePictureDepth(...sources.get(programs.sprite));
        variant = real.createProgram();
        for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
          const shader = gl.createShader(type);
          real.shaderSource(shader, text);
          gl.compileShader(shader);
          real.attachShader(variant, shader);
        }
        gl.linkProgram(variant);
        if (!gl.getProgramParameter(variant, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(variant));
      }
      flat = on;
    },
  };
}
