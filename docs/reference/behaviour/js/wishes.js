// The first three regular guests, one wish each, and how a program sees from the finished day whether it came true.
// A wish is a place and a moment. The guest goes for it by rule 0; whether it comes true is read from the legs, never guessed.
import { N } from './ways.js';
import { where } from './where.js';
export const REGULARS = [
  { name: 'shy-rabbit', kind: 0, nerve: 0.4, wish: { sit: true, by: 'carousel', ride: 'carousel' } }, // first watches, then dares
  { name: 'mouse-in-raincoat', kind: 3, nerve: 0.6, wish: { ride: 'wheel', from: 900 } },             // sees the sea from the wheel in the evening light
  { name: 'old-mole', kind: 4, nerve: 0.5, wish: { shade: 0.9 } },                                    // a whole day in the shade
];
/** shade: for each tile the tick from which there is shade. */
export function cameTrue(res, park, g, shade) { const w = g.wish, rode = (k, t0 = 0) => g.legs.find((l) => l.k === 'ride' && !l.shut && park.rides[l.ri].k === k && l.a >= t0);
  if (w.sit) { const s = g.legs.find((l) => l.k === 'sit' && l.why === 'wish'); return !!s && !!rode(w.ride, s.b); }
  if (w.ride) return !!rode(w.ride, w.from);
  if (w.shade) { let all = 0, in_ = 0; const P = {}; for (let t = g.from; t < (g.home ?? 1200); t += 2) { const p = where(res, g, 0, t, P); if (!p) continue; all++; if (shade[Math.floor(p.y) * N + Math.floor(p.x)] <= t) in_++; } return all > 0 && in_ / all >= w.shade; }
  return false; }
