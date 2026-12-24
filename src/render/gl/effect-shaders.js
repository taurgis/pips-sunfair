/**
 * @file The shaders round the pictures: the light of lamps on the ground, triangles (a coaster's track), sparks, the halo
 * round every lamp and the enlarging to the screen. Taken over from the first pixel park and its feasts
 * (docs/reference/park/site/js/draw.js, docs/reference/themes/site/js/draw.js).
 */
import { CORNER, FULL, PLACE, SUN } from './glsl.js';

/**
 * How strong lamp light is here, in red. `aPos` x, height, y and radius in tiles, `aId.x` how strong. A glow on the ground has
 * `aId.y` 0 and lies flat; the light of a whole ride has there its radius upwards, and stays full further from its middle.
 */
const GLOW = `${PLACE} ${CORNER} layout(location=0) in vec4 aPos; layout(location=1) in vec3 aId;
out vec2 vC; flat out float vPower; flat out float vTall;
void main(){ vC = corner() * 2.0 - 1.0; vPower = aId.x; vTall = aId.y; float r = aPos.w * 32.0 * uScale;
  gl_Position = clip(onScreen(aPos.xyz) + vC * vec2(r, aId.y > 0.0 ? aId.y * 32.0 * uScale : r * 0.62), 0.0); }`;
const glowColour = `in vec2 vC; flat in float vPower; flat in float vTall; out vec4 o;
void main(){ float d = 1.0 - length(vC); if (d <= 0.0) discard;
  float k = vTall > 0.0 ? min(1.0, d * 1.5) : min(1.0, d * d * 1.7);
  o = vec4(floor(k * vPower * 10.0 + 0.5) / 10.0, 0.0, 0.0, 1.0); }`;

/**
 * Triangles in the park: for each corner the place, an offset that grows when zoomed far out, a colour and a direction.
 * `uTurn` turns them about the point `uAbout`. `uFlat.z` above 0 lays them flat on the ground as their shadow.
 */
const LINES = `${PLACE} layout(location=0) in vec3 aPos; layout(location=1) in vec3 aOff; layout(location=2) in vec3 aCol;
layout(location=3) in vec3 aNor; uniform float uThick; uniform vec3 uFlat, uAbout; uniform mat3 uTurn; out vec3 vC; out vec3 vN;
void main(){ vec3 w = uAbout + uTurn * (aPos - uAbout) + uTurn * aOff * uThick; vC = aCol;
  vec3 n_ = uTurn * aNor; vN = vec3(uTurn4.x * n_.x - uTurn4.y * n_.z, n_.y, uTurn4.y * n_.x + uTurn4.x * n_.z);
  if (uFlat.z > 0.0) { w.x += w.y * uFlat.x; w.z += w.y * uFlat.y; w.y = 0.0; }
  vec3 at_ = seen(w); gl_Position = clip(onScreen(w), at_.x + at_.z); }`;
const lineColour = `${SUN} uniform vec3 uFlat; uniform float uGhost; in vec3 vC; in vec3 vN; out vec4 o;
void main(){ if (uFlat.z > 0.0) { o = vec4(1.0); return; }
  if (uGhost > 0.0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard;
  o = vec4(sunlit(vC, normalize(vN), 1.0), 0.0); }`;

/**
 * Little squares before everything: a firework, what falls. `aPos` x, height, y, size in pixels; `aCol` colour and how much.
 * A negative size is a soft light instead: an ellipse that wide and half as high, centred, faint towards its edge in steps.
 */
const SPARKS = `${PLACE} ${CORNER} layout(location=0) in vec4 aPos; layout(location=1) in vec4 aCol; out vec4 vC; out vec2 vP; flat out float vSoft;
void main(){ vC = aCol; vSoft = aPos.w < 0.0 ? 1.0 : 0.0; vP = corner() * 2.0 - 1.0; float r = max(1.0, floor(abs(aPos.w) * uScale + 0.5));
  gl_Position = clip(onScreen(aPos.xyz) + (vSoft > 0.0 ? vP * vec2(r * 0.5, r * 0.25) : corner() * r), 136.0); }`;
