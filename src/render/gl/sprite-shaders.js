/**
 * @file The shaders of the little pictures: standing ones with a depth for each pixel, floors, shadows leaned over and
 * shadows that were baked. An instance is (x, height, y, front) and (number of the picture, how, row of paint).
 */
import { CORNER, CUT, PAGES, PLACE, SNOW, TABLE, pageReader } from './glsl.js';

/** Bits of `how` (contracts/picture.js, `How`), and two that the painter adds itself. */
/** The row of paint of the clouds (render/land/mist.js). */
const CLOUD_ROW = 250;
export const HOW = { shaded: 1, picked: 2, plain: 4, noShadow: 8, sheer: 16, casts: 32, lantern: 64, sways: 128, mirror: 256, built: 512 };

const INPUT = `layout(location=0) in vec4 aPos; layout(location=1) in vec3 aId;`;
const NOWHERE = 'gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return;';

/** Drawn the other way round the anchor lies as far from the other side, and `u` runs back. */
const TURNED = `
  bool round = (int(aId.y) & ${HOW.mirror}) != 0; if (round) a.x = r.z - a.x;
  vec2 c = corner(); vec2 u = r.xy + vec2(round ? 1.0 - c.x : c.x, c.y) * r.zw;`;

/** Finds the cut of an instance. Pictures of another group of pages, and pictures that are not loaded, are left out. */
const FIND = `
  vec4 r, a; cutAt(uRect, int(aId.x) * 6 + uLv * 2, r, a); int page = int(a.z) - uGroup * ${PAGES};
  if (r.z == 0.0 || page < 0 || page >= ${PAGES}) { ${NOWHERE} } ${TURNED}`;

/** What sways leans over by so much of its height at most, in the wind; rows below its foot stay. */
const SWAY = 0.028;

/**
 * How much of the light reaches who stands with their feet at `foot`, a pixel of the drawn picture. It reads the second
 * layer of the shade, where only what stands still and is large lies: a shadow that moves with a step, their own or a
 * neighbour's, would make them flicker. Nine places of a ring, so that a shadow's edge passes them one after another and
 * they fade into it over a few steps.
 */
const UNDER = `const vec2 RING[9] = vec2[9](vec2(0.0), vec2(12.0, 0.0), vec2(8.5, 4.2), vec2(0.0, 6.0), vec2(-8.5, 4.2),
  vec2(-12.0, 0.0), vec2(-8.5, -4.2), vec2(0.0, -6.0), vec2(8.5, -4.2));
float lightUnder(vec2 foot){ float dark = 0.0;
  for (int i = 0; i < 9; i++) { vec2 p = foot + RING[i] * uScale;
    dark += texelFetch(uShade, ivec2(clamp(vec2(p.x, uCam.w - 1.0 - p.y - 7.0 * uScale), vec2(0.0), uCam.zw - 1.0)), 0).g; }
  return 1.0 - dark / 9.0; }`;

const STANDING = `${PLACE} ${CORNER} ${CUT} ${INPUT} uniform sampler2D uRect, uShade; uniform int uLv, uGroup; uniform float uTime;
${UNDER}
out vec2 vUv; out vec2 vMid; flat out int vPage; flat out int vHow; flat out int vRow; flat out float vNear; flat out float vShade; flat out vec2 vCap;
void main(){ ${FIND}
  vec2 foot = onScreen(vec3(aPos.x, 0.0, aPos.z)); vec2 p = onScreen(aPos.xyz) - a.xy + c * r.zw;
  vPage = page; vCap = vec2(r.y, uLv == 0 ? 1.0 : 0.5);
  vUv = u; vMid = c * 2.0 - 1.0; vec3 at_ = seen(aPos.xyz); vNear = at_.x + at_.z + aPos.w; vRow = int(aId.z);
  vHow = int(aId.y) | (vRow == ${CLOUD_ROW} && uTurn4.x < 0.999 ? ${HOW.mirror} : 0);
  vShade = (vHow & ${HOW.shaded}) != 0 ? lightUnder(foot) : 1.0;
  if ((vHow & ${HOW.sways}) != 0) {
    float wind = sin(uTime * 1.7 + aPos.x * 0.7 + aPos.z * 0.5) * 0.7 + sin(uTime * 2.9 + aPos.x * 1.9) * 0.3;
    p.x += wind * ${SWAY} * max(0.0, a.y - c.y * r.w);
  }
  gl_Position = clip(p, 0.0); }`;

