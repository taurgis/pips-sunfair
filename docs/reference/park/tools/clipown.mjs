// The same check as clip.mjs on twenty made-up parks of a child: rides and stalls thrown down anywhere they fit.
import { check } from './clip.mjs'; import { createPark } from '../site/js/park.js'; import { RIDES } from '../site/js/big-rules.js';
const ks = ['carousel', 'cups', 'train', 'wheel', 'boat', 'turtle', 'frog', 'giraffe', 'pond', 'octopus'];
let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; let L = 0, P = 0, low = 99; const B = {};
for (let i = 0; i < 20; i++) {
  const p = createPark(); for (let q = 1; q <= i % 6; q++) p.unlock(q);
  for (let j = 0; j < 3 + i % 8; j++) { const k = ks[(R() * 10) | 0], l = p.find(RIDES[k].w, RIDES[k].h, 18 + R() * 30, 45 + R() * 15, 8); if (l) p.addRide(k, l); }
  for (let j = 0; j < 12; j++) { const k = ['food', 'drink', 'wc', 'bin', 'tree', 'tent'][(R() * 6) | 0], c = p.rides[(R() * p.rides.length) | 0], l = c && p.spotFor(c.x + R() * 6 - 1, c.y + R() * 6 - 1, k); if (l) p.addThing(k, l); }
  const r = check(p, { day: i + 1 }); L += r.looks; P += parseFloat(r.pairs) * r.looks / 100; low = Math.min(low, r.low ?? 99);
  for (const b of r.bad) { const [n, x] = b.split(': '); B[n] = (B[n] ?? 0) + parseFloat(x) * r.looks / 100; }
}
console.log('own parks: looks', L, 'pairs %', (P / L * 100).toFixed(2), 'things %', (Object.values(B).reduce((a, b) => a + b, 0) / L * 100).toFixed(3), B);
