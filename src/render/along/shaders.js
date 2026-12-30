/**
 * @file The shaders of the ride: the park of the pixel picture seen through a real camera. Colours, light and weather are
 * those of the park (render/gl/), only the places go through a matrix.
 */
import { CAR } from '../../core/coaster/shape.js';
import { EFFECT_PROGRAMS } from '../gl/effect-shaders.js';
import { CORNER, FULL, SNOW, TABLE } from '../gl/glsl.js';
import { LAND_PROGRAMS } from '../gl/land-shader.js';
import { BLOCK, CORNERS_WIDE, POINTS_WIDE } from '../gl/shapes.js';
import { HOW } from '../gl/sprite-shaders.js';
import { AWAY_BIT, CLOSE_BIT, ROOF_BIT, ROOF_FROM, ROOM_AHEAD, SEAM_BIT, WARM_BIT } from './who.js';
import { ROUND } from './veins.js';
import { N } from '../../shared/iso.js';
import { TRAIN } from '../trains/numbers.js';

/** Texels of one pose: three rows of a matrix, then paint, how it is drawn, the number of its thing. */
export const POSE = 4;
export const POSE_WIDTH = POSE * 256;

const UNIT = 'precision highp usampler2D;';
/** The colour of eyes (art/kit/colour.js), as a shader writes it. */
const INK = `vec3(${[0x17, 0x3f, 0x45].map((v) => (v / 255).toFixed(4)).join(', ')})`;

/** A step of alpha that says: this is thinned to every other pixel or so, and the ink draws no line along its holes. */
const SIEVE = 2;

/**
 * One instance is a block of triangles of one shape: its first corner, the pose, where its points begin, and how many
 * pieces of the shape have a pose of their own (0: none). `w` is the place of the corner in the park.
 */
const CORNER_OF_SHAPE = `${UNIT} layout(location=0) in vec4 aBlock; uniform usampler2D uPoints, uCorners; uniform sampler2D uPose;
uniform float uTime;
vec2 base; vec3 up;
void corner(out vec3 w, out vec3 n, out int number, out bool lamp, out vec4 about, out vec3 p){
  int t = int(aBlock.x) * ${BLOCK * 3} + gl_VertexID;
  int at = int(aBlock.z) + int(texelFetch(uCorners, ivec2(t % ${CORNERS_WIDE}, t / ${CORNERS_WIDE}), 0).r);
  uvec4 d = texelFetch(uPoints, ivec2(at % ${POINTS_WIDE}, at / ${POINTS_WIDE}), 0);
  p = vec3(int(d.r << 16) >> 16, int(d.r) >> 16, int(d.g << 16) >> 16) / 2000.0;
  int part = int((d.g >> 16u) & 255u); number = int(d.g >> 24u);
  vec3 face = vec3(int(d.b << 24) >> 24, int(d.b << 16) >> 24, int(d.b << 8) >> 24); lamp = (d.b >> 24u) != 0u;
  int pose = int(aBlock.y) + (part < int(aBlock.w) ? part : 0);
  int k = pose * ${POSE}; ivec2 q = ivec2(k % ${POSE_WIDTH}, k / ${POSE_WIDTH});
  vec4 X = texelFetch(uPose, q, 0), Y = texelFetch(uPose, q + ivec2(1, 0), 0), Z = texelFetch(uPose, q + ivec2(2, 0), 0);
  about = texelFetch(uPose, q + ivec2(3, 0), 0);
  // The back of the child's own car would stand right before their eyes, head rests and all: it is pressed down to a low
  // rim, the same on both sides, and nothing of it is cut off.
  float low = ${(CAR.seat.up + 0.185).toFixed(3)};
  if (about.w > 1.5 && p.z < -0.17 && p.y > low) p.y = low + (p.y - low) * 0.08;
  base = vec2(X.w, Z.w); up = vec3(X.y, Y.y, Z.y);
  w = vec3(dot(X.xyz, p) + X.w, dot(Y.xyz, p) + Y.w, dot(Z.xyz, p) + Z.w);
  n = vec3(dot(X.xyz, face), dot(Y.xyz, face), dot(Z.xyz, face));
  if ((int(about.y) & ${HOW.sways}) != 0) w.x += sin(uTime * 1.4 + Z.w * 2.0 + X.w) * 0.025 * max(0.0, p.y); }`;

