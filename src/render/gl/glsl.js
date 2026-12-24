/** @file Pieces of shader that several programs share. */
import { HEIGHT_PX } from '../../shared/iso.js';

/** So many pages of pictures can be bound at once; more are drawn in a further drawing. */
export const PAGES = 12;

/**
 * From a place in tiles to a pixel of the drawn picture. `uCam`: the pixel at its top left, then its size.
 * `uScale`: 1, a half or a quarter of the large size. The depth of `clip` runs over the whole island.
 */
export const PLACE = `
uniform vec4 uCam; uniform float uScale; uniform vec2 uTurn4;
/** The park as it is seen when the view was turned: about the middle of the island, uTurn4 is the cosine and the sine. */
vec3 seen(vec3 w){ vec2 d = w.xz - 32.0; return vec3(32.0 + uTurn4.x * d.x - uTurn4.y * d.y, w.y, 32.0 + uTurn4.y * d.x + uTurn4.x * d.y); }
vec2 onScreen(vec3 w0){ vec3 w = seen(w0); return floor(vec2((w.x - w.z) * 32.0, (w.x + w.z) * 16.0 - w.y * ${HEIGHT_PX}) * uScale + 0.5) - uCam.xy; }
vec4 clip(vec2 p, float near){ return vec4(p.x / uCam.z * 2.0 - 1.0, 1.0 - p.y / uCam.w * 2.0, 1.0 - 2.0 * (near + 8.0) / 150.0, 1.0); }`;

/** The corner of a little picture, from 0 to 1, for a strip of two triangles. */
export const CORNER = 'vec2 corner(){ return vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); }';

/** One triangle over everything. */
export const FULL = 'void main(){ gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }';

/** The sun in three steps on a face: `n` points up with y. Used for what has a direction of its own, such as a track. */
export const SUN = `
uniform vec3 uSky, uSun, uDir;
vec3 sunlit(vec3 c, vec3 n, float shade){ float d = dot(n, uDir); float k = d > 0.62 ? 1.0 : d > 0.22 ? 0.62 : 0.12;
  return c * (uSky * (0.86 + 0.14 * n.y) + uSun * k * shade); }`;

/** The same from the table that is made for each frame (light-table.js): `code` as a picture holds it, 1 is up.
 * `lightRow` is 2 for a picture that is drawn the other way round. */
export const TABLE = `
uniform sampler2D uLight; int lightRow = 0;
vec3 lit(vec3 c, int code, float shade){ vec3 open = texelFetch(uLight, ivec2(code, lightRow), 0).rgb;
  return c * 2.0 * mix(texelFetch(uLight, ivec2(code, lightRow + 1), 0).rgb, open, shade); }`;

/**
 * Snow on a row of colours (the alpha of the row, rows.js): kind 2, what grows, has it on whatever looks up enough,
 * ragged by `grain`. Kind 1, what is built, has it only along the top of its outline (sprite-shaders.js), so that a
 * floor under a roof stays as it is.
 */
export const SNOW = `
vec3 snowed(vec3 c, float kind, int code, float grain){ if (int(kind * 255.0 + 0.5) != 2 || code == 0) return c;
  float up = texelFetch(uLight, ivec2(code, 0), 0).a;
  return up > 0.5 + 0.38 * grain ? vec3(0.95, 0.97, 1.0) : c; }`;

/** Reads a pixel of page `i`. A sampler may only be picked by a fixed number, so it is found by halving. */
export function pageReader(name, count = PAGES) {
  const pick = (from, to) => {
    if (to - from === 1) return `return texelFetch(${name}[${from}], q, 0);`;
    const mid = (from + to) >> 1;
    return `if (i < ${mid}) { ${pick(from, mid)} } else { ${pick(mid, to)} }`;
  };
  return `uniform sampler2D ${name}[${count}];\nvec4 page_${name}(int i, ivec2 q){ ${pick(0, count)} }`;
}

/** The six numbers of a cut from a table: `at` is its first of two texels. */
export const CUT = `
void cutAt(sampler2D table, int at, out vec4 r, out vec4 a){
  r = texelFetch(table, ivec2(at & 1023, at >> 10), 0); a = texelFetch(table, ivec2((at + 1) & 1023, (at + 1) >> 10), 0); }`;
