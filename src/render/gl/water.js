/**
 * @file Water that a child drew, as pieces of the land's program (land-shader.js; docs/water.md section 8). It lies a little
 * under the grass, so that the far banks show their earth, with a rim of flat stones, strokes that run along the screen in
 * every view, rings of rain, the sky of the evening and a warm streak under each lamp behind it. No mirror image.
 */
import { HEIGHT_PX, N } from '../../shared/iso.js';
import { SURFACE } from '../../shared/water.js';

/** So many lamps show in the water at once. */
export const MIRRORS = 16;

/** `wetOf`: 1 for a tile of water. `pool`: between the middles of the tiles, so that corners come out round. */
export const WATER_PARTS = `float wetOf(vec4 t){ return (int(t.r * 255.0 + 0.5) & 64) != 0 ? 1.0 : 0.0; }
float pool(vec2 w){ vec2 q = w - 0.5, i = floor(q), f = q - i;
  return mix(mix(wetOf(map(i)), wetOf(map(i + vec2(1, 0))), f.x), mix(wetOf(map(i + vec2(0, 1))), wetOf(map(i + vec2(1, 1))), f.x), f.y); }`;

/** How long the streak of a lamp is, and how far down the screen its water may begin, in the park's pixels and in tiles. */
const STREAK = 54;
const REACH = 2;

/**
 * The branch of a pixel in water or on its rim. Reads `wj`, `w`, `s0`, `iso`, `h`, `p`, `wet`, `poured`, `snowy`; writes `c`,
 * `sh`, `warm`, the share of lamp light on top of it, and `calmer`: the glow of the lamps leaves this pixel alone.
 */
export const WATER = `float evening = smoothstep(0.02, 0.35, uNight) * (1.0 - 0.7 * smoothstep(0.72, 1.0, uNight));
  if (poured) {
    // a pixel of the water looks farther back than the ground would, at the water there or at the earth of the far bank
    vec2 down = vec2(uView.x - uView.y, uView.y + uView.x); vec2 b = wj + down * ${(SURFACE * HEIGHT_PX / 32).toFixed(4)};
    float deep = pool(b);
    if (deep <= 0.5) { c = c_edge * (h > 0.8 ? 0.62 : 0.7); if (snowy && wet < 0.64) c = c_snowDark; sh *= 0.85; }
    else {
      float t = uTime * (1.0 - uCalm);
      float wave = noise(vec2(s0.x / 24.0 + t * 0.3, s0.y / 5.0 + 2.0 * noise(s0 / 90.0) - t * 0.1));
      c = mix(c_sea, c_shallow, 0.3);
      if (wave > 0.72) c = c_seaLight; else if (wave < 0.27) c = mix(c_sea, c_seaDark, 0.6);
      if (deep < 0.68) c = mix(c, c_shallow, 0.75);
      if (snowy) c = mix(c, vec3(0.76, 0.86, 0.93), 0.45); // in snow it is cooler and paler than in summer
      if (deep < 0.55 + 0.03 * sin(t * 0.9 + noise(iso / 60.0) * 9.0)) c = c_foam;
      if (evening > 0.0) { // the sky of the evening lies in it in long strokes, most towards the far bank
        float far = 1.0 - pool(b - down * 0.8);
        float st = noise(vec2(s0.x / 40.0 + t * 0.08, s0.y / 3.0));
        vec3 sky = st > 0.56 ? vec3(1.0, 0.72, 0.78) : vec3(0.74, 0.68, 0.95);
        c = mix(c, sky, evening * (0.35 + 0.5 * far) * (st > 0.4 ? 1.0 : 0.45));
      }
      float spark = hash(floor(s0 / vec2(5.0, 1.0)));
      if (spark > 0.99) c = mix(c, c_glint, smoothstep(0.8, 1.0, sin(t * 0.6 + spark * 4000.0)));
      if (uRain > 0.1) { // rings, flat on the water; calm, they stand still
        vec2 sp = s0 / vec2(26.0, 13.0), rc = floor(sp);
        float ph = uCalm > 0.5 ? 0.25 + 0.7 * hash(rc + 2.0) : fract(uTime * 0.9 + hash(rc) * 5.0);
        vec2 rq = fract(sp) - 0.5 - (vec2(hash(rc + 4.0), hash(rc + 9.0)) - 0.5) * 0.25;
        if (hash(rc + 13.0) < 0.65 && abs(length(rq) - ph * 0.36) < 0.045) c = mix(c, vec3(0.95, 0.99, 1.0), 0.75);
      }
      // under a lamp behind the water a warm streak runs down the screen, from the bank on, and dies out
      for (int i = 0; i < ${MIRRORS}; i++) {
        vec4 lamp = uMirrors[i]; if (lamp.z <= 0.0) break;
        vec2 d2 = lamp.xy - ${N / 2}.0; vec2 v = ${N / 2}.0 + vec2(uView.x * d2.x + uView.y * d2.y, uView.x * d2.y - uView.y * d2.x);
        vec2 from = s0 - vec2((v.x - v.y) * 32.0, (v.x + v.y) * 16.0);
        if (from.y < 0.0 || from.y > ${(REACH * 32 + STREAK).toFixed(1)} || abs(from.x) > 10.0) continue;
        float begin = -1.0; // where the water begins that lies straight below the lamp
        for (int n = 1; n <= ${REACH * 8}; n++) if (wetOf(map(lamp.xy + down * (float(n) * 0.125))) > 0.5) { begin = float(n) * 4.0; break; }
        float k = (from.y - begin) / ${STREAK.toFixed(1)}; // 0 at the bank, 1 at its end
        if (begin < 0.0 || k < 0.0 || k > 1.0) continue;
        float row = floor(from.y / 4.0);
        float dx = from.x - sin(t * 1.4 + row * 1.7) * (0.5 + 2.0 * k) - (hash(vec2(row, lamp.x + lamp.y)) - 0.5) * 3.0 * k;
        if (mod(from.y, 4.0) < 3.0 - step(0.55, k) && abs(dx) < 5.5 - 3.0 * k)
          warm = max(warm, (0.92 - 0.72 * k) * lamp.z * smoothstep(0.1, 0.45, uNight));
      }
      c = ripples(c, c_foam, w); // where a finger tapped
      sh = max(sh, 0.72); calmer = uUnlit;
    }
  }
  else if (wet > 0.36 && p < 0.40 && !yardAt(w)) { // a rim of flat stones, white under snow
    float k = noise(iso / 4.5);
    c = snowy ? (k > 0.5 ? c_snow : c_snowDark) : k > 0.62 ? c_stone : k > 0.3 ? c_stoneDark : c_edge;
  }`;
