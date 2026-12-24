// Where the sun stands and what colour the light has, for every hour of the day.
const S = Math.SQRT1_2;
/** u: 0 is morning on the right, 1 is evening on the left. Gives the direction to the sun. The same formula is in the drawing tool. */
export const sunAt = (u) => { const a = u * Math.PI, side = Math.cos(a) * 0.95, up = 0.42 + 0.95 * Math.sin(a), front = 0.42; const v = [side * S + front * S, up, -side * S + front * S]; const l = Math.hypot(...v); return v.map((x) => x / l); };
const KEYS = [ // hour, sky light, sun light, how much night
  [8, [0.70, 0.69, 0.82], [0.62, 0.51, 0.33], 0], [9.5, [0.66, 0.70, 0.84], [0.44, 0.38, 0.24], 0], [12, [0.70, 0.75, 0.86], [0.40, 0.37, 0.24], 0], [15.5, [0.70, 0.73, 0.82], [0.42, 0.37, 0.22], 0],
  [17.5, [0.66, 0.60, 0.72], [0.52, 0.34, 0.12], 0.05], [18.6, [0.54, 0.44, 0.66], [0.48, 0.20, 0.10], 0.45], [19.3, [0.42, 0.40, 0.68], [0.13, 0.08, 0.10], 0.85], [20, [0.36, 0.38, 0.66], [0.05, 0.06, 0.11], 1], [24, [0.36, 0.38, 0.66], [0.04, 0.05, 0.10], 1]];
const mix = (a, b, f) => a.map((x, i) => x + (b[i] - x) * f);
export function lightAt(tick, { rain = 0, heat = 0 } = {}) { const h = 8 + tick / 100; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++; const [h0, a0, s0, n0] = KEYS[i], [h1, a1, s1, n1] = KEYS[i + 1]; const f = Math.min(1, Math.max(0, (h - h0) / (h1 - h0))); let sky = mix(a0, a1, f), sun = mix(s0, s1, f); const night = n0 + (n1 - n0) * f; if (heat) { sun = sun.map((x, k) => x * [1.2, 1.12, 0.8][k]); } if (rain) { sun = sun.map((x) => x * (1 - 0.85 * rain)); sky = mix(sky, sky.map((x, k) => x * [0.86, 0.95, 1.06][k]), rain); }
  const u = Math.min(1, Math.max(0, (h - 8) / 11.2)); return { sky, sun, night, u, dir: sunAt(u), shade: Math.max(0, 1 - night * 1.1) * (1 - 0.8 * rain) }; }