const SHAPE = `${CORNER_OF_SHAPE} uniform mat4 uMatrix; uniform sampler2D uShade; uniform vec2 uShift, uEyeAt;
out vec3 vNormal; out vec3 vAt; out vec2 vTo; flat out vec3 vUp; flat out ivec4 vWhat; flat out float vShade; flat out float vOwn; flat out float vNear;
void main(){
  vec3 w, n, p; int number; bool lamp; vec4 about; corner(w, n, number, lamp, about, p);
  vAt = p; vOwn = about.w > 2.5 ? 2.0 : about.w > 1.5 ? 1.0 : 0.0;
  int how = int(about.y);
  vNear = (how & ${AWAY_BIT}) != 0 ? clamp((${ROOM_AHEAD.toFixed(2)} - distance(base, uEyeAt)) / 0.12 + 0.5, 0.0, 1.0) : 0.0;
  vTo = uEyeAt - w.xz; vNormal = n; vUp = normalize(up); vWhat = ivec4(number, int(about.x), lamp ? 1 : 0, how);
  vShade = 1.0;
  // Who stands in the shadow of something large takes it at their feet, all of them alike.
  if ((how & ${HOW.shaded}) != 0) { vec4 foot = uMatrix * vec4(w.x, 0.0, w.z, 1.0);
    vShade = 1.0 - 0.8 * textureLod(uShade, foot.xy / foot.w * 0.5 + 0.5, 0.0).g; }
  gl_Position = uMatrix * vec4(w, 1.0); }`;

const shapeColour = `${TABLE} uniform sampler2D uPalette, uCode; uniform float uNight, uRoof;
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
in vec3 vNormal; in vec3 vAt; in vec2 vTo; flat in vec3 vUp; flat in ivec4 vWhat; flat in float vShade; flat in float vOwn; flat in float vNear; out vec4 o;
${SNOW}
/** Set by a fragment that was left standing among holes. */
bool thinned = false;
void shape(){
  int how = vWhat.w;
  // In the child's own basket the posts and the lamp under the cloth would stand a hand from their eyes.
  if (vOwn > 1.5 && vAt.y > ${(TRAIN.basket.rim + 0.01).toFixed(3)} && vAt.y < ${(TRAIN.basket.roof.edge - 0.03).toFixed(3)}) discard;
  // A trunk or a sign right before the eyes is thinned away, all of it at once (who.js). The roof of the station thins
  // evenly while the eyes come down through it, so that no edge of a hole crosses it.
  float thin = max(vNear, (how & ${ROOF_BIT}) != 0 && vAt.y > ${ROOF_FROM.toFixed(2)} ? uRoof : 0.0);
  if (thin > 0.0 && thin > bayer2(0.5 * gl_FragCoord.xy) * 0.25 + bayer2(gl_FragCoord.xy) + 0.03125) discard;
  if ((how & ${HOW.sheer}) != 0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard;
  thinned = thin > 0.0 || (how & ${HOW.sheer}) != 0;
  vec3 n = vNormal / max(0.001, abs(vNormal.x) + abs(vNormal.y) + abs(vNormal.z)); vec2 e = n.xz;
  if (n.y < 0.0) e = (1.0 - abs(n.zx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.z < 0.0 ? -1.0 : 1.0);
  int code = int(texelFetch(uCode, ivec2(clamp((e * 0.5 + 0.5) * 64.0, 0.0, 63.0)), 0).r * 255.0 + 0.5);
  vec4 wears = texelFetch(uPalette, ivec2(vWhat.x, vWhat.y), 0);
  vec3 colour = snowed(wears.rgb, wears.a, code, 0.5);
  // Who is close has round eyes of ink that is marked as a lamp (art/models/animals/eyes.js). Seen from the side and
  // further round, one would stick out past the cheek as a dark splinter; the point of it that faces up, as the head is
  // held, carries its light.
  bool eye = (how & ${CLOSE_BIT}) != 0 && vWhat.z != 0 && distance(wears.rgb, ${INK}) < 0.02;
  if (eye) {
    float rise = dot(vNormal, vUp); vec2 out_ = (vNormal - rise * vUp).xz;
    if (dot(out_, vTo) < 0.25 * length(out_) * length(vTo)) discard;
    if (rise > 0.88 * length(vNormal)) { o = vec4(0.96, 0.99, 1.0, 0.0); return; }
  }
  // One step of alpha is no light: it tells the ink that only a real edge gets a line here (inkColour).
  bool petal = (how & ${SEAM_BIT}) != 0; float none = petal ? 1.0 / 255.0 : 0.0, lamp = petal ? 129.0 / 255.0 : 0.5;
  if (vWhat.z != 0 && !eye) { o = vec4(mix(lit(colour, 1, vShade), colour * vec3(1.05, 1.0, 0.86), uNight), uNight < 0.3 ? none : lamp); return; }
  o = vec4(lit(colour, max(code, 1), vShade), none);
  // Feathers only half in the clock's light, and yellow eyes nearly all: at full it looked like a lamp itself. Orange fur
  // goes the same way in every shade: it runs from light to dark in small pieces, and two strengths came out as a saw.
  float warm = uNight * (colour.r > 0.6 && colour.r > 2.5 * colour.b ? 0.9 : 0.55);
  if ((how & ${WARM_BIT}) != 0) o = vec4(mix(o.rgb, colour * vec3(1.08, 0.98, 0.8) * (0.85 + 0.25 * vNormal.y / length(vNormal)), warm), uNight * 0.25);
  if ((how & ${HOW.picked}) != 0) o.rgb = mix(o.rgb, vec3(1.0, 0.98, 0.8), 0.35); }
void main(){ shape(); if (thinned) o.a = ${SIEVE}.0 / 255.0; }`;

