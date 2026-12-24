// Fills the drawing: what stands still goes into blocks once, what moves is looked up for this moment, and only when it is in view.
import { EARLY, EARLY_AT, N, RIDES, T, at, mid, puddle, rnd } from './big-rules.js';
import { B, ID, NB, SH, UP } from './draw.js';
import { GIANTS, WONDERS, land, road, zone } from './world.js';
import { where } from './crowd.js';
import { LIVES, WAKES, byDay, sleeping, waking } from './giants.js';
import { rideSec } from './ride-time.js';
import { createDress } from './dress.js';
export const FR = { carousel: 12, train: 18, cups: 12, wheel: 12, boat: 14, pond: 16, octopus: 12, turtle: 16, frog: 12, giraffe: 12, gelephant: 4, gturtle: 4, goctopus: 4, ggiraffe: 4, ggoat: 4 }, RATE = { carousel: 2.2, train: 2.4, cups: 2.6, wheel: 1.6, boat: 2.8, pond: 1.5, octopus: 2.2, turtle: 1.8, frog: 1.7, giraffe: 2.2, gelephant: 1.6, gturtle: 2, goctopus: 2.2, ggiraffe: 1.8, ggoat: 1.8 };
const BIG = new Set(Object.keys(SH)); const SPRITE = { food: 'ice', drink: 'drink' }; const V = Array.from({ length: 18 }, (_, i) => ({ walk: [0, 1, 2, 3].map((d) => [0, 1, 2, 3].map((f) => ID[`v${i}.${d}.${f}`])), stand: ID[`v${i}.stand2`], back: ID[`v${i}.stand0`], sad: ID[`v${i}.sad`], cheer: ID[`v${i}.cheer`] }));
export const spriteOf = (t) => (t.k === 'food' ? (t.id % 2 ? 'ice' : 'fries') : SPRITE[t.k] ?? t.k);
/** What a rocket opens into: directions with a colour, how long the tails are and how far it all falls. */
const ring = (n, r, c, off = 0) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * 6.283; return [Math.cos(a) * r, Math.sin(a) * r, c]; });
const along = (P, n, c) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length]; return Array.from({ length: n }, (_, j) => [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, c, 0.4]); });
const star = (r, s) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? s : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const BURST = {
  round: (k, C) => ({ at: [...ring(24, 1, C[k % C.length]), ...ring(14, 0.55, C[(k + 1) % C.length], 0.5)], tail: 4, fall: 1.9 }),
  star: (k, C) => ({ at: [...along(star(1.1, 0.46), 5, C[3]), ...along(star(0.5, 0.21), 1, C[k % 3])], tail: 4, fall: 1.5, size: 2.3 }),
  flower: (k, C) => ({ at: [...ring(30, 1.1, C[1]).map((q) => [...q, 1]), ...ring(20, 0.72, [1, 0.62, 0.2], 0.5), ...ring(9, 0.3, C[k % 2 ? 0 : 3])], tail: 8, fall: 3.2, size: 2.7 }),
  pumpkin: (k, C) => ({ at: [...Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 6.283; return [Math.cos(a) * (1.06 + 0.05 * Math.cos(a * 6)), Math.sin(a) * 0.84, C[0], 0.5]; }), ...[-1, 1].flatMap((s) => along([[s * 0.52, 0.12], [s * 0.2, 0.12], [s * 0.36, 0.42]], 2, [1, 0.86, 0.3])), ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.12 + 0.76 * i / 12); return [Math.cos(a) * 0.62, Math.sin(a) * 0.5 + 0.02, [1, 0.86, 0.3], 0.4]; }), [0, 0.92, C[2], 0.4], [0.03, 1.03, C[2], 0.4], [0.1, 1.13, C[2], 0.4]], tail: 4, fall: 1.3, size: 2.3 }) };