const sparkColour = `in vec4 vC; in vec2 vP; flat in float vSoft; out vec4 o;
void main(){ o = vC; if (vSoft > 0.0) { float d = 1.0 - length(vP); if (d <= 0.0) discard; o.a *= floor(min(1.0, d * 1.6) * 6.0 + 0.5) / 6.0; } }`;

/** Keeps of the drawn park only the lamps that shine (alpha 0.5), at a quarter of the size. */
const keepColour = `uniform sampler2D uWorld; uniform float uGain; out vec4 o;
void main(){ ivec2 q = ivec2(gl_FragCoord.xy) * 4; vec3 s = vec3(0.0);
  for (int i = 0; i < 16; i++) { vec4 c = texelFetch(uWorld, q + ivec2(i & 3, i >> 2), 0);
    if (c.a > 0.3 && c.a < 0.95) { vec3 warm = c.rgb * vec3(1.0, 0.86, 0.66); s += warm * warm; } }
  o = vec4(1.0 - exp(-s * uGain), 1.0); }`;

const softColour = `uniform sampler2D uPic; uniform vec2 uStep; uniform float uWide; out vec4 o;
void main(){ vec2 p = gl_FragCoord.xy / vec2(textureSize(uPic, 0)); vec3 s = texture(uPic, p).rgb * 0.30;
  for (int i = 1; i < 4; i++) { vec2 d = uStep * (float(i) * 1.6 - 0.4) * uWide; float w = i == 1 ? 0.21 : i == 2 ? 0.10 : 0.04;
    s += (texture(uPic, p + d).rgb + texture(uPic, p - d).rgb) * w; }
  o = vec4(s, 1.0); }`;

/**
 * Enlarged to the screen with sharp edges, the lamp light and the halos added, and rain over all of it. Where lamp light
 * falls, a thing takes the colour that it has under a warm lamp: its own colour, found again from the light of the night
 * (`uSky`, `uSun`). Light on light stops there, so two lamps never make it white.
 */