/** Laid flat on the ground, `uFall` tiles along x and y for each tile of its height. */
const CAST = `${CORNER_OF_SHAPE} uniform mat4 uMatrix; uniform vec2 uFall;
void main(){
  vec3 w, n, p; int number; bool lamp; vec4 about; corner(w, n, number, lamp, about, p);
  w.xz += max(0.0, w.y) * uFall; w.y = 0.005;
  gl_Position = (int(about.y) & ${HOW.noShadow}) != 0 ? vec4(2.0, 2.0, 2.0, 1.0) : uMatrix * vec4(w, 1.0); }`;

const white = 'out vec4 o; void main(){ o = vec4(1.0); }';

/**
 * Far off, where one pixel of the ride covers several of the park, the small things of the ground would be there in one
 * picture and gone in the next as the view turns. So they fade there into the colour round them; near by all stays.
 */
function calmFarOff(swap) {
  const fade = (mark, colour) => swap(`c = ${colour};`, `c = mix(${colour}, ${mark}, far_);`);
  swap('(hash(s0) - 0.5) * 0.12;', '(hash(s0) - 0.5) * 0.12 * (1.0 - far_);');
  swap('(h - 0.5) * 0.08;', '(h - 0.5) * 0.08 * (1.0 - far_);');
  for (const colour of ['c_sandSpeck', 'c_rockSpeck', 'c_snowSpeck', 'c_forestTuft', 'c_forestSpeck', 'y ? c_gardenTuft : c_meadowTuft',
    'hc > 0.965 ? c_petalWhite : hc > 0.9 ? c_petalPink : c_petalYellow', 'c_petalHeart', 'c_yardLine']) fade('c', colour);
  swap('c = id > 0.7 ? c_stone : id > 0.35 ? c_stoneMid : c_stoneDark;',
    'c = mix(id > 0.7 ? c_stone : id > 0.35 ? c_stoneMid : c_stoneDark, c_stoneMid, far_);');
  swap('if (sqrt(d2) - sqrt(d1) < 0.11) c *= vec3(0.86, 0.83, 0.82);',
    'c *= mix(sqrt(d2) - sqrt(d1) < 0.11 ? vec3(0.86, 0.83, 0.82) : vec3(1.0), vec3(0.97, 0.965, 0.96), far_);');
  fade('c_worn', 'h > 0.9 ? c_wornDark : c_worn');
  swap('> 0.9) c = c_wornDark;', '> 0.9) c = mix(c_wornDark, c, far_);');
}

