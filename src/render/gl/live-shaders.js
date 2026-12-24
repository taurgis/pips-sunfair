/**
 * @file The shaders of what moves live (docs/reference/live/): all triangles of all rides into a small picture of 2 by 2
 * samples a pixel that holds the same three numbers as a baked picture and the number of the part; four samples become one
 * pixel; and each ride is put into the park as one picture, with its ink line made here. Its shadow is its triangles laid
 * flat on the ground, away from the sun.
 */
import { HEIGHT_PX } from '../../shared/iso.js';
import { CORNER, FULL, PLACE, SNOW, TABLE } from './glsl.js';
import { BLOCK, CORNERS_WIDE, POINTS_WIDE } from './shapes.js';
import { HOW } from './sprite-shaders.js';

/** Texels that the pose of one part takes: three rows of a matrix, its place in the small picture, its row of paint. */
export const POSE = 5;
export const POSE_WIDTH = POSE * 128;

const UINT = 'precision highp usampler2D;';

/**
 * An instance is one block of triangles of one part: the block, the pose and where the points of its shape begin. Finds the
 * corner: its place and colour `a`, its normal and whether it is a lamp `b` (unpacked from the 12 bytes of the file), and
 * where it is from the middle of the ride, `w`, with the three rows of the part's matrix and the texel `q` of its pose.
 */
const CORNER_OF_PART = `${UINT} layout(location=0) in vec3 aBlock; uniform usampler2D uPoints, uCorners; uniform sampler2D uPose;
void corner(out ivec4 a, out ivec4 b, out vec3 w, out vec4 X, out vec4 Y, out vec4 Z, out ivec2 q){
  int k = int(aBlock.y) * ${POSE}; q = ivec2(k % ${POSE_WIDTH}, k / ${POSE_WIDTH});
  X = texelFetch(uPose, q, 0); Y = texelFetch(uPose, q + ivec2(1, 0), 0); Z = texelFetch(uPose, q + ivec2(2, 0), 0);
  /* The other way round a triangle would show its back: two of its corners change places, never the last, whose colour counts. */
  int v = gl_VertexID; if (dot(X.xyz, cross(Y.xyz, Z.xyz)) < 0.0 && v % 3 < 2) v += 1 - 2 * (v % 3);
  int t = int(aBlock.x) * ${BLOCK * 3} + v;
  int n = int(aBlock.z) + int(texelFetch(uCorners, ivec2(t % ${CORNERS_WIDE}, t / ${CORNERS_WIDE}), 0).r);
  uvec4 d = texelFetch(uPoints, ivec2(n % ${POINTS_WIDE}, n / ${POINTS_WIDE}), 0);
  a = ivec4(int(d.r << 16) >> 16, int(d.r) >> 16, int(d.g << 16) >> 16, int(d.g >> 24));
  b = ivec4(int(d.b << 24) >> 24, int(d.b << 16) >> 24, int(d.b << 8) >> 24, int(d.b >> 24));
  vec4 p = vec4(vec3(a.xyz) / 2000.0, 1.0); w = vec3(dot(X, p), dot(Y, p), dot(Z, p)); }`;

const TRIANGLES = `${CORNER_OF_PART} uniform vec2 uSize; flat out ivec2 vNumber; out vec3 vNormal; out float vDepth;
void main(){
  ivec4 a, b; vec3 w; vec4 X, Y, Z; ivec2 q; corner(a, b, w, X, Y, Z, q);
  vec4 O = texelFetch(uPose, q + ivec2(3, 0), 0); vec3 n = vec3(b.xyz);
  vNormal = vec3(dot(X.xyz, n), dot(Y.xyz, n), dot(Z.xyz, n)); vNumber = ivec2(a.w, b.w + (int(O.w) + 1) * 2);
  vDepth = (w.x + w.z) / 16.0 + 0.5;
  vec2 s = O.xy + vec2((w.x - w.z) * 32.0, (w.x + w.z) * 16.0 - w.y * ${HEIGHT_PX}) * O.z;
  gl_Position = vec4(s / uSize * 2.0 - 1.0, -((w.x + w.z) * 0.6124 + w.y * 0.5) / 24.0, 1.0); }`;

/** Colour number, light code, depth and part, as a baked picture holds them. */
const trianglesColour = `uniform sampler2D uCode; flat in ivec2 vNumber; in vec3 vNormal; in float vDepth; out vec4 o;
void main(){
  vec3 n = vNormal / (abs(vNormal.x) + abs(vNormal.y) + abs(vNormal.z)); vec2 e = n.xz;
  if (n.y < 0.0) e = (1.0 - abs(n.zx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.z < 0.0 ? -1.0 : 1.0);
  float code = (vNumber.y & 1) != 0 ? 0.0 : texelFetch(uCode, ivec2(clamp((e * 0.5 + 0.5) * 64.0, 0.0, 63.0)), 0).r;
  o = vec4(float(vNumber.x) / 255.0, code, vDepth, float(vNumber.y >> 1) / 255.0); }`;

