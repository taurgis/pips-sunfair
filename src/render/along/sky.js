/** @file The sky over the ride, and the park's map as the land reads it. Pure. */
import { TILES } from '../../shared/iso.js';

/** The sky over the park by day, at dusk and by night: overhead and at the horizon. */
const SKIES = {
  day: [[0.43, 0.68, 0.95], [0.82, 0.92, 0.98]],
  dusk: [[0.36, 0.4, 0.68], [0.99, 0.68, 0.46]],
  night: [[0.05, 0.08, 0.22], [0.2, 0.22, 0.42]],
};

export function skyOf(night, rain) {
  const early = night < 0.5;
  const [from, to] = early ? [SKIES.day, SKIES.dusk] : [SKIES.dusk, SKIES.night];
  const share = early ? night * 2 : (night - 0.5) * 2;
  const grey = 0.62 * (1 - night * 0.75);
  const mix = (k) => from[k].map((v, i) => {
    const colour = v + (to[k][i] - v) * share;
    return colour + (grey - colour) * rain * 0.7;
  });
  return [mix(0), mix(1)];
}

/** The map as the land reads it, as `Painter.map` does (render/gl/index.js). */
export function mapPixels(into, ground, paint) {
  let water = false;
  for (let i = 0; i < TILES; i++) {
    const wet = ground[i] & 32 && !(ground[i] & 8);
    into[i * 4] = (ground[i] & 7) | (wet ? 64 : ground[i] & 32 ? 8 : 0) | (wet ? 0 : (ground[i] >> 6) << 4);
    into[i * 4 + 1] = ground[i] & 8 ? 255 : 0;
    into[i * 4 + 2] = ground[i] & 16 ? 255 : 0;
    into[i * 4 + 3] = paint?.[i] ?? 0;
    if (wet) water = true;
  }
  return water;
}