/** The land of the park, looked up by the place on the ground and not by the pixel. */
function land(name) {
  let text = LAND_PROGRAMS[name][1];
  const swap = (from, to) => {
    if (!text.includes(from)) throw new Error(`the land changed: ${from}`);
    text = text.replace(from, to);
  };
  swap('vec2 px = floor(vec2(gl_FragCoord.x, uCam.w - gl_FragCoord.y) + uCam.xy); vec2 s0 = floor(px / uScale + 0.01);',
    // coarser far off, where one pixel covers many of the park: else the ground glitters
    'float ax_ = length(dFdx(vW)) * 32.0, ay_ = length(dFdy(vW)) * 32.0; float far_ = smoothstep(1.5, 3.5, max(ax_, ay_));'
    + ' float lv = max(1.0, floor(fwidth(vW.x) * 24.0 + 0.5)); vec2 px = vec2((vW.x - vW.y) * 32.0, (vW.x + vW.y) * 16.0);'
    + ' vec2 s0 = floor(px / lv + 0.01) * lv;');
  // The straight edges of paving and paths are taken on a grid that lies along the tiles. On the park's grid of slanted
  // pixels they came out as the teeth of a saw when seen from close by.
  swap('vec2 iso = vec2(w.x - w.y, w.x + w.y) * 32.0;', 'vec2 iso = vec2(w.x - w.y, w.x + w.y) * 32.0;'
    + ` vec2 q_ = (floor(vW * (32.0 / lv)) + 0.5) * (lv / 32.0) - ${N / 2}.0;`
    + ` vec2 we = ${N / 2}.0 + vec2(uView.x * q_.x - uView.y * q_.y, uView.y * q_.x + uView.x * q_.y);`);
  calmFarOff(swap);
  swap('vec2 wj = w + j * 0.10;', 'vec2 wj = we + j * 0.10;');
  swap('if (yardAt(w)) {', 'if (yardAt(we)) {');
  swap('vec2 f = fract(w), q4 = fract(w * 3.0); vec2 sq = floor(w * 3.0);', 'vec2 f = fract(we), q4 = fract(we * 3.0); vec2 sq = floor(we * 3.0);');
  swap('!yardAt(w - vec2(1, 0))', '!yardAt(we - vec2(1, 0))');
  swap('!yardAt(w + vec2(1, 0))', '!yardAt(we + vec2(1, 0))');
  swap('!yardAt(w - vec2(0, 1))', '!yardAt(we - vec2(0, 1))');
  swap('!yardAt(w + vec2(0, 1))', '!yardAt(we + vec2(0, 1))');
  swap('out vec4 o;', 'out vec4 o; in vec2 vW;');
  return text;
}

/**
 * So far under 0 the land lies, in tiles. A floor lies a few thousandths over 0: closer than that, the two changed
 * places from one picture to the next and a whole floor blinked into the grass.
 */
export const LAND_UNDER = 0.02;
const GROUND = `uniform mat4 uMatrix; uniform vec2 uAt; out vec2 vW;
void main(){ vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vW = uAt + (c - 0.5) * 300.0;
  gl_Position = uMatrix * vec4(vW.x, ${-LAND_UNDER}, vW.y, 1.0); }`;

/**
 * The ink round what stands in front of something else, the sky where nothing is, and haze far off. Depth is linear in
 * the picture for every flat face, so an edge shows where it bends.
 * `uDepth`: a, b and p of the camera (camera.js).
 */