/** Four samples become one pixel: the colour that most have, the dark of eyes counts three times, empty under two. */
const resolveColour = `uniform sampler2D uBig; uniform int uEye; out vec4 o;
void main(){
  ivec2 q = ivec2(gl_FragCoord.xy) * 2; vec4 s[4]; int n = 0; float z = 0.0;
  for (int i = 0; i < 4; i++) { vec4 c = texelFetch(uBig, q + ivec2(i & 1, i >> 1), 0); if (c.a > 0.0) { s[n] = c; n++; z += c.b; } }
  if (n < 2) { o = vec4(0.0); return; }
  int best = 0; int most = 0;
  for (int i = 0; i < n; i++) {
    int m = 0;
    for (int j = 0; j < n; j++) if (s[j].r == s[i].r) m += int(s[j].r * 255.0 + 0.5) == uEye ? 3 : 1;
    if (m > most) { most = m; best = i; }
  }
  o = vec4(s[best].rg, z / float(n), s[best].a); }`;

/**
 * One ride into the park. `aCell`: its piece of the small picture. `aAt`: where its middle stands in the drawn picture,
 * how near it is and how it is drawn. `aFrom`: its middle inside the small picture, and the first of its poses.
 */
const PICTURE = `${PLACE} ${CORNER} layout(location=0) in vec4 aCell; layout(location=1) in vec4 aAt; layout(location=2) in vec3 aFrom;
uniform sampler2D uShade;
out vec2 vUv; flat out vec4 vCell; flat out float vNear; flat out int vHow; flat out int vFirst; flat out float vShade;
void main(){
  vec2 c = corner(); vUv = aCell.xy + c * aCell.zw; vCell = aCell; vNear = aAt.z; vHow = int(aAt.w); vFirst = int(aFrom.z);
  vec2 foot = aAt.xy - uCam.xy;
  vShade = (vHow & ${HOW.shaded}) != 0
    ? 1.0 - texelFetch(uShade, ivec2(clamp(vec2(foot.x, uCam.w - 1.0 - foot.y - 7.0 * uScale), vec2(0.0), uCam.zw - 1.0)), 0).r : 1.0;
  gl_Position = clip(foot - (aFrom.xy - aCell.xy) + c * aCell.zw, 0.0); }`;

/**
 * The ink: round the ride where the pixel is empty; where two parts meet, on the one behind; and a softer line where the
 * depth jumps. `uStep`: that jump, in steps of the depth; 0 draws no ink, as at the smallest size.
 */
const pictureColour = `${TABLE} uniform sampler2D uSmall, uPose, uPalette, uInk; uniform float uNight, uStep;
in vec2 vUv; flat in vec4 vCell; flat in float vNear; flat in int vHow; flat in int vFirst; flat in float vShade; out vec4 o;
vec4 at(ivec2 q){ vec2 p = vec2(q) - vCell.xy;
  return p.x < 0.0 || p.y < 0.0 || p.x >= vCell.z || p.y >= vCell.w ? vec4(0.0) : texelFetch(uSmall, q, 0); }
int numberOf(float v){ return int(v * 255.0 + 0.5); }
/** Row of paint, place of the ride, and the piece that the part with this number belongs to. */
vec4 about(float part){ int k = (vFirst + numberOf(part) - 1) * ${POSE} + 4;
  return texelFetch(uPose, ivec2(k % ${POSE_WIDTH}, k / ${POSE_WIDTH}), 0); }
vec4 lineAt(int number){ return texelFetch(uInk, ivec2(number, 0), 0); }
${SNOW}
void main(){
  ivec2 q = ivec2(floor(vUv)); vec4 c = at(q); bool inked = false;
  if (uStep > 0.0) {
    vec4 a[4] = vec4[4](at(q + ivec2(0, 1)), at(q + ivec2(1, 0)), at(q - ivec2(1, 0)), at(q - ivec2(0, 1)));
    if (c.a == 0.0) {
      for (int i = 0; i < 4; i++) if (a[i].a > 0.0) { c = vec4(lineAt(numberOf(a[i].r)).r, 1.0 / 255.0, a[i].b, a[i].a); inked = true; break; }
    } else {
      for (int i = 0; i < 4; i++) {
        if (a[i].a == 0.0) continue;
        float deeper = (a[i].b - c.b) * 255.0;
        if (a[i].a != c.a && (deeper > 1.5 || (deeper > -1.5 && a[i].a > c.a)) && about(a[i].a).w != about(c.a).w) {
          c = vec4(lineAt(numberOf(a[i].r)).r, 1.0 / 255.0, c.b, c.a); inked = true; break; }
        if (deeper > uStep) { c = vec4(lineAt(numberOf(c.r)).g, 1.0 / 255.0, c.b, c.a); inked = true; break; }
      }
    }
  }
  if (c.a == 0.0 || ((vHow & ${HOW.sheer}) != 0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0)) discard;
  gl_FragDepth = 1.0 - (vNear + (c.b - 0.5) * 16.0 + 8.0) / 150.0;
  int row = int(about(c.a).x + 0.5);
  vec4 wears = texelFetch(uPalette, ivec2(numberOf(c.r), row), 0); int code = numberOf(c.g);
  /* Without grain: what moves would otherwise sparkle. */
  vec3 colour = inked ? wears.rgb : snowed(wears.rgb, wears.a, code, 0.5);
  if ((vHow & ${HOW.plain}) != 0) { o = vec4(colour, 1.0); return; }
  if (code == 0 && !inked) {
    o = vec4(mix(lit(colour, 1, vShade), colour * vec3(1.05, 1.0, 0.86), uNight), uNight < 0.3 ? 0.0 : 0.5); return; }
  o = vec4(lit(colour, max(code, 1), vShade), 0.0);
  if ((vHow & ${HOW.picked}) != 0) o.rgb = mix(o.rgb, vec3(1.0, 0.98, 0.8), 0.35); }`;

