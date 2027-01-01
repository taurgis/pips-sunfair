/**
 * @file The land in one drawing that fills the screen: sea, six kinds of ground, paths of stones, puddles and the tile that is
 * lit up. Taken over from the first pixel park. `uMap` holds for each tile: the kind of ground (`GROUNDS`), whether there is
 * a path or yard, whether a puddle can grow, and the row of its colours. Water that a child drew is in it too (water.js).
 */
import { N } from '../../shared/iso.js';
import { RIPPLE_PARTS } from './ripple-shader.js';
import { MIRRORS, WATER, WATER_PARTS } from './water.js';
import { GROUNDS } from '../../shared/catalog/index.js';
import { landRow, THEMES } from '../../shared/themes/index.js';
import { FULL, SEEN, TABLE } from './glsl.js';
import { LAND_NAMES } from './land-colours.js';

const G = Object.fromEntries(GROUNDS.map((name, i) => [name, i]));
/** Whether a tile wears a theme in which this lies on the ground (shared/themes/, `ground`). */
const lies = (what) => Object.values(THEMES).map((theme, i) => (theme.ground === what ? `row == ${landRow(i + 1)}` : ''))
  .filter(Boolean).join(' || ') || 'false';

const slots = LAND_NAMES.map((name, i) => `#define c_${name} texelFetch(uLand, ivec2(${i}, row), 0).rgb`).join('\n');

/**
 * The land, without or with water that a child drew: the water's program is taken only for a park that has some, so that
 * a park without water costs nothing more (docs/water.md section 8).
 */