const SHOW = `out vec2 vP; void main(){ vP = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(vP * 2.0 - 1.0, 0.0, 1.0); }`;
const showColour = `uniform sampler2D uWorld, uGlow, uHalo; uniform vec4 uWin; uniform vec2 uSize;
uniform float uSoft, uNight, uRain, uTime; uniform vec3 uSky, uSun, uPool; uniform vec4 uFall, uMore; uniform float uRise; uniform vec2 uOrg;
in vec2 vP; out vec4 o;
float chance(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/* One flake at most in each cell, size pixels wide, that falls and sways; 1 where this pixel is one. */
float flake(vec2 p, float cell, float speed, float size){
  vec2 g = p; g.y -= uTime * speed; g.x += sin(uTime * 0.7 + floor(g.y / cell) * 1.9) * 2.5;
  vec2 id = floor(g / cell); if (chance(id) > uFall.a) return 0.0;
  vec2 d = floor(g - id * cell) - floor(vec2(chance(id + 1.3), chance(id + 2.7)) * (cell - size));
  return d.x >= 0.0 && d.x < size && d.y >= 0.0 && d.y < size ? 1.0 : 0.0; }
/* A petal or a leaf at most in each cell: it sways widely and turns over as it falls. 0 none, else 1 or 2 by its colour. */
float blown(vec2 p, float cell, float speed, bool leaf){
  vec2 g = p; g.y -= uTime * speed; float row = floor(g.y / cell); g.x += sin(uTime * 1.3 + row * 2.3) * (leaf ? 7.0 : 5.0) - uTime * 3.0;
  vec2 id = floor(g / cell); if (chance(id) > uFall.a) return 0.0;
  vec2 d = floor(g - id * cell) - floor(vec2(chance(id + 1.3), chance(id + 2.7)) * (cell - 6.0));
  float turn = fract(uTime * 0.9 + chance(id + 4.1)); if (turn > 0.5) d.x = (leaf ? 4.0 : 2.0) - d.x;
  bool flat_ = turn < 0.25 || (turn > 0.5 && turn < 0.75);
  bool here = leaf
    ? (flat_ ? (d.y == 1.0 && d.x >= 0.0 && d.x < 5.0) || (abs(d.y - 1.0) == 1.0 && d.x >= 1.0 && d.x < 4.0)
             : (d.x == d.y && d.x >= 0.0 && d.x < 4.0) || (d.x == d.y + 1.0 && d.y >= 0.0 && d.y < 3.0) || (d.x == d.y - 1.0 && d.x >= 0.0 && d.x < 3.0))
    : (flat_ ? d.y >= 0.0 && d.y < 2.0 && d.x >= 0.0 && d.x < 3.0 && !(d.x == 0.0 && d.y == 0.0)
             : d.x >= 0.0 && d.x < 2.0 && d.y >= 0.0 && d.y < 3.0 && !(d.x == 1.0 && d.y == 2.0));
  return here ? (chance(id + 5.9) < 0.5 ? 1.0 : 2.0) : 0.0; }
/* What floats up in the evening: at most one in each wide cell. Gives its colour and how much of it covers this pixel,
 * and in the fourth number how strong its soft light is here. */
vec4 risen(vec2 p, out float shine){
  shine = 0.0; vec2 cell = uRise < 1.5 ? vec2(170.0, 160.0) : vec2(230.0, 196.0); vec2 g = p; g.y += uTime * (uRise < 1.5 ? 7.0 : 5.0);
  vec2 id = floor(g / cell); if (chance(id + 9.0) > (uRise < 1.5 ? 0.5 : 0.36)) return vec4(0.0);
  vec2 at_ = vec2(26.0) + floor(vec2(chance(id + 3.1), chance(id + 6.2)) * (cell - 52.0));
  at_.x += floor(sin(uTime * 0.5 + chance(id) * 6.28) * 4.0 + 0.5);
  vec2 d = floor((g - id * cell - floor(at_)) / 2.0); // drawn twice as large as a pixel of the park
  if (uRise < 1.5) { // a sky lantern: wider at the top, its flame at the open foot
    shine = max(0.0, 1.0 - length(d - vec2(0.5, 1.0)) / 12.0);
    float half_ = d.y < -5.0 || d.y > 5.0 ? 0.0 : d.y == -5.0 ? 2.0 : d.y == -4.0 ? 3.0 : d.y < 2.0 ? 4.0 : d.y < 4.0 ? 3.0 : 2.0;
    if (d.x < -half_ + 1.0 || d.x > half_) return vec4(0.0);
    if (d.y == 5.0) return vec4(0.55, 0.12, 0.08, 1.0);
    vec3 c = mix(vec3(0.82, 0.14, 0.1), vec3(1.0, 0.72, 0.26), clamp((d.y + 3.0) / 7.0, 0.0, 1.0));
    if (d.y == 4.0 && abs(d.x - 0.5) < 1.0) c = vec3(1.0, 0.96, 0.62);
    if (abs(d.x - 0.5) > half_ - 1.0) c *= 0.82;
    return vec4(c, 1.0);
  }
  // a little ghost with two eyes and rosy cheeks, waving its hem
  shine = max(0.0, 1.0 - length(d - vec2(0.5, 0.0)) / 12.0) * 0.5;
  float half_ = d.y < -6.0 || d.y > 6.0 ? 0.0 : d.y == -6.0 ? 2.0 : d.y == -5.0 ? 3.0 : d.y < 4.0 ? 4.0 : 5.0;
  if (d.x < -half_ + 1.0 || d.x > half_) return vec4(0.0);
  if (d.y >= 5.0 && mod(d.x + floor(uTime * 2.0), 3.0) < 1.0) return vec4(0.0);
  if ((d.y == -2.0 || d.y == -1.0) && (d.x == -1.0 || d.x == 2.0)) return vec4(0.14, 0.14, 0.3, 1.0);
  if (d.y == 1.0 && (d.x == -2.0 || d.x == 3.0)) return vec4(1.0, 0.62, 0.72, 1.0);
  if (d.y == 2.0 && d.x >= 0.0 && d.x <= 1.0) return vec4(0.5, 0.2, 0.36, 1.0);
  return vec4(0.93, 0.93, 1.0, 0.88);
}
void main(){ vec2 t = vec2(uWin.x + vP.x * uWin.z, uWin.y + (1.0 - vP.y) * uWin.w); vec2 q = floor(t) + 0.5; vec2 f = t - q;
  vec2 uv = q + clamp((abs(f) - 0.5 + uSoft * 0.5) / uSoft, 0.0, 0.5) * sign(f); uv.y = uSize.y - uv.y;
  vec4 c = texture(uWorld, uv / uSize); vec3 r = c.rgb;
  if (uNight > 0.02) {
    float k = texture(uGlow, uv / uSize).r * uNight * (1.0 - c.a);
    vec3 lamp = min(vec3(1.0), r / (uSky * 0.93 + uSun * 0.35) * uPool);
    r = mix(r, max(r * vec3(1.0, 0.96, 0.74), lamp), k * 0.92) + vec3(0.06, 0.03, 0.0) * k;
    vec3 l = texture(uHalo, vec2(q.x, uSize.y - q.y) / uSize).rgb; l = 1.0 - exp(-l * 2.2); l = floor(l * 16.0 + 0.5) / 16.0;
    r += l * max(vec3(0.0), 1.0 - 0.75 * r) * (c.a > 0.3 ? 0.28 : 0.80) * uNight;
  }
  if (uRain > 0.0) { vec2 p = floor(t); float col = floor((p.x + p.y * 0.25) / 7.0); float h = fract(sin(col * 91.7) * 4375.5);
    float y = fract(p.y / 90.0 - uTime * (0.8 + h * 0.3) + h * 7.0);
    if (y > 0.90 && mod(floor(p.x + p.y * 0.25), 7.0) < 1.0 && h > 0.35) r = mix(r, vec3(0.78, 0.90, 1.0), 0.55 * uRain); }
  if (uFall.a > 0.0) { vec2 p = floor(t) + uOrg;
    if (uMore.a < 0.5) { float f = max(flake(p, 29.0, 9.0, 1.0) * 0.8, flake(p + 37.0, 47.0, 17.0, 2.0));
      r = mix(r, uFall.rgb * (1.0 - 0.3 * uNight), f * 0.92); }
    else { bool leaf = uMore.a > 1.5; float k = blown(p, 43.0, leaf ? 13.0 : 10.0, leaf);
      if (k == 0.0) k = blown(p + 91.0, 67.0, leaf ? 19.0 : 15.0, leaf);
      if (k > 0.0) r = mix(r, (k < 1.5 ? uFall.rgb : uMore.rgb) * (1.0 - 0.3 * uNight), 0.95); }
  }
  if (uRise > 0.5 && uNight > 0.35) { float shine; vec4 up = risen(floor(t) + uOrg, shine); float there = smoothstep(0.35, 0.8, uNight);
    if (uRise > 1.5) { // where the ghosts float a large moon stands off the screen, up left, and its violet light reaches in
      float moon = max(0.0, 1.0 - length((vP - vec2(0.06, 0.96)) * vec2(uWin.z / uWin.w, 1.0)) / 1.05);
      r += vec3(0.34, 0.2, 0.62) * floor(moon * moon * 24.0 + 0.5) / 24.0 * 0.62 * there * (1.0 - 0.6 * r); }
    r += (uRise < 1.5 ? vec3(1.0, 0.45, 0.14) : vec3(0.5, 0.56, 0.9)) * floor(shine * shine * 6.0 + 0.5) / 6.0 * 0.55 * there;
    r = mix(r, up.rgb, up.a * there); }
  o = vec4(r, 1.0); }`;

export const EFFECT_PROGRAMS = {
  glow: [GLOW, glowColour],
  lines: [LINES, lineColour],
  sparks: [SPARKS, sparkColour],
  keep: [FULL, keepColour],
  soft: [FULL, softColour],
  show: [SHOW, showColour],
};
