/**
 * @file The rings of a tap on water, as a part of the land's program (land-shader.js): flat on the water, so they lie as
 * ellipses on the screen and turn with the island. A light crest with a darker hollow behind it, so that they are seen in
 * grey too. `uTaps`: for each tap x, y, age and how strong (render/land/ripples.js).
 */
import { FROM, LATER, RING, RINGS, TAPS, TO } from '../../shared/ripples.js';

const f = (n) => n.toFixed(3);

/** `ripples(c, crest, w)`: the colour of water at `w` with the rings on it. The line is about two drawn pixels thick. */
export const RIPPLE_PARTS = `uniform vec4 uTaps[${TAPS}];
vec3 ripples(vec3 c, vec3 crest, vec2 w){
  float line = 0.03 / max(uScale, 0.25);
  for (int i = 0; i < ${TAPS}; i++) {
    vec4 tap = uTaps[i]; if (tap.w <= 0.0) break;
    float off = distance(w, tap.xy); if (off > ${f(TO + 0.4)}) continue;
    for (int k = 0; k < ${RINGS}; k++) {
      float age = (tap.z - ${f(LATER)} * float(k)) / ${f(RING)}; if (age <= 0.0 || age >= 1.0) continue;
      float d = off - (${f(FROM)} + ${f(TO - FROM)} * age);
      float much = (1.0 - age * age) * (1.0 - 0.25 * float(k)) * tap.w;
      if (abs(d) < line) c = mix(c, crest, much);
      else if (d < 0.0 && d > -3.0 * line) c *= 1.0 - 0.16 * much;
    }
  }
  return c;
}`;