const PAINTED = `uniform sampler2D uPalette; uniform float uNight;
in vec2 vUv; flat in int vPage; flat in int vHow; flat in int vRow; out vec4 o;
bool sieved(){ return (vHow & ${HOW.sheer}) != 0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0; }
${SNOW}
/** The same for every pixel of a picture, in cells of three, so that snow on a slope has a ragged edge. */
float grain(){ return fract(sin(dot(floor(vUv / 3.0), vec2(12.9898, 78.233))) * 43758.5453); }`;

/**
 * Alpha says what a pixel is, for the lamps: 0 a lit thing, 0.5 a lamp that shines now, 1 something without light.
 */
const standingColour = `${TABLE} ${pageReader('uPage')} ${PAINTED}
in vec2 vMid; flat in float vNear; flat in float vShade; flat in vec2 vCap;
/** Snow along the top of what is built: this pixel has nothing above it, three to six pixels of the large picture up. */
bool capped(vec4 wears, int code){
  if (int(wears.a * 255.0 + 0.5) != 1 || code == 0 || dot(wears.rgb, vec3(1.0)) < 0.7) return false;
  ivec2 above = ivec2(vUv) - ivec2(0, int((3.0 + floor(grain() * 3.99)) * vCap.y + 0.5));
  return float(above.y) < vCap.x || page_uPage(vPage, above).r == 0.0; }
void main(){
  vec3 t = page_uPage(vPage, ivec2(vUv)).rgb; int number = int(t.r * 255.0 + 0.5);
  if (number == 0 || sieved()) discard;
  if ((vHow & ${HOW.mirror}) != 0) lightRow = 2;
  gl_FragDepth = 1.0 - (vNear + (t.b - 0.5) * 16.0 + 8.0) / 150.0;
  vec4 wears = texelFetch(uPalette, ivec2(number, vRow), 0); int code = int(t.g * 255.0 + 0.5);
  vec3 c = capped(wears, code) ? vec3(0.95, 0.97, 1.0) : snowed(wears.rgb, wears.a, code, grain());
  if ((vHow & ${HOW.plain}) != 0) { o = vec4(c, 1.0); return; }
  if (code == 0) {
    vec3 warm = (vHow & ${HOW.lantern}) != 0 ? max(0.0, 1.0 - length(vMid * vec2(1.25, 1.1))) * vec3(0.32, 0.17, 0.05) : vec3(0.0);
    o = vec4(mix(lit(c, 1, vShade), c * vec3(1.05, 1.0, 0.86) + warm, uNight), uNight < 0.3 ? 0.0 : 0.5); return; }
  o = vec4(lit(c, code, vShade), 0.0);
  if ((vHow & ${HOW.picked}) != 0) o.rgb = mix(o.rgb, vec3(1.0, 0.98, 0.8), 0.35); }`;

const FLOOR = `${PLACE} ${CORNER} ${CUT} ${INPUT} uniform sampler2D uRect; uniform int uLv, uGroup;
out vec2 vUv; flat out int vPage; flat out int vHow; flat out int vRow;
void main(){ ${FIND}
  vUv = u; vPage = page; vHow = int(aId.y); vRow = int(aId.z);
  /* It lies flat, so it turns with the ground. */
  vec2 l = c * r.zw - a.xy; if (uTurn4.x < 0.9999) { vec2 g = vec2(l.y / 32.0 + l.x / 64.0, l.y / 32.0 - l.x / 64.0);
  g = vec2(uTurn4.x * g.x - uTurn4.y * g.y, uTurn4.y * g.x + uTurn4.x * g.y); l = vec2((g.x - g.y) * 32.0, (g.x + g.y) * 16.0); }
  gl_Position = clip(onScreen(aPos.xyz) + l, 0.0); }`;