const inkColour = `uniform sampler2D uColour, uDeep; uniform vec3 uDepth, uTop, uLow, uF, uR, uU; uniform vec4 uLens;
uniform float uHaze, uNight; out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float raw(ivec2 q){ return texelFetch(uDeep, q, 0).r * 2.0 - 1.0; }
// A piece of a petal is told by its alpha: one step of no light, or one step more than a lamp has (shapeColour).
bool seam(vec4 of){ int a = int(of.a * 255.0 + 0.5); return a == 1 || a == 129; }
bool sieve(vec4 of){ return int(of.a * 255.0 + 0.5) == ${SIEVE}; }
// A piece of a petal within three pixels on this side, a tenth of a tile or more nearer than here; or nothing.
vec4 pane(ivec2 q, ivec2 to, float z, float per){
  for (int k = 1; k <= 3; k++) { ivec2 p = clamp(q + to * k, ivec2(0), textureSize(uDeep, 0) - 1); vec4 of = texelFetch(uColour, p, 0);
    if (seam(of) && (z - raw(p)) * per > 0.1) return of; }
  return vec4(-1.0); }
void main(){
  ivec2 q = ivec2(gl_FragCoord.xy), top = textureSize(uDeep, 0) - 1;
  float z = raw(q); vec4 c = texelFetch(uColour, q, 0);
  ivec2 side[4]; side[0] = ivec2(1, 0); side[1] = ivec2(-1, 0); side[2] = ivec2(0, 1); side[3] = ivec2(0, -1);
  float d[4]; for (int i = 0; i < 4; i++) d[i] = raw(clamp(q + side[i], ivec2(0), top));
  // tiles that one step of the raw depth is here
  float depth = (z - uDepth.y) / (uDepth.x - uDepth.z * z), w = 1.0 + uDepth.z * depth;
  float per = w * w / (uDepth.x - uDepth.z * uDepth.y);
  // A crack between two pieces of a petal, a few pixels wide, is closed: the ink drew it as dots.
  for (int a = 0; a < 4; a += 2) {
    if (max(z - d[a], z - d[a + 1]) * per < 0.1) continue;
    vec4 one = pane(q, side[a], z, per), two = pane(q, side[a + 1], z, per);
    if (one.a >= 0.0 && two.a >= 0.0) { o = vec4(one.rgb, one.a); return; }
  }
  // A step about as high as the ink asks for would come out as dots along its length: there the line fades in.
  int near_ = -1; float full = 0.18 + 0.012 * max(0.0, w), most = 0.8 * full;
  // A curved face seen almost along itself bends by little more than it slopes: ink there came out as dots.
  // Two pixels of the petals' pieces get a line only for a step eight times as high: they fold, and lie over each other.
  for (int i = 0; i < 4; i++) { float bend = (2.0 * z - d[i] - d[i ^ 1]) * per;
    float of = bend / (seam(c) && seam(texelFetch(uColour, clamp(q + side[i], ivec2(0), top), 0)) ? 8.0 : 1.0);
    if (d[i] < z && of > most && bend > 0.25 * abs(d[i] - d[i ^ 1]) * per && !sieve(texelFetch(uColour, clamp(q + side[i], ivec2(0), top), 0))) {
      most = of; near_ = i; } }
  float ink = near_ < 0 ? 0.0 : z >= 0.99999 ? step(full, most) : smoothstep(0.8 * full, 1.2 * full, most);
  if (ink > 0.0) {
    vec3 other = texelFetch(uColour, clamp(q + side[near_], ivec2(0), top), 0).rgb;
    vec3 line = mix(other * 0.42, vec3(0.09, 0.2, 0.25), 0.45);
    // what is white and bluish, such as a cloud, has a soft edge
    if (other.r > 0.72 && other.b > other.r + 0.008) line = mix(other, line, 0.3);
    c = vec4(mix(c.rgb, line, ink), ink > 0.5 ? 0.0 : c.a);
    if (ink > 0.5) { z = d[near_]; depth = (z - uDepth.y) / (uDepth.x - uDepth.z * z); w = 1.0 + uDepth.z * depth; }
  }
  if (z >= 0.99999) {
    vec2 s = gl_FragCoord.xy / vec2(textureSize(uDeep, 0)) * 2.0 - 1.0;
    vec3 ray = normalize(uF + (uR * s.x * uLens.x + uU * s.y * uLens.y) * uDepth.z);
    float up = clamp(ray.y * 2.2, 0.0, 1.0);
    vec3 sky = mix(uLow, uTop, floor(sqrt(up) * 9.0 + hash(floor(gl_FragCoord.xy)) * 0.7) / 9.0);
    if (uNight > 0.55) { vec2 cell = floor(vec2(atan(ray.x, ray.z) * 160.0, ray.y * 160.0));
      if (hash(cell) > 0.992 && ray.y > 0.04) sky = mix(sky, vec3(1.0, 0.96, 0.82), (uNight - 0.55) * 2.0); }
    o = vec4(sky, 1.0); return;
  }
  if (uHaze > 0.0) { float far = uDepth.z > 0.001 ? w / uDepth.z : 0.0; c.rgb = mix(c.rgb, uLow, uHaze * smoothstep(26.0, 90.0, far) * (1.0 - c.a)); }
  o = c; }`;

/** A coaster's track and the other triangles, as the park draws them. */
const LINES = `uniform mat4 uMatrix; uniform float uThick; uniform vec3 uFlat;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aOff; layout(location=2) in vec3 aCol; layout(location=3) in vec3 aNor;
out vec3 vC; out vec3 vN;
void main(){ vec3 w = aPos + aOff * uThick; vC = aCol; vN = aNor;
  if (uFlat.z > 0.0) { w.x += w.y * uFlat.x; w.z += w.y * uFlat.y; w.y = 0.005; }
  gl_Position = uMatrix * vec4(w, 1.0); }`;