export function createScene(D, park) {
  const S = { park, tracks: new Map(), clouds: [], sparks: [] }; const block = (x, y) => D.blocks[Math.min(NB - 1, Math.max(0, (y / B) | 0)) * NB + Math.min(NB - 1, Math.max(0, (x / B) | 0))];
  const W = (S.dress = createDress(D, S)); const lampAt = (x, y) => (x * 3 + y * 5) % 13 === 0;
  S.rebuild = () => { const p = S.park; for (const b of D.blocks) for (const q of Object.values(b)) q.clear(); const map = new Uint8Array(N * N * 4), yard = p.yards();
    for (let i = 0; i < N * N; i++) { map[i * 4] = land[i]; map[i * 4 + 1] = p.path[i] || yard[i] ? 255 : 0; map[i * 4 + 2] = map[i * 4 + 1] && puddle(i % N, (i / N) | 0) ? 255 : 0; } W.begin(map); D.setMap(map);
    const stand = (k, x, y, h = 0, kind = 0, f = 0) => { const b = block(x, y); const big = BIG.has(k); b.s.add(x, h, y, f, ID[k], kind + (big ? 8 : 0) + 16 * W.row(k, x, y)); if (big) b.c.add(x, 0, y, 0, SH[k]); };
    for (const w of WONDERS) { if (W.wonder(w)) continue; stand(w.k, w.x, w.y, 0, 0); if (p.open[w.z]) block(w.x, w.y).l.add(w.x, 1, w.y, w.k === 'lighthouse' ? 7 : 4, 0.8); }
    GIANTS.forEach((g, z) => { if (g && !p.open[z] && LIVES.has(g.k)) block(...mid(g)).c.add(mid(g)[0], 0, mid(g)[1], 0, SH[g.k]); else if (g && !p.open[z]) stand(`${g.k}.e`, ...mid(g)); });
    for (const w of p.grows()) { const k = W.plant(w); if (k) stand(k, w.x, w.y); }
    for (const t of p.things) { const x = (t.c % N) + 0.5, y = ((t.c / N) | 0) + 0.5; stand(spriteOf(t), x, y); W.thing(spriteOf(t), x, y); if (t.k !== 'bin') block(x, y).l.add(x, 0.6, y, 1.9, 0.7); }
    for (const r of p.rides) { const q = RIDES[r.k]; const [x, y] = mid(r); const b = block(x, y); const k = r.k === 'coaster' ? 'station' : r.k; if (ID[k + '.d'] !== undefined) b.d.add(x, 0, y, 0, ID[k + '.d'], 16 * W.deckOf(r)); W.ride(r, k, x, y); b.c.add(x, 0, y, 0, SH[k]); b.l.add(x, 0.8, y, Math.max(q.w, q.h) * 1.1, 0.9); if (k === 'station') b.s.add(x, 0, y, 0.6, ID['station.e'], 8 + 16 * W.rowOf(r)); }
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = at(x, y); if (!lampAt(x, y) || p.path[i] || p.used[i] || !p.open[zone[i]] || land[i] === 3) continue; if (!(p.path[i + 1] || p.path[i - 1] || p.path[i + N] || p.path[i - N])) continue; const b = block(x, y); const lx = x + (p.path[i - 1] ? 0.12 : p.path[i + 1] ? 0.8 : 0.5), ly = y + (p.path[i - N] ? 0.12 : p.path[i + N] ? 0.8 : 0.5); b.s.add(lx, 0, ly, 0, ID.lamp, 0); W.lamp(lx, ly); b.l.add(lx + 0.18, 0.4, ly + 0.18, 2.5, 1); }
    S.clouds = S.clouds.filter((c) => c.go); for (let y = -1; y < N + 1; y += 2) for (let x = -1; x < N + 1; x += 2) { const z = zone[at(Math.min(N - 1, Math.max(0, x)), Math.min(N - 1, Math.max(0, y)))]; if (p.open[z]) continue; const h = 0.9 + rnd(x + 9, y + 9, 5) * 1.0; block(Math.max(0, x), Math.max(0, y)).s.add(x + rnd(x + 9, y + 9, 6), h, y + rnd(x + 9, y + 9, 7), -0.8, ID.cloud, 8); }
    W.end(); for (const b of D.blocks) for (const q of Object.values(b)) q.send(); };
  /** The clouds of an area drift off, up and away. */
  S.blow = (z) => { for (let y = -1; y < N + 1; y += 2) for (let x = -1; x < N + 1; x += 2) if (zone[at(Math.min(N - 1, Math.max(0, x)), Math.min(N - 1, Math.max(0, y)))] === z) S.clouds.push({ x: x + rnd(x + 9, y + 9, 6), h: 0.9 + rnd(x + 9, y + 9, 5), y: y + rnd(x + 9, y + 9, 7), go: 1, s: 0, d: rnd(x, y + 70, 4) }); };
  S.burst = (x, y, n = 26, wide = 1.4) => { for (let i = 0; i < n; i++) { const a = rnd(i, n, 3) * 6.28, v = 0.5 + rnd(i, n, 4); S.sparks.push({ x: x + Math.cos(a) * wide, y: y + Math.sin(a) * wide, h: 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: 2 + rnd(i, n, 5) * 2.2, c: [[1, 0.82, 0.24], [1, 0.42, 0.33], [0.37, 0.77, 0.93], [1, 1, 1]][i % 4], s: 0 }); } };
  /** Everything that moves, at tick t. day: { res, riders }. Gives how many visitors are in the picture. */
  S.moving = (day, t, view, now, dt, look = {}) => { W.live(); const { s, c, d, l } = D.live; s.clear(); c.clear(); d.clear(); l.clear(); D.dots.clear(); const p = S.park; const inView = (x, y, h, m) => { const sx = (x - y) * 32, sy = (x + y) * 16 - h * UP; return sx > view[0] - m && sx < view[2] + m && sy > view[1] - m && sy < view[3] + m; }; let seen = 0;
    // the giants that sleep under the clouds breathe
    GIANTS.forEach((g, z) => { if (g && !p.open[z] && LIVES.has(g.k) && inView(...mid(g), 3, 330)) s.add(mid(g)[0], 0, mid(g)[1], 0, ID[`${g.k}.${sleeping(now)}`], 8); });
    if (S.wake && (S.wake.s += dt) > WAKES) S.wake = null;
    // rides
    p.rides.forEach((r, ri) => { const q = RIDES[r.k]; const [x, y] = mid(r); const kind = look.pick === r.id ? 2 : 0; const cyc = day?.res.round[ri]; const n = cyc ? Math.floor(t / cyc) : 0, ph = cyc ? t - n * cyc : 0; const full = day && t > 0 && t < T + 40 && (day.riders[ri]?.get(n) ?? 0) > 0; const run = full && ph > 3 && ph < cyc - 5;
      if (r.k === 'coaster') { const tr = S.tracks.get(r.id); if (!tr) return; const sec = run || (S.aboard === r.id && ph > 3) ? rideSec(ph, cyc, tr.total) % tr.total : 0; tr.cars ||= [{}, {}, {}]; tr.cars.run = run; for (let i = 0; i < 3; i++) { const w = tr.where(sec, i * 0.72); const c = tr.cars[i]; c.x = w.x; c.y = w.z; c.h = w.h; if (inView(w.x, w.z, w.h, 60)) s.add(w.x, w.h + 0.02, w.z, 0.9, ID[`car${i}.${w.dir}.${w.pitch}`], 8); } return; }
      if (!inView(x, y, r.fixed ? 3 : 1.5, r.fixed ? 330 : 190)) return; let f = 'e'; if (full && ph < cyc - 2) { const m = FR[r.k]; f = run ? Math.floor((ph - 3) * RATE[r.k]) % m : 0; if (r.fixed && run) { const w = Math.floor((ph - 3) * RATE[r.k]) % 6; f = w < 4 ? w : 6 - w; } } if (LIVES.has(r.k)) { const calm = !now; if (S.wake?.k === r.k) f = waking(S.wake.s, now, calm); else if (f === 'e') f = byDay(t, now, calm); } s.add(x, 0, y, 0, ID[`${r.k}.${f}`], 8 + kind + 16 * W.rowOf(r)); });
    // before there is anything to do, the first visitors stand at the gate with Pip
    const eager = (n) => Math.floor(now * 1.5 + n * 1.7) % 5 === 0;
    if (!p.rides.length) for (let n = 0; n < EARLY; n++) { const [x, y] = EARLY_AT[n]; if (!inView(x, y, 0.5, 26)) continue; seen++; const l = V[((rnd(n, 1, p.day) * 6) | 0) * 3 + (n % 3)]; s.add(x, 0, y, 0, eager(n) ? l.cheer : l.stand, 1); }
    // visitors
    if (day) for (const v of day.res.guests) { const w = where(v, t); if (!w) continue; if (!inView(w.x, w.y, 0.5, 26)) continue; seen++; const look_ = V[v.kind * 3 + (v.n % 3)]; let bad = null; for (const b of v.bad) if (t >= b.t - 1 && t < b.t + 70) bad = b; const id = w.pose < 4 ? look_.walk[w.dir][w.pose] : bad ? look_.sad : w.pose === 6 ? (eager(v.n) ? look_.cheer : look_.stand) : w.pose === 5 ? look_.back : t > 1120 ? look_.cheer : look_.stand; const rain = look.rain > 0.1; let hop = 0;
      // a penguin or a duckling in a puddle: small hops on the spot of its own way, and water flies up when it lands
      if (v.coat === 'splash' && look.wet > 0.35 && !bad && puddle(w.x | 0, w.y | 0)) { const u = now ? (now * 1.5 + v.n * 0.37) % 1 : 0.8; const a = Math.min(1, u / 0.55); hop = 0.62 * a * (1 - a); if (u > 0.55) { const q = (u - 0.55) / 0.45; for (let i = 0; i < 6; i++) { const g = i * 1.05 + v.n, r = 0.1 + q * 0.24; D.dots.add(w.x + Math.cos(g) * r, 0.05 + 0.95 * q * (1 - q), w.y + Math.sin(g) * r, 2, i % 2 ? [0.93, 0.98, 1] : [0.55, 0.8, 0.95]); } } }
      s.add(w.x, hop, w.y, 0, hop > 0.02 && w.pose > 3 ? look_.cheer : id, 1); if (!(rain && v.coat === 'brolly') && !hop) W.wears(v, w, view); if (rain && v.coat === 'brolly') s.add(w.x, 0.36, w.y, 0.35, v.n % 2 ? ID.brolr : ID.brolb, 9); else if (v.n % 11 === 3) s.add(w.x + 0.1, 0.28, w.y - 0.1, 0.1, v.n % 2 ? ID.balloonr : ID.balloonb, 1); else if (v.food && t > v.food && t < v.food + 26) s.add(w.x + 0.12, 0.2, w.y + 0.12, 0.3, ID.cone, 9);
      if (bad) s.add(w.x, 0.72, w.y, 3, ID['b.' + bad.k], 12); }
    if (day) for (const q of day.res.litter) if (t >= q.t) { const x = (q.c >> 2) % N + (q.c & 1 ? 0.9 : 0.1), y = ((q.c >> 2) / N | 0) + (q.c & 2 ? 0.12 : 0.88); if (inView(x, y, 0, 10)) s.add(x, 0, y, 0, ID.paper, 1); }
    // Pip, who keeps an eye on things beside the avenue
    const pip = look.pip ?? [29.6, 60.2]; s.add(pip[0], 0, pip[1], 0, ID[look.happy ? `pip.jump${Math.floor(now * 7) % 8}` : `pip.idle${Math.floor(now * 2.2) % 6}`] ?? ID['pip.idle0'], 0); if (!look.happy) W.pip(pip[0], pip[1]);
    if (look.ghost) { const g = look.ghost; const k = g.k; s.add(g.x, 0, g.y, 0, ID[k], 10); }
    for (const q of S.clouds) { q.s += dt; const u = Math.max(0, q.s - q.d); const h = q.h + u * u * 2.6; if (h > 16) q.dead = true; else s.add(q.x + u * 0.8, h, q.y - u * 0.8, 2 + u * 2, ID.cloud, 8); } S.clouds = S.clouds.filter((q) => !q.dead);
    S.sparks = S.sparks.filter((q) => (q.s += dt) < 1.1); for (const q of S.sparks) D.dots.add(q.x + q.vx * q.s, Math.max(0, q.h + q.vh * q.s - 3.4 * q.s * q.s), q.y + q.vy * q.s, 3, q.c);
    if (t > 1118 && t < 1236) fireworks(t); for (const q of look.line ?? []) D.dots.add(q[0], 0.1, q[1], 5, [1, 1, 1]);
    W.sent(); s.send(); c.send(); d.send(); l.send(); return seen; };
  const PLAIN = [[1, 0.82, 0.3], [1, 0.45, 0.5], [0.5, 0.85, 1], [0.8, 0.62, 1], [0.6, 1, 0.65]];
  /** The fireworks follow the sun as well: turn it back and they go back into their rockets. */
  function fireworks(t) { const own = W.show(); for (let k = 0; k < 44; k++) { const t0 = 1120 + k * 2.4 + rnd(k, 1, 6) * 2; const u = (t - t0) / 2; if (u < 0 || u > 5.4) continue; const x = 20 + rnd(k, 2, 6) * 26, y = 24 + rnd(k, 3, 6) * 26, top = 6 + rnd(k, 4, 6) * 2.5;
    if (u < 1.2) { for (let i = 0; i < 7; i++) { const f = Math.max(0, u - i * 0.05) / 1.2; D.dots.add(x + Math.sin(f * 9 + k) * 0.05, top * (1 - (1 - f) * (1 - f)), y, i ? 3 : 5, [1, 0.88 - i * 0.05, 0.6 - i * 0.06], 0.9 - i * 0.12); } continue; }
    const v = (u - 1.2) / 4.2, B_ = BURST[k % 3 < 2 && own ? own : 'round'](k, W.sparks() ?? PLAIN), size = (B_.size ?? 2.4) + rnd(k, 5, 6) * 0.6; D.live.l.add(x, 0, y, 7, 0.6 * (1 - v));
    B_.at.forEach(([a, b, col, long = 1], i) => { const end = 0.62 + rnd(i, k, 8) * 0.38; for (let j = 0; j < 1 + B_.tail * long; j++) { const w = v - j * (0.018 + v * 0.028); if (w < 0 || w > end) continue; const out = size * (1 - (1 - w) ** 4), fall = B_.fall * w * w * w * (0.8 + rnd(i, k, 9) * 0.6); const left = 1 - w / end; if (left < 0.45 && (i * 7 + Math.floor(t * 5)) % 3 === 0) continue; /* the last of it twinkles */
      const c = v < 0.07 ? [1, 1, 0.94] : col.map((q, n) => q * (1 - (j * 0.09 + (1 - left) * 0.25) * [0.35, 0.9, 1.2][n])); D.dots.add(x + a * out * 0.7071, top + b * out - fall, y - a * out * 0.7071, j ? 4 : v < 0.4 ? 8 : v < 0.7 ? 6 : 4, c, Math.min(0.9, left * 2.8) * (1 - j / (2.5 + B_.tail * long))); } }); } }
  return S; }