/** A floor takes the shadow that lies on each of its pixels. */
const floorColour = `${TABLE} ${pageReader('uPage')} ${PAINTED} uniform sampler2D uShade;
void main(){
  vec3 t = page_uPage(vPage, ivec2(vUv)).rgb; int number = int(t.r * 255.0 + 0.5);
  if (number == 0 || sieved()) discard;
  if ((vHow & ${HOW.mirror}) != 0) lightRow = 2;
  vec4 wears = texelFetch(uPalette, ivec2(number, vRow), 0); int code = int(t.g * 255.0 + 0.5);
  vec3 c = snowed(wears.rgb, wears.a, code, grain());
  o = vec4(lit(c, max(code, 1), 1.0 - texelFetch(uShade, ivec2(gl_FragCoord.xy), 0).r), 0.0);
  if ((vHow & ${HOW.picked}) != 0) o.rgb = mix(o.rgb, vec3(1.0, 0.98, 0.8), 0.35); }`;

/** A small thing throws its own picture over, away from the sun. `uLean`: how far a pixel of height goes. */
const LEAN = `${PLACE} ${CORNER} ${CUT} ${INPUT} uniform sampler2D uRect; uniform int uLv, uGroup; uniform vec2 uLean;
out vec2 vUv; flat out int vPage;
void main(){ ${FIND}
  if ((int(aId.y) & ${HOW.noShadow | HOW.casts}) != 0) { ${NOWHERE} }
  vUv = u; vPage = page; vec2 l = c * r.zw - a.xy; float h = max(0.0, -l.y);
  gl_Position = clip(onScreen(vec3(aPos.x, 0.0, aPos.z)) + vec2(l.x, max(0.0, l.y)) + h * uLean, 0.0); }`;

const leanColour = `${pageReader('uPage')} in vec2 vUv; flat in int vPage; out vec4 o;
void main(){ if (page_uPage(vPage, ivec2(vUv)).r == 0.0) discard; o = vec4(1.0); }`;

/** A large thing has its shadow baked for 13 places of the sun, at half the large size. */
const CAST = `${PLACE} ${CORNER} ${CUT} ${INPUT} uniform sampler2D uCast; uniform int uStep, uGroup;
out vec2 vUv; flat out int vPage;
void main(){
  vec4 r, a; cutAt(uCast, (int(aId.x) * 13 + ((int(aId.y) & ${HOW.mirror}) != 0 ? 12 - uStep : uStep)) * 2, r, a); int page = int(a.z) - uGroup * ${PAGES};
  if (r.z == 0.0 || page < 0 || page >= ${PAGES}) { ${NOWHERE} } ${TURNED}
  vUv = u; vPage = page;
  /* The picture of the shadow was made for the view that is not turned: it turns with the ground that it lies on. */
  vec2 l = (c * r.zw - a.xy) * 2.0; vec2 g = vec2(l.y / 32.0 + l.x / 64.0, l.y / 32.0 - l.x / 64.0);
  g = vec2(uTurn4.x * g.x - uTurn4.y * g.y, uTurn4.y * g.x + uTurn4.x * g.y); l = vec2((g.x - g.y) * 32.0, (g.x + g.y) * 16.0);
  gl_Position = clip(onScreen(vec3(aPos.x, 0.0, aPos.z)) + l * uScale, 0.0); }`;

const castColour = `${pageReader('uPage')} in vec2 vUv; flat in int vPage; out vec4 o;
void main(){ ivec2 p = ivec2(vUv); int eight = int(page_uPage(vPage, ivec2(p.x >> 3, p.y)).r * 255.0 + 0.5);
  if ((eight >> (p.x & 7) & 1) == 0) discard; o = vec4(1.0); }`;

/** name to vertex and fragment shader */
export const SPRITE_PROGRAMS = {
  sprite: [STANDING, standingColour],
  floor: [FLOOR, floorColour],
  lean: [LEAN, leanColour],
  cast: [CAST, castColour],
};