/** The light of a lamp on the ground: the park's own fragment over a flat square. */
const GLOW = `uniform mat4 uMatrix; ${CORNER} layout(location=0) in vec4 aPos; layout(location=1) in vec3 aId;
out vec2 vC; flat out float vPower; flat out float vTall; flat out float vReach;
void main(){ vC = corner() * 2.0 - 1.0; vPower = aId.x; vTall = 0.0; vReach = aPos.w * 1.5 + 0.3;
  gl_Position = uMatrix * vec4(aPos.x + (vC.x - vC.y) * aPos.w * 0.707, 0.03, aPos.z + (vC.x + vC.y) * aPos.w * 0.707, 1.0); }`;

/**
 * A cloud: a few overlapping balls on a flat underside, turned to the eyes. Its few faces would show as a shape, and a
 * whole area of them would cost as much as the park.
 */
const PUFF = `uniform mat4 uMatrix; uniform vec3 uR, uU; uniform float uRide; ${CORNER}
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aHow; out vec2 vP;
flat out int vHow; flat out float vSeed; flat out float vRide;
void main(){
  // Steam stays where it is (aHow.z); a cloud of the sky lies lower and apart from a seat.
  float ride = uRide * (1.0 - aHow.z); vRide = ride; vP = (corner() * 2.0 - 1.0) * 1.05; vHow = int(aHow.x);
  vSeed = fract(sin(dot(floor(aPos.xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453);
  // From a seat the clouds lie low and apart, so that one looks over them at the sea and what sleeps further off.
  float gone = step(vSeed, 0.42) * ride;
  float size = aPos.w * mix(0.76, 0.5 + 0.4 * fract(vSeed * 7.0), ride) * (1.0 - gone);
  vec3 at = aPos.xyz; at.y = mix(at.y, size * 0.45, ride);
  vec3 w = at + (uR * vP.x + uU * vP.y) * size; gl_Position = uMatrix * vec4(w, 1.0); }`;
const puffColour = `${TABLE} in vec2 vP; flat in int vHow; flat in float vSeed; flat in float vRide; out vec4 o;
void main(){
  if ((vHow & ${HOW.sheer}) != 0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard;
  vec3 balls[5]; balls[0] = vec3(-0.52, -0.16, 0.44); balls[1] = vec3(0.52, -0.18, 0.42); balls[2] = vec3(-0.14, 0.12, 0.6);
  balls[3] = vec3(0.3, 0.02, 0.5); balls[4] = vec3(0.02, -0.22, 0.52);
  float best = -1.0; vec3 n = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    vec2 d = (vP - balls[i].xy - vec2(0.0, (fract(vSeed * float(i + 3)) - 0.5) * 0.1)) / balls[i].z;
    float in_ = 1.0 - dot(d, d);
    if (in_ <= 0.0) continue;
    float deep = sqrt(in_) * balls[i].z - float(i) * 0.001;
    if (deep > best) { best = deep; n = vec3(d, sqrt(in_)); }
  }
  // Flat underneath only from the seat: in the pixel park they are round below too.
  if (best < 0.0 || vP.y < mix(-1.1, -0.5, vRide)) discard;
  // Over the pixel park the clouds are as that has them, lit from the right with a lilac side; from the seat all white.
  float light = dot(n, normalize(vec3(mix(0.6, -0.35, vRide), 0.75, 0.55)));
  vec3 park = light > 0.72 ? vec3(1.04) : light > 0.3 ? vec3(0.92, 0.91, 0.98) : vec3(0.68, 0.69, 0.84);
  vec3 seat = light > 0.5 ? vec3(1.0) : light > 0.0 ? vec3(0.93, 0.96, 1.0) : vec3(0.82, 0.89, 0.98);
  vec3 c = mix(park, seat, vRide);
  o = vec4(lit(c, 2, 1.0) * 0.95, 0.0); }`;

