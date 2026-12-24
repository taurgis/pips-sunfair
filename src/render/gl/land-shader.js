/**
 * @file The land in one drawing that fills the screen: sea, six kinds of ground, paths of stones, puddles and the tile that is
 * lit up. Taken over from the first pixel park. `uMap` holds for each tile: the kind of ground (`GROUNDS`), whether there is
 * a path or yard, whether a puddle can grow, and the row of its colours.
 */
import { N } from '../../shared/iso.js';
import { GROUNDS } from '../../shared/catalog/index.js';
import { FULL, TABLE } from './glsl.js';
import { LAND_NAMES } from './land-colours.js';

const G = Object.fromEntries(GROUNDS.map((name, i) => [name, i]));
const slots = LAND_NAMES.map((name, i) => `#define c_${name} texelFetch(uLand, ivec2(${i}, row), 0).rgb`).join('\n');

const LAND = `${TABLE} uniform vec4 uCam; uniform float uScale, uTime, uRain, uWet; uniform vec4 uBrush; uniform sampler2D uMap, uShade, uLand; out vec4 o;
${slots}
float hash(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec4 map(vec2 w){ return texelFetch(uMap, ivec2(clamp(floor(w), 0.0, ${N - 1}.0)), 0); }
bool inside(vec2 w){ return w.x >= 0.0 && w.y >= 0.0 && w.x < ${N}.0 && w.y < ${N}.0; }
int kindAt(vec2 w){ return int(map(w).r * 255.0 + 0.5); }
bool shoreAt(vec2 w){ return inside(w) && kindAt(w) != ${G.sea}; }
void main(){
  vec2 px = floor(vec2(gl_FragCoord.x, uCam.w - gl_FragCoord.y) + uCam.xy); vec2 s0 = floor(px / uScale + 0.01);
  float sh = 1.0 - texelFetch(uShade, ivec2(gl_FragCoord.xy), 0).r; vec2 w = vec2(s0.y / 32.0 + s0.x / 64.0, s0.y / 32.0 - s0.x / 64.0);
  vec2 iso = vec2(s0.x, s0.y * 2.0);
  float n1 = noise(iso / 46.0), n2 = noise(iso / 15.0 + 40.0); vec2 j = vec2(n1 - 0.5, noise(iso / 40.0 + 90.0) - 0.5);
  vec2 e = w + j * 1.1 + (hash(s0) - 0.5) * 0.12; bool out_ = !inside(e); int g = out_ ? ${G.sea} : kindAt(e);
  int row = out_ ? 0 : int(map(e).a * 255.0 + 0.5); float h = hash(s0); vec3 c;
  vec2 cell = floor(s0 / vec2(9.0, 7.0)); vec2 in_ = s0 - cell * vec2(9.0, 7.0); float hc = hash(cell + 3.0);
  vec2 q = in_ - vec2(2.0 + floor(hc * 40.0 - floor(hc * 10.0) * 4.0), 3.0);
  bool tuft = hc < 0.34 && ((q.x == 0.0 && q.y > -2.0 && q.y < 1.0) || (abs(q.x) == 1.0 && q.y == -1.0));
  float d = n1 * 0.6 + n2 * 0.4 + (h - 0.5) * 0.08;
  if (g == ${G.sea}) {
    float shore = 0.0;
    for (int k = 0; k < 4; k++) {
      vec2 a = k == 0 ? vec2(1, 0) : k == 1 ? vec2(-1, 0) : k == 2 ? vec2(0, 1) : vec2(0, -1);
      if (shoreAt(e + a * 0.55)) shore = 1.0;
      if (shoreAt(e + a * 0.2)) shore = 2.0;
    }
    float wave = noise(vec2(iso.x / 26.0 + uTime * 0.25, iso.y / 7.0 - uTime * 0.12));
    c = wave > 0.72 ? c_seaLight : wave < 0.3 ? c_seaDark : c_sea;
    if (shore > 0.5) c = c_shallow;
    if (shore > 1.5 && noise(iso / 9.0 + uTime * 0.3) > 0.35) c = c_foam;
    if (hash(floor(s0 / vec2(5.0, 1.0)) + floor(uTime * 1.2)) > 0.996) c = c_glint;
    sh = 1.0;
  } else if (g == ${G.sand}) {
    c = d > 0.55 ? c_sand : d < 0.4 ? c_sandDark : c_sandMid; if (h > 0.985) c = c_sandSpeck;
    if (hc > 0.96 && abs(q.x) + abs(q.y) < 1.5) c = c_shell;
  } else if (g == ${G.rock}) {
    c = d > 0.56 ? c_rock : d < 0.42 ? c_rockDark : c_rockMid; if (abs(fract(iso.y / 34.0 + n1 * 1.6) - 0.5) < 0.035) c *= 0.9;
    if (h > 0.985) c = c_rockSpeck;
  } else if (g == ${G.snow}) {
    c = d > 0.55 ? c_snow : d < 0.4 ? c_snowDark : c_snowMid; if (h > 0.993) c = c_snowSpeck;
  } else if (g == ${G.forest}) {
    c = d > 0.56 ? c_forest : d < 0.42 ? c_forestDark : c_forestMid; if (tuft) c = c_forestTuft; if (h > 0.988) c = c_forestSpeck;
  } else {
    bool y = g == ${G.garden};
    if (y) c = d > 0.56 ? c_garden : d < 0.42 ? c_gardenDark : c_gardenMid; else c = d > 0.56 ? c_meadow : d < 0.42 ? c_meadowDark : c_meadowMid;
    if (tuft) c = y ? c_gardenTuft : c_meadowTuft;
    if (hc > (y ? 0.80 : 0.93)) {
      float a = abs(q.x) + abs(q.y);
      if (a == 1.0) c = hc > 0.965 ? c_petalWhite : hc > 0.9 ? c_petalPink : c_petalYellow;
      if (a == 0.0) c = c_petalHeart;
    }
  }
  vec2 pw = w + j * 0.10 - 0.5; vec2 pi = floor(pw), pf = pw - pi;
  float p = mix(mix(map(pi).g, map(pi + vec2(1, 0)).g, pf.x), mix(map(pi + vec2(0, 1)).g, map(pi + vec2(1, 1)).g, pf.x), pf.y);
  if (w.x < 0.0 || w.y < 0.0 || w.x > ${N}.0 || w.y > ${N}.0) p = 0.0;
  if (p > 0.40) {
    if (p < 0.47) c = g == ${G.snow} ? c_snowEdge : c_edge;
    else {
      vec2 v = iso / vec2(15.0, 15.0); vec2 vi = floor(v), vf = v - vi; float d1 = 9.0, d2 = 9.0; float id = 0.0;
      for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
        vec2 o2 = vec2(float(x), float(y)); vec2 r = o2 + 0.18 + 0.64 * vec2(hash(vi + o2), hash(vi + o2 + 77.0)) - vf; float t = dot(r, r);
        if (t < d1) { d2 = d1; d1 = t; id = hash(vi + o2 + 11.0); } else if (t < d2) d2 = t;
      }
      c = id > 0.7 ? c_stone : id > 0.35 ? c_stoneMid : c_stoneDark;
      if (g == ${G.snow}) c = mix(c, vec3(0.86, 0.90, 0.95), 0.6);
      if (g == ${G.rock}) c = mix(c, vec3(0.98, 0.86, 0.68), 0.6);
      if (sqrt(d2) - sqrt(d1) < 0.11) c *= vec3(0.86, 0.83, 0.82);
      if (p < 0.55) c *= 0.95;
    }
  }
  if (uWet > 0.0 && g != ${G.sea}) { // the ground gets darker, and in the low places of the paths puddles grow and dry up again
    c *= mix(vec3(1.0), vec3(0.88, 0.91, 0.95), min(1.0, uWet * 1.5));
    if (p > 0.55) {
      vec2 wv = w + j * 0.16 - 0.5; vec2 wi = floor(wv), wf = wv - wi; wf = wf * wf * (3.0 - 2.0 * wf);
      float b = mix(mix(map(wi).b, map(wi + vec2(1, 0)).b, wf.x), mix(map(wi + vec2(0, 1)).b, map(wi + vec2(1, 1)).b, wf.x), wf.y) + (n2 - 0.5) * 0.3;
      float edge = 1.02 - 0.72 * uWet;
      if (b > edge) {
        c = b < edge + 0.09 ? c * vec3(0.72, 0.76, 0.84)
          : mix(vec3(0.62, 0.76, 0.84), vec3(0.80, 0.91, 0.96), step(0.62, noise(vec2(iso.x / 13.0, iso.y / 5.0 + uTime * 0.4))));
        if (uRain > 0.1 && b > edge + 0.09) {
          vec2 rc = floor(iso / 14.0); float ph = fract(uTime * 0.9 + hash(rc) * 5.0);
          vec2 rq = fract(iso / 14.0) - 0.5 - (vec2(hash(rc + 4.0), hash(rc + 9.0)) - 0.5) * 0.4;
          if (abs(length(rq) - ph * 0.42) < 0.05) c = vec3(0.95, 0.99, 1.0);
        }
        sh = max(sh, 0.6);
      }
    }
  }
  if (uBrush.w > 0.5 && !out_) { // the tiles that are lit up: where something would come
    vec2 b = abs(w - uBrush.xy) - uBrush.zw * 0.5; float m = max(b.x, b.y); if (m < 0.0) c = mix(c, vec3(1.0, 1.0, 0.85), m > -0.09 ? 0.85 : 0.38); }
  o = vec4(lit(c, 1, sh), 0.0); }`;

export const LAND_PROGRAMS = { land: [FULL, LAND] };