/** One thing from the small picture onto a page, with its ink, as numbers: what the bake writes (prints.js). */
const PRINT = `${CORNER} uniform vec4 uCell, uTo; out vec2 vUv;
void main(){ vec2 c = corner(); vUv = uCell.xy + c * uCell.zw; gl_Position = vec4((uTo.xy + c * uCell.zw) / uTo.zw * 2.0 - 1.0, 0.0, 1.0); }`;
const printColour = `uniform sampler2D uSmall, uInk; uniform vec4 uCell; uniform float uStep; in vec2 vUv; out vec4 o;
vec4 at(ivec2 q){ vec2 p = vec2(q) - uCell.xy;
  return p.x < 0.0 || p.y < 0.0 || p.x >= uCell.z || p.y >= uCell.w ? vec4(0.0) : texelFetch(uSmall, q, 0); }
vec4 lineAt(float number){ return texelFetch(uInk, ivec2(int(number * 255.0 + 0.5), 0), 0); }
void main(){
  ivec2 q = ivec2(floor(vUv)); vec4 c = at(q);
  if (uStep > 0.0) {
    vec4 a[4] = vec4[4](at(q + ivec2(0, 1)), at(q + ivec2(1, 0)), at(q - ivec2(1, 0)), at(q - ivec2(0, 1)));
    if (c.a == 0.0) { for (int i = 0; i < 4; i++) if (a[i].a > 0.0) { c = vec4(lineAt(a[i].r).r, 1.0 / 255.0, a[i].b, 1.0); break; } }
    else for (int i = 0; i < 4; i++) if (a[i].a > 0.0 && (a[i].b - c.b) * 255.0 > uStep) { c = vec4(lineAt(c.r).g, 1.0 / 255.0, c.b, 1.0); break; }
  }
  if (c.a == 0.0) discard;
  o = vec4(c.rgb, 1.0); }`;

/** Laid flat: a point throws its shadow `uFall` tiles along x and y for each tile of its height. */
const SHADOW = `${PLACE} ${CORNER_OF_PART} uniform vec2 uFall;
void main(){
  ivec4 a, b; vec3 w; vec4 X, Y, Z; ivec2 q; corner(a, b, w, X, Y, Z, q);
  vec4 ride = texelFetch(uPose, q + ivec2(4, 0), 0);
  vec2 g = ride.yz + w.xz + w.y * uFall;
  gl_Position = clip(vec2((g.x - g.y) * 32.0, (g.x + g.y) * 16.0) * uScale - uCam.xy, 0.0); }`;

const shadowColour = 'out vec4 o; void main(){ o = vec4(1.0); }';

export const LIVE_PROGRAMS = {
  liveShadow: [SHADOW, shadowColour],
  liveTriangles: [TRIANGLES, trianglesColour],
  liveResolve: [FULL, resolveColour],
  livePicture: [PICTURE, pictureColour],
  print: [PRINT, printColour],
};