/** Little squares and soft lights: `uPixel` picture pixels for one of the park's large ones at a depth of 1. */
const SPARKS = `uniform mat4 uMatrix; uniform vec2 uSize; uniform float uPixel; ${CORNER}
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aCol; out vec4 vC; out vec2 vP; flat out float vSoft;
void main(){ vC = aCol; vSoft = aPos.w < 0.0 ? 1.0 : 0.0; vP = corner() * 2.0 - 1.0;
  vec4 at = uMatrix * vec4(aPos.xyz, 1.0);
  // A soft light lies flat, as on the ground; from ROUND on it is a ball of light in the air (veins.js). From a seat a
  // spark is near: its hard square stays as small as one of the park's.
  bool ball = aPos.w < -${(ROUND / 2).toFixed(1)};
  float wide = ball ? -aPos.w - ${ROUND.toFixed(1)} : abs(aPos.w);
  float r = clamp(floor(wide * uPixel / max(at.w, 0.2) + 0.5), 1.0, vSoft > 0.0 ? 160.0 : max(2.0, floor(uSize.y / 110.0)));
  vec2 off = vSoft > 0.0 ? vP * vec2(r * 0.5, r * (ball ? 0.5 : 0.25)) : (corner() - 0.5) * r;
  at.xy += off / uSize * 2.0 * at.w; gl_Position = at; }`;

/** The pool of a lamp has a picture of its own: what stands well before its ground, such as a head, is not lit by it. */
function behind(fragment) {
  if (!fragment.includes('void main(){')) throw new Error('a shader changed: no main to cut in');
  return fragment.replace('void main(){', `uniform sampler2D uDeep; uniform vec3 uDepth; uniform vec2 uSize; flat in float vReach;
void main(){ float z_ = texture(uDeep, gl_FragCoord.xy / uSize).r * 2.0 - 1.0;
  float there_ = 1.0 + uDepth.z * (z_ - uDepth.y) / (uDepth.x - uDepth.z * z_);
  // Nor is what is within two tiles of the eyes, the car and Pip: a pool would light the one half of him with a straight edge.
  if (there_ < 1.0 / gl_FragCoord.w - uDepth.z * vReach || there_ < 1.9 * uDepth.z) discard;`);
}

/**
 * On the way to the seat and back the camera passes things closely. What is nearer to the eyes than `uCut` says (tiles,
 * over the distance of the eyes from the point looked at) is left out: only what would fill the picture (who.js,
 * `TOO_NEAR`). 0 in the seat and in the park.
 */
function cut(fragment) {
  if (!fragment.includes('void main(){')) throw new Error('a shader changed: no main to cut in');
  return fragment.replace('void main(){', `uniform float uCut; void main(){
  if (gl_FragCoord.w * uCut > 1.0) discard;`);
}

/**
 * A spark of the fireworks (fireworks.js): a round dot of `aPos.w` pixels, a soft light where that is negative. They
 * are drawn after the sky, and only where nothing of the park stands.
 */
const FIRE = `uniform mat4 uMatrix; uniform vec2 uSize; ${CORNER}
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aCol; out vec4 vC; out vec2 vP; flat out float vSoft;
void main(){ vC = aCol; vSoft = aPos.w < 0.0 ? 1.0 : 0.0; vP = corner() * 2.0 - 1.0;
  vec4 at = uMatrix * vec4(aPos.xyz, 1.0); at.xy += vP * abs(aPos.w) / uSize * at.w; gl_Position = at; }`;
const fireColour = `uniform sampler2D uDeep; in vec4 vC; in vec2 vP; flat in float vSoft; out vec4 o;
void main(){ if (texelFetch(uDeep, ivec2(gl_FragCoord.xy), 0).r < 0.99999) discard;
  float d = 1.0 - length(vP); if (d < -0.05) discard; o = vC; if (vSoft > 0.0) o.a *= max(0.0, d); }`;
/** Faces that are not lit, for the inside of the Moonflower (veins.js): those that shine are kept for the glow. */
function unlit(fragment) {
  return fragment.replace('void main(){', `void main(){
  if (dot(vN, vN) < 0.5) { o = vec4(vC, dot(vN, vN) < 0.01 ? 0.5 : 0.0); return; }`);
}

export const ALONG_PROGRAMS = {
  shape: [SHAPE, cut(shapeColour)],
  cast: [CAST, white],
  puff: [PUFF, cut(puffColour)],
  land: [GROUND, land('land')],
  landWet: [GROUND, land('landWet')],
  ink: [FULL, inkColour],
  lines: [LINES, cut(unlit(EFFECT_PROGRAMS.lines[1]))],
  glow: [GLOW, behind(EFFECT_PROGRAMS.glow[1])],
  sparks: [SPARKS, cut(EFFECT_PROGRAMS.sparks[1])],
  fire: [FIRE, fireColour],
  keep: EFFECT_PROGRAMS.keep,
  soft: EFFECT_PROGRAMS.soft,
  show: EFFECT_PROGRAMS.show,
};
