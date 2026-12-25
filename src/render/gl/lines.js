/**
 * @file Triangles that are not pictures: a coaster's track, the lights on a wheel. Kept under a name, turned without being
 * sent again. A name that begins with `ghost` is drawn half away, one with `veil` colours the ground and lets it shine through.
 * And the sparks: little squares given for one frame.
 */

/** Numbers for one corner: place (3), offset that grows far out (3), colour (3), direction (3). */
const CORNER_SIZE = 12;
/** Numbers for one spark: x, height, y, size, red, green, blue, how much. */
const SPARK = 8;

const STILL = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** A turn of `angle` about a line along `axis`, as a matrix by columns. */
function turnOf(axis, angle) {
  const length = Math.hypot(axis[0], axis[1], axis[2]) || 1;
  const [x, y, z] = axis.map((v) => v / length);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    t * x * x + c, t * x * y + s * z, t * x * z - s * y,
    t * x * y - s * z, t * y * y + c, t * y * z + s * x,
    t * x * z + s * y, t * y * z - s * x, t * z * z + c,
  ];
}

/** @param {WebGL2RenderingContext} gl */
function createBuffer(gl, stride, attributes, divisor) {
  const buffer = gl.createBuffer();
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [location, size, offset] of attributes) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(location, divisor);
  }
  gl.bindVertexArray(null);
  return { buffer, array };
}

/** @param {WebGL2RenderingContext} gl */
export function createLines(gl) {
  /** name → { data, buffer, array, corners, about, turn, much } */
  const kept = new Map();

  function send(entry) {
    Object.assign(entry, createBuffer(gl, CORNER_SIZE, [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 3, 9]], 0));
    gl.bindBuffer(gl.ARRAY_BUFFER, entry.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, entry.data, gl.STATIC_DRAW);
  }

  function free(name) {
    const entry = kept.get(name);
    if (!entry) return;
    gl.deleteBuffer(entry.buffer);
    gl.deleteVertexArray(entry.array);
    kept.delete(name);
  }

  return {
    kept,
    /** @param {string} name @param {Float32Array|null} triangles */
    set(name, triangles) {
      const before = kept.get(name);
      free(name);
      if (!triangles?.length) return;
      const entry = {
        data: triangles, corners: triangles.length / CORNER_SIZE,
        about: before?.about ?? [0, 0, 0], turn: before?.turn ?? STILL, much: before?.much ?? 0.6,
      };
      send(entry);
      kept.set(name, entry);
    },
    turn(name, about, axis, angle) {
      const entry = kept.get(name);
      if (!entry) return;
      entry.about = about;
      entry.turn = turnOf(axis, angle);
    },
    veil(name, much) {
      const entry = kept.get(name);
      if (entry) entry.much = much;
    },
    restore() {
      for (const entry of kept.values()) send(entry);
    },
    get bytes() {
      let total = 0;
      for (const entry of kept.values()) total += entry.data.byteLength;
      return total;
    },
    free() {
      for (const name of [...kept.keys()]) free(name);
    },
  };
}

/** @param {WebGL2RenderingContext} gl */
export function createSparks(gl) {
  let parts = null;
  let room = 0;
  const make = () => {
    parts = createBuffer(gl, SPARK, [[0, 4, 0], [1, 4, 4]], 1);
    room = 0;
  };
  make();
  return {
    /** Draws them now. @param {Float32Array} sparks @returns {number} drawings */
    draw(sparks) {
      const count = Math.floor(sparks.length / SPARK);
      if (!count) return 0;
      gl.bindVertexArray(parts.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, parts.buffer);
      if (count > room) {
        room = count;
        gl.bufferData(gl.ARRAY_BUFFER, count * SPARK * 4, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparks, 0, count * SPARK);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      return 1;
    },
    restore: make,
    free() {
      gl.deleteBuffer(parts.buffer);
      gl.deleteVertexArray(parts.array);
    },
  };
}
