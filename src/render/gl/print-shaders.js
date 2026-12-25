/**
 * @file The shaders of what is turned (prints.js, turned-shadows.js): the triangles of a shape into samples as the live
 * drawing does, with a mark for what lies flat on the ground; a copy onto a page with the ink of the bake
 * (tools/bake/picture.mjs); and its shadow laid flat. The floor of a ride is a picture of its own, as when it is baked,
 * and throws no shadow.
 */
import { HEIGHT_PX } from '../../shared/iso.js';
import { LEFT_OUT } from '../../shared/shape.js';
import { CORNER, PLACE } from './glsl.js';
import { CORNER_OF_PART, TRIANGLES_COLOUR } from './live-shaders.js';

/** What lies lower than this, in tiles, and looks up is floor: the platforms of the rides are up to 0.16 high. */
const FLOOR_HIGH = 0.22;
/** The marks in the fourth number of a sample. */
export const FLOOR = 1;
export const STANDING = 2;

/** A point of what moves on a stall is put off the picture: the park draws that itself, live or not at all. */
const TRIANGLES = `${CORNER_OF_PART} uniform vec2 uSize; flat out ivec2 vNumber; out vec3 vNormal; out float vDepth; out float vHigh;
void main(){
  ivec4 a, b; vec3 w; vec4 X, Y, Z; ivec2 q; corner(a, b, w, X, Y, Z, q);
  if (partByte == ${LEFT_OUT}) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 O = texelFetch(uPose, q + ivec2(3, 0), 0); vec3 n = vec3(b.xyz);
  vNormal = vec3(dot(X.xyz, n), dot(Y.xyz, n), dot(Z.xyz, n)); vNumber = ivec2(a.w, b.w + 2);
  vDepth = (w.x + w.z) / 16.0 + 0.5; vHigh = w.y;
  vec2 s = O.xy + vec2((w.x - w.z) * 32.0, (w.x + w.z) * 16.0 - w.y * ${HEIGHT_PX}) * O.z;
  gl_Position = vec4(s / uSize * 2.0 - 1.0, -((w.x + w.z) * 0.6124 + w.y * 0.5) / 24.0, 1.0); }`;

/** As the live drawing, and in the fourth number whether it is floor. */
const trianglesColour = TRIANGLES_COLOUR
  .replace('out vec4 o;', 'in float vHigh; out vec4 o;')
  .replace('float(vNumber.y >> 1) / 255.0',
    `(vHigh < ${FLOOR_HIGH} && normalize(vNormal).y > 0.7 ? ${FLOOR}.0 : ${STANDING}.0) / 255.0`);

/** `uCell`: the piece of the small picture, from its corner; `uTo`: its place on the page and the size of the page. */
const COPY = `${CORNER} uniform vec4 uCell, uTo; out vec2 vUv;
void main(){ vec2 c = corner(); vUv = uCell.xy + c * uCell.zw; gl_Position = vec4((uTo.xy + c * uCell.zw) / uTo.zw * 2.0 - 1.0, 0.0, 1.0); }`;

/**
 * `uWant`: 0 all of it, else only what has this mark. A line of one pixel round it, and a softer one inside where something
 * lies over another by more than `uStep` in depth, not on a floor.
 */
const copyColour = `uniform sampler2D uSmall, uInk; uniform vec4 uCell; uniform float uStep; uniform int uWant; in vec2 vUv; out vec4 o;
vec4 at(ivec2 q){ vec2 p = vec2(q) - uCell.xy;
  if (p.x < 0.0 || p.y < 0.0 || p.x >= uCell.z || p.y >= uCell.w) return vec4(0.0);
  vec4 c = texelFetch(uSmall, q, 0);
  return uWant == 0 || int(c.a * 255.0 + 0.5) == uWant ? c : vec4(0.0); }
vec4 lineAt(float number){ return texelFetch(uInk, ivec2(int(number * 255.0 + 0.5), 0), 0); }
void main(){
  ivec2 q = ivec2(floor(vUv)); vec4 c = at(q);
  if (uStep > 0.0) {
    vec4 a[4] = vec4[4](at(q + ivec2(0, 1)), at(q + ivec2(1, 0)), at(q - ivec2(1, 0)), at(q - ivec2(0, 1)));
    if (c.a == 0.0) { for (int i = 0; i < 4; i++) if (a[i].a > 0.0) { c = vec4(lineAt(a[i].r).r, 1.0 / 255.0, a[i].b, 1.0); break; } }
    else if (uWant != ${FLOOR}) for (int i = 0; i < 4; i++)
      if (a[i].a > 0.0 && (a[i].b - c.b) * 255.0 > uStep) { c = vec4(lineAt(c.r).g, 1.0 / 255.0, c.b, 1.0); break; }
  }
  if (c.a == 0.0) discard;
  o = vec4(c.rgb, 1.0); }`;

/**
 * As the shadow of the live drawing, but what lies flat on the ground throws none: a floor would shade itself. A triangle
 * of which all three corners are floor is left out.
 */
const SHADOW = `${PLACE} ${CORNER_OF_PART} uniform vec2 uFall; out float vFloor;
void main(){
  ivec4 a, b; vec3 w; vec4 X, Y, Z; ivec2 q; corner(a, b, w, X, Y, Z, q);
  vec3 n = vec3(b.xyz);
  vFloor = w.y < ${FLOOR_HIGH} && dot(Y.xyz, n) > 0.7 * length(n) ? 1.0 : 0.0;
  vec2 g = texelFetch(uPose, q + ivec2(4, 0), 0).yz + w.xz + w.y * uFall;
  gl_Position = clip(vec2((g.x - g.y) * 32.0, (g.x + g.y) * 16.0) * uScale - uCam.xy, 0.0); }`;

const shadowColour = 'in float vFloor; out vec4 o; void main(){ if (vFloor > 0.99) discard; o = vec4(1.0); }';

export const PRINT_PROGRAMS = {
  turnedShadow: [SHADOW, shadowColour],
  printTriangles: [TRIANGLES, trianglesColour],
  printCopy: [COPY, copyColour],
};