const landProgram = (water) => `${TABLE} ${SEEN} uniform vec4 uCam; uniform float uScale, uTime, uRain, uWet; uniform vec4 uBrush;
uniform sampler2D uMap, uShade, uLand;
${water ? `uniform float uNight, uCalm, uUnlit; uniform vec4 uMirrors[${MIRRORS}]; ` : ''}out vec4 o;
${slots}
float hash(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec4 map(vec2 w){ return texelFetch(uMap, ivec2(clamp(floor(w), 0.0, ${N - 1}.0)), 0); }
bool inside(vec2 w){ return w.x >= 0.0 && w.y >= 0.0 && w.x < ${N}.0 && w.y < ${N}.0; }
int codeAt(vec2 w){ return int(map(w).r * 255.0 + 0.5); }
int kindAt(vec2 w){ return codeAt(w) & 7; }
bool yardAt(vec2 w){ return inside(w) && (codeAt(w) & 8) != 0; }
float wearAt(vec2 w){ return float((codeAt(w) >> 4) & 3) / 3.0; }
${water ? WATER_PARTS : ''}
${RIPPLE_PARTS}
bool shoreAt(vec2 w){ return inside(w) && kindAt(w) != ${G.sea}; }
/** How far this spot of the sea is from the coast, in tiles, up to 1. */
float coast(vec2 w){ float d = 1.0; vec2 c = floor(w);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 t = c + vec2(float(x), float(y)) + 0.5;
    if (shoreAt(t)) d = min(d, length(max(abs(w - t) - 0.5, 0.0))); }
  return d; }
void main(){
  vec2 px = floor(vec2(gl_FragCoord.x, uCam.w - gl_FragCoord.y) + uCam.xy); vec2 s0 = floor(px / uScale + 0.01);
  float sh = 1.0 - texelFetch(uShade, ivec2(gl_FragCoord.xy), 0).r; vec2 w = vec2(s0.y / 32.0 + s0.x / 64.0, s0.y / 32.0 - s0.x / 64.0);
  /* That is the place on the island as it is turned; the park lies the other way round from it, and so does its pattern. */
  vec2 d_ = w - ${N / 2}.0; w = ${N / 2}.0 + vec2(uView.x * d_.x - uView.y * d_.y, uView.y * d_.x + uView.x * d_.y);
  vec2 iso = vec2(w.x - w.y, w.x + w.y) * 32.0;
  float n1 = noise(iso / 46.0), n2 = noise(iso / 15.0 + 40.0); vec2 j = vec2(n1 - 0.5, noise(iso / 40.0 + 90.0) - 0.5);
  vec2 e = w + j * 1.1 + (hash(s0) - 0.5) * 0.12; bool out_ = !inside(e); int g = out_ ? ${G.sea} : kindAt(e);
  int row = out_ ? 0 : int(map(e).a * 255.0 + 0.5); float h = hash(s0); vec3 c;
  vec2 cell = floor(s0 / vec2(9.0, 7.0)); vec2 in_ = s0 - cell * vec2(9.0, 7.0); float hc = hash(cell + 3.0);
  vec2 q = in_ - vec2(2.0 + floor(hc * 40.0 - floor(hc * 10.0) * 4.0), 3.0);
  bool tuft = hc < 0.34 && ((q.x == 0.0 && q.y > -2.0 && q.y < 1.0) || (abs(q.x) == 1.0 && q.y == -1.0));
  float d = n1 * 0.6 + n2 * 0.4 + (h - 0.5) * 0.08;
  if (g == ${G.sea}) {
    float wave = noise(vec2(iso.x / 26.0 + uTime * 0.18, iso.y / 7.0 - uTime * 0.09));
    c = wave > 0.72 ? c_seaLight : wave < 0.3 ? c_seaDark : c_sea;
    float d = coast(e);
    if (d < 0.99) {
      if (d < 0.55) c = wave > 0.72 ? c_shallowSand : c_shallow;
      if (d < 0.16) c = c_shallowSand;
      float beat = uTime * 1.05 + noise(iso / 110.0) * 9.0;                // the water laps in and out, not everywhere at once
      float wash = 0.15 + 0.09 * sin(beat) + (noise(iso / 9.0 + uTime * 0.2) - 0.5) * 0.14;
      if (d < wash) c = c_foam;
      float roll = fract(beat / 6.2832 + 0.25);                            // and a thin line of foam rolls towards it
      if (abs(d - (0.75 - roll * 0.5) - (n2 - 0.5) * 0.16) < 0.035 && noise(iso / 13.0 + 7.0) > 0.42)
        c = mix(c, c_foam, sin(roll * 3.14159) * 0.85);
    }
    float spark = hash(floor(s0 / vec2(5.0, 1.0)));
    if (spark > 0.985) c = mix(c, c_glint, smoothstep(0.8, 1.0, sin(uTime * 0.7 + spark * 4000.0)));
    c = ripples(c, c_foam, w);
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
  vec2 wj = w + j * 0.10; vec2 pw = wj - 0.5; vec2 pi = floor(pw), pf = pw - pi;
  vec4 m0 = map(pi), m1 = map(pi + vec2(1, 0)), m2 = map(pi + vec2(0, 1)), m3 = map(pi + vec2(1, 1));
  float p = mix(mix(m0.g, m1.g, pf.x), mix(m2.g, m3.g, pf.x), pf.y);
  ${water ? 'float wet = mix(mix(wetOf(m0), wetOf(m1), pf.x), mix(wetOf(m2), wetOf(m3), pf.x), pf.y);' : 'float wet = 0.0;'}
  if (w.x < 0.0 || w.y < 0.0 || w.x > ${N}.0 || w.y > ${N}.0) { p = 0.0; wet = 0.0; }
  bool poured = wet > 0.5, snowy = g == ${G.snow} || (${lies('drifts')}); float warm = 0.0, calmer = 0.0;
  ${water ? `${WATER}\n  else ` : ''}if (yardAt(w)) { // a yard is paved in squares, with a kerb, so that it is not a path even in grey
    vec2 f = fract(w), q4 = fract(w * 3.0); vec2 sq = floor(w * 3.0);
    c = mod(sq.x + sq.y, 2.0) < 1.0 ? c_yard : c_yardDark;
    if (min(q4.x, q4.y) < 0.11) c = c_yardLine;
    if ((f.x < 0.09 && !yardAt(w - vec2(1, 0))) || (f.x > 0.91 && !yardAt(w + vec2(1, 0)))
      || (f.y < 0.09 && !yardAt(w - vec2(0, 1))) || (f.y > 0.91 && !yardAt(w + vec2(0, 1)))) c = c_yardKerb;
    if (g == ${G.snow}) c = mix(c, vec3(0.86, 0.90, 0.95), 0.45);
  }
  else if (p > 0.40) {
    if (p < 0.47) c = g == ${G.snow} ? c_snowEdge : c_edge;
    else if ((${lies('drifts')}) && p < 0.47 + 0.13 * smoothstep(0.34, 0.7, noise(iso / 11.0 + 5.0)))
      c = c_meadow; // a path of a dressed park: snow drifts over its edges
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
      vec2 ww = w + j * 0.5 - 0.5; vec2 wi = floor(ww), wf = ww - wi;
      float worn = mix(mix(wearAt(wi), wearAt(wi + vec2(1, 0)), wf.x), mix(wearAt(wi + vec2(0, 1)), wearAt(wi + vec2(1, 1)), wf.x), wf.y);
      // where many feet go the joints fill up and the stones give way to beaten earth
      if (p > 0.6 && g != ${G.snow} && noise(iso / 19.0 + 3.0) * 0.7 + n2 * 0.3 > 0.86 - worn * 0.5)
        c = h > 0.9 ? c_wornDark : c_worn;
    }
  } else if (g != ${G.sea} && g != ${G.sand} && p > 0.28 && h > 0.6) { // grass beside a busy path is trodden to earth
    if (wearAt(wj + 0.45) + wearAt(wj - 0.45) > 0.9) c = c_wornDark;
  }
  // what a feast leaves lying: fallen leaves, or petals and scraps of red paper, most of all along the edges of the paths
  bool leaves = ${lies('leaves')}, petals = ${lies('petals')};
  if (!poured && (leaves || petals) && g != ${G.sea} && g != ${G.snow} && !yardAt(w)) {
    vec2 lc = floor(s0 / vec2(8.0, 6.0)); float lh = hash(lc + 41.0); float thick = smoothstep(0.35, 0.65, noise(iso / 34.0 + 17.0));
    float many = p > 0.40 && p < 0.60 ? 0.62 : p > 0.28 && p < 0.72 ? 0.3 : p > 0.40 ? 0.03 : 0.04 + 0.2 * thick;
    if (lh < many) {
      vec2 lq = s0 - lc * vec2(8.0, 6.0) - 1.0 - floor(vec2(hash(lc + 7.0) * 4.0, hash(lc + 13.0) * 3.0));
      bool flip = hash(lc + 23.0) > 0.5; if (flip) lq.x = 2.0 - lq.x;
      float kind = hash(lc + 31.0);
      bool scrap = petals && kind >= 0.45 && kind < 0.75; // red paper: a square scrap, so that it is no petal
      bool shape = leaves ? (lq.y == 0.0 && lq.x >= 0.0 && lq.x < 3.0) || (lq.y == 1.0 && lq.x >= 1.0 && lq.x < 3.0) || (lq.y == -1.0 && lq.x == 0.0)
        : (lq.y == 0.0 && lq.x >= 0.0 && lq.x < 2.0) || (lq.y == 1.0 && (lq.x == 1.0 || (scrap && lq.x == 0.0)));
      if (shape) c = kind < 0.45 ? c_petalPink : kind < 0.75 ? c_petalYellow : c_petalWhite;
    }
  }
  if (!poured && uWet > 0.0 && g != ${G.sea}) { // the ground gets darker, and in the low places of the paths puddles grow and dry up again
    c *= mix(vec3(1.0), vec3(0.88, 0.91, 0.95), min(1.0, uWet * 1.5));
    if (p > 0.55) {
      vec2 wv = w + j * 0.16 - 0.5; vec2 wi = floor(wv), wf = wv - wi; wf = wf * wf * (3.0 - 2.0 * wf);
      float b = mix(mix(map(wi).b, map(wi + vec2(1, 0)).b, wf.x), mix(map(wi + vec2(0, 1)).b, map(wi + vec2(1, 1)).b, wf.x), wf.y) + (n2 - 0.5) * 0.3;
      float edge = 1.02 - 0.72 * uWet;
      if (b > edge) {
        c = b < edge + 0.09 ? c * vec3(0.72, 0.76, 0.84)
          // water that lets the stones under it shine through, with the sky in a few streaks
          : mix(c * vec3(0.78, 0.9, 1.06), mix(vec3(0.52, 0.68, 0.82), vec3(0.68, 0.82, 0.92),
            step(0.62, noise(vec2(iso.x / 13.0, iso.y / 5.0 + uTime * 0.4)))), 0.55);
        if (uRain > 0.1 && b > edge + 0.09) {
          vec2 rc = floor(iso / 14.0); float ph = fract(uTime * 0.9 + hash(rc) * 5.0);
          vec2 rq = fract(iso / 14.0) - 0.5 - (vec2(hash(rc + 4.0), hash(rc + 9.0)) - 0.5) * 0.4;
          if (abs(length(rq) - ph * 0.42) < 0.05) c = mix(c, vec3(0.95, 0.99, 1.0), 0.8);
        }
        sh = max(sh, 0.6);
      }
    }
  }
  if (uBrush.w > 0.5 && !out_) { // the tiles that are lit up: where something would come
    vec2 b = abs(w - uBrush.xy) - uBrush.zw * 0.5; float m = max(b.x, b.y); if (m < 0.0) c = mix(c, vec3(1.0, 1.0, 0.85), m > -0.09 ? 0.85 : 0.38); }
  o = vec4(mix(lit(c, 1, sh), vec3(1.0, 0.84, 0.4), warm), calmer); }`;

export const LAND_PROGRAMS = { land: [FULL, landProgram(false)], landWet: [FULL, landProgram(true)] };
