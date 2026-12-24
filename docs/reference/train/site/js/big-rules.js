// The rules of a big park. A whole day is worked out ahead, visitor by visitor, so every moment can be drawn directly.
// No chance, no DOM, no Three.js: the same park always gives the same day.
//
// Everybody walks at one speed over quarter tiles and keeps to the right. A tile is a small roundabout:
//   3 NW | 2 NE      SW goes on to SE or leaves to the south, SE to NE or to the east,
//   0 SW | 1 SE      NE to NW or to the north, NW to SW or to the west.
// Nobody can meet head-on, and one quarter holds one visitor per tick. Waiting is done beside the path.
export const N = 64, T = 1200; // tiles, ticks in a day (8:00 to 20:00)
export const clock = (t) => { const m = 480 + Math.floor(t * 0.6 / 5) * 5; return `${(m / 60) | 0}:${String(m % 60).padStart(2, '0')}`; };
export const tick = (h) => (h - 8) * 100; // the hour, as a tick
export const HOT = [tick(12.5), tick(16)];
export const at = (x, y) => y * N + x;
export const spot = (c) => { const q = c & 3, i = c >> 2; return [(i % N) + (q === 1 || q === 2 ? 0.75 : 0.25), ((i / N) | 0) + (q < 2 ? 0.75 : 0.25)]; };
/** A fixed number between 0 and 1 for a name and a few numbers. */
export const rnd = (a, b = 0, c = 0) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

/** wild: 0 calm to 2 wild. A round lasts len ticks and takes cap visitors; between two rounds is time to change. */
export const RIDES = { // w, h: the lot, with a yard in front where they wait. cx, cy: the middle of the ride. f: how far its front comes
  carousel: { w: 3, h: 4, cy: 1.5, f: 2.88, cap: 8, len: 50, wild: 0 }, train: { w: 5, h: 4, cy: 1.5, f: 2.88, cap: 8, len: 56, wild: 0 }, cups: { w: 3, h: 4, cy: 1.5, f: 2.88, cap: 9, len: 40, wild: 1 }, wheel: { w: 4, h: 3, cy: 1.2, f: 1.67, cap: 12, len: 60, wild: 0 }, boat: { w: 4, h: 3, cy: 1.1, f: 1.92, cap: 10, len: 40, wild: 2 },
  gelephant: { w: 5, h: 6, cx: 2.8, cy: 3.05, f: 5.24, cap: 14, len: 60, wild: 0 }, gturtle: { w: 6, h: 7, cy: 2.7, f: 6.05, cap: 16, len: 64, wild: 0 }, goctopus: { w: 5, h: 8, cy: 3.58, f: 7.15, cap: 14, len: 50, wild: 1 }, ggiraffe: { w: 4, h: 5, cx: 2.1, cy: 2.55, f: 4.12, cap: 10, len: 30, wild: 1 }, ggoat: { w: 4, h: 4, cx: 2.05, cy: 1.65, f: 3.03, cap: 10, len: 36, wild: 2 },
  moon: { w: 8, h: 8, cx: 4, cy: 3.4, f: 6.5, cap: 18, len: 86, wild: 1 }, bottle: { w: 8, h: 6, cx: 3.9, cy: 2.35, f: 4.55, cap: 10, len: 86, wild: 1 }, clock: { w: 5, h: 6, cy: 2.0, f: 4.8, cap: 8, len: 40, wild: 0 },
  pond: { w: 5, h: 4, cy: 1.5, f: 2.88, cap: 8, len: 60, wild: 0 }, octopus: { w: 4, h: 5, cy: 2, f: 3.85, cap: 10, len: 44, wild: 1 }, turtle: { w: 3, h: 4, cy: 1.45, f: 2.98, cap: 8, len: 50, wild: 0 }, frog: { w: 2, h: 3, cy: 1, f: 1.68, cap: 6, len: 34, wild: 2 }, giraffe: { w: 3, h: 4, cy: 1.3, f: 2.98, cap: 6, len: 24, wild: 1 }, coaster: { w: 4, h: 3, cy: 1, f: 1.83, cap: 12, len: 60, wild: 2 },
};
/** Where the middle of a ride stands. */
export const mid = (r) => { const q = RIDES[r.k]; return [r.x + (q.cx ?? q.w / 2), r.y + q.cy]; };
export const STALLS = { food: 'hungry', drink: 'thirsty', wc: 'wc' };
/** So many stand at the gate before it opens. */
export const EARLY = 10;
/** Where they stand: on both sides of the avenue, just inside the gate, with Pip. */
export const EARLY_AT = [[30.62, 60.5], [34.38, 60.5], [30.62, 60.95], [34.38, 60.95], [30.62, 61.4], [34.38, 61.4], [30.2, 60.72], [34.8, 60.72], [30.2, 61.2], [34.8, 61.2]];
const CHANGE = 10, REACH = 40, ROOM = 5; // ticks to get on and off, cells somebody walks for a stall, places in front of one
const DX = [0, 1, 0, -1], DY = [1, 0, -1, 0], INTO = [3, 0, 1, 2]; // leaving quarter q: which way, and the quarter where you arrive

/** park: { path: Uint8Array(N*N), rides: [{ id, k, x, y, gate, out }], things: [{ k, c, gate }], gates: [tile], guests } ; gate and out are path tiles. */
/** What somebody does about rain: 'splash' for penguins and ducklings, who like puddles, 'brolly' for half of the others, who saw it coming, or nothing. */
export const coat = (g, kind, day) => (kind === 2 || kind === 5 ? 'splash' : rnd(g, 9, day) < 0.5 ? 'brolly' : null);
/** What a day gives: one heart for everybody who had a ride, and two more for who missed nothing. */
export const hearts = (res) => { const bad = new Set(res.trouble.map((x) => x.g)); let n = 0; for (const v of res.guests) if (v.legs.some((l) => l.k === 'ride' || l.fun)) n += bad.has(v.n) ? 1 : 3; return n; };
/** Tiles that hold a puddle after rain: never two side by side, so they stay puddles. */
const low = (x, y) => rnd(x + 3, y + 3, 21) < 0.2;
export const puddle = (x, y) => low(x, y) && !low(x - 1, y) && !low(x, y - 1) && !low(x - 1, y - 1) && !low(x + 1, y - 1);
// heat, rain: the weather. bold, early, eat: other sorts of visitors. deeds: what a giant does at some moment: { k: 'cool' or 'roof', x, y, r, t }.
export function plan(park, { heat = 0, rain = null, day = 1, bold: B = [0, 2.4], early = 1, eat = 1, deeds = [] } = {}) {
  const { path, rides, things } = park; const idx = new Int32Array(N * N).fill(-1); let P = 0; for (let i = 0; i < N * N; i++) if (path[i]) idx[i] = P++;
  const occ = new Uint32Array(Math.ceil(P * 4 * (T + 460) / 32)); const L = T + 460; // one bit for each quarter and tick
  const bit = (c, t) => (idx[c >> 2] * 4 + (c & 3)) * L + t; const taken = (c, t) => { const b = bit(c, t); return (occ[b >>> 5] >>> (b & 31)) & 1; }; const take = (c, t) => { const b = bit(c, t); occ[b >>> 5] |= 1 << (b & 31); };
  const step = (c, turn) => { const q = c & 3, i = c >> 2; if (turn) return (i << 2) | ((q + 1) & 3); const x = i % N + DX[q], y = ((i / N) | 0) + DY[q]; if (x < 0 || y < 0 || x >= N || y >= N) return -1; const j = y * N + x; return path[j] ? (j << 2) | INTO[q] : -1; };
  // ---- how far it is to every goal, worked out once for each and only when somebody asks ----
  // A goal is a tile and which of its quarters count: only those beside the yard, so nobody cuts through who walks past.
  const goal = (tile, tx, ty) => tile | (tx > 0 ? 6 : tx < 0 ? 9 : ty > 0 ? 3 : ty < 0 ? 12 : 15) << 12; const TILE = 4095;
  const toYard = (r, tile) => { const x = tile % N, y = (tile / N) | 0, q = RIDES[r.k]; return y >= r.y + q.h ? goal(tile, 0, -1) : x < r.x ? goal(tile, 1, 0) : goal(tile, -1, 0); }; const ins = rides.map((r) => toYard(r, r.gate)), outs = rides.map((r) => toYard(r, r.out));
  const stop = things.map((s) => (s.f === undefined ? s.gate | 15 << 12 : goal(s.gate, (s.f % N) - (s.gate % N), ((s.f / N) | 0) - ((s.gate / N) | 0))));
  const fields = new Map(); const line = new Int32Array(P * 4);
  function field(to) { let f = fields.get(to); if (f) return f; const tile = to & TILE; f = new Int16Array(P * 4).fill(32000); let a = 0, b = 0; for (let q = 0; q < 4; q++) if (to >> 12 & 1 << q) { f[idx[tile] * 4 + q] = 0; line[b++] = (tile << 2) | q; }
    while (a < b) { const c = line[a++], q = c & 3, i = c >> 2, d = f[idx[i] * 4 + q] + 1; const put = (e) => { const k = idx[e >> 2] * 4 + (e & 3); if (f[k] > d) { f[k] = d; line[b++] = e; } }; put((i << 2) | ((q + 3) & 3)); const w = (q + 3) & 3; const x = i % N - DX[w], y = ((i / N) | 0) - DY[w]; if (x >= 0 && y >= 0 && x < N && y < N && path[y * N + x]) put(((y * N + x) << 2) | w); }
    fields.set(to, f); return f; }
  const dist = (c, tile) => field(tile)[idx[c >> 2] * 4 + (c & 3)];
  let tries = 0;
  // ---- the little trains: their crossings are taken before anybody walks, so everybody times their way ----
  const trains = (park.trains ?? []).map((q) => ({ ...q.make(), id: q.id })); for (const q of trains) { q.closed((i, u) => { if (u < L && idx[i] >= 0) for (let k = 0; k < 4; k++) { take((i << 2) | k, u); } }); q.goals = q.gate.map((g) => g.tile | 1 << (12 + g.in)); q.outs = q.gate.map((g) => g.tile | 1 << (12 + g.out)); }
  const reach = (a, b) => { const f = field(b), i = idx[a & TILE] * 4; let m = 32000; for (let k = 0; k < 4; k++) if (a >> 12 >> k & 1 && f[i + k] < m) m = f[i + k]; return m; };
  // what a ride by train feels like, on average: half a wait, and sitting counts for half
  for (const q of trains) { const n = q.goals.length, V = q.visits; q.feel = q.goals.map((_, a) => q.goals.map((_, b) => { const i = V.findIndex((x, k) => x.stop === a && k >= 0), j = V.findIndex((x, k) => k > i && x.stop === b), i2 = V.findIndex((x, k) => k > i && x.stop === a); return i < 0 || j < 0 || i2 < 0 ? 900 : Math.min(60, (V[i2].arr - V[i].arr) / 2) * 0.6 + (V[j].arr - V[i].arr) * 0.5 + 10; })); void n; }
  const feels = (here, to, walkd) => { let m = walkd; for (const q of trains) for (let a = 0; a < q.goals.length; a++) { const da = reach(here, q.goals[a]); if (da > m) continue; for (let b = 0; b < q.goals.length; b++) if (a !== b) { const z = (da + q.feel[a][b] + reach(q.outs[b], to)) * 1.15; if (z < m) m = z; } } return m; };
  /** The best way by train from here to there, when that is quicker than walking. */
  const byTrain = (here, to, t) => { if (!trains.length) return null; const d0 = reach(here, to); if (d0 < 36) return null; let best = null; for (const q of trains) for (let a = 0; a < q.goals.length; a++) { const da = reach(here, q.goals[a]); if (da > d0 * 0.6) continue; for (let b = 0; b < q.goals.length; b++) { if (a === b) continue; const db = reach(q.outs[b], to); if (da + db > d0 * 0.7) continue; const n = q.next(a, b, t + da + 2); if (!n) continue; const end = n.to + db; if (end < t + d0 + 25 && /* sitting is worth something too */ (!best || end < best.end)) best = { q, a, b, end }; } } return best; };
  /** Walks from the edge of tile a to tile b, leaving at t or as soon as there is room. Gives [start, cells]. */
  function walk(g, from, b, t, latest = t + 90, off = null, on = null) { // off: may they step onto the path at that tick; on: may they step off it
    if (from === b) return { t, cells: [] }; const a = from & TILE, side = from >> 12; const f = field(b); const way = [];
    for (let s = t; s < latest && s < L - 150; s++) for (let q0 = 0; q0 < 4; q0++) { tries++; let c = (a << 2) | ((q0 + g) & 3); if (!(side >> (c & 3) & 1)) continue; if (f[idx[a] * 4 + (c & 3)] > 30000) return null; if (q0 && side === 15 && f[idx[a] * 4 + (c & 3)] > f[idx[a] * 4 + (((c & 3) + 1) & 3)] + 1) continue; if (taken(c, s) || (off && (taken(c, s - 1) || !off(s)))) continue; way.length = 0; way.push(c); let u = s, ok = true;
      while (f[idx[c >> 2] * 4 + (c & 3)] > 0) { u++; if (u >= L) { ok = false; break; } const r = step(c, 1), o = step(c, 0); const dr = f[idx[r >> 2] * 4 + (r & 3)], do_ = o < 0 ? 32001 : f[idx[o >> 2] * 4 + (o & 3)]; let n = dr < do_ || (dr === do_ && ((g + u) & 1)) ? r : o; if (taken(n, u)) { n = n === r ? o : r; if (n < 0 || taken(n, u) || f[idx[n >> 2] * 4 + (n & 3)] > Math.min(dr, do_) + 4) { ok = false; break; } } c = n; way.push(c); if (way.length > 700) { ok = false; break; } }
      if (ok && on && (taken(c, u + 1) || !on(u))) ok = false; if (ok) { for (let k = 0; k < way.length; k++) take(way[k], s + k); /* who steps between the path and what is beside it needs the quarter one tick more */ if (off) take(way[0], s - 1); if (on) take(c, u + 1); return { t: s, cells: Int32Array.from(way) }; } }
    return null; }

  // ---- the booklets: who rides what and when. Only the rides decide it, so a stall never changes somebody's day ----
  const seats = rides.map((r) => new Map()); const round = rides.map((r) => { const q = RIDES[r.k]; return (r.len ?? q.len) + CHANGE; });
  const peek = (ri, t) => { const cyc = round[ri]; for (let n = Math.ceil(t / cyc); n * cyc < T - 20; n++) if ((seats[ri].get(n) ?? 0) < RIDES[rides[ri].k].cap) return n * cyc - t; return 500; };
  const seat = (ri, t) => { const cyc = round[ri]; for (let n = Math.ceil(t / cyc); n * cyc < T - 20; n++) { const u = seats[ri].get(n) ?? 0; if (u < RIDES[rides[ri].k].cap) { seats[ri].set(n, u + 1); return { ri, n, seat: u, board: n * cyc, off: n * cyc + cyc - 2 }; } } return null; };
  const XY = (i) => [i % N, (i / N) | 0]; const far = (a, b) => { const [x, y] = XY(a), [u, v] = XY(b); return (Math.abs(x - u) + Math.abs(y - v)) * 2.6 + 8; };
  const count = park.guests ?? 0; const guests = []; const trouble = [], litter = [], stuck = []; const waits = rides.map(() => []); const spots = things.map(() => []);
  const food = things.map((s, i) => ({ ...s, i })); const bins = new Uint8Array(N * N), shade = new Uint8Array(N * N), roof = new Uint8Array(N * N);
  const spread = (m, c, r) => { const [x, y] = XY(c); for (let v = Math.max(0, y - r); v <= Math.min(N - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(N - 1, x + r); u++) m[v * N + u] = 1; };
  for (const c of park.trees ?? []) spread(shade, c, 2); // the trees that grow there by themselves
  for (const s of things) if (s.k === 'bin') spread(bins, s.c, 4); else if (s.k === 'tree') spread(shade, s.c, 3); else if (s.k === 'tent') { spread(shade, s.c, 4); spread(roof, s.c, 3); }
  function* go() {
    for (let g = 0; g < count; g++) {
      const v = { n: g, kind: (rnd(g, 1, day) * 6) | 0, legs: [], sad: [] }; v.coat = coat(g, v.kind, day); guests.push(v); const bold = B[0] + rnd(g, 2, day) * (B[1] - B[0]); const gate = park.gates[g % park.gates.length] | 15 << 12; let t = g < EARLY ? 2 + g * 3 : 6 + Math.floor((g / count) ** 1.25 * T * 0.42 * early), here = g < EARLY ? goal(at(g % 2 ? 33 : 31, Math.floor(EARLY_AT[g][1])), g % 2 ? 1 : -1, 0) : gate; const live = T * (rnd(g, 3, day) < 0.7 ? 0.93 + rnd(g, 8, day) * 0.05 : 0.7 + rnd(g, 8, day) * 0.2);
      let hungry = t + (130 + rnd(g, 4, day) * 300) / eat, thirsty = t + 90 + rnd(g, 5, day) * 330, wc = 1e9; const thirst = heat ? 330 : 1e9; let cool = 0; /* so long a drink helps against the heat */ const been = [];
      const sad = (k, q, c) => { const x = { k, t: Math.round(q), c, g }; trouble.push(x); v.sad.push(x); };
      let aboard = null; // sits in a little train, and gets off when the way on is free
      const board = (q, a, b, fun) => { if (!step1(q.goals[a], 90, (u) => q.next(a, b, u))) return false; const n = q.next(a, b, t), o = q.take(n, t, spot(v.legs.at(-1).cells.at(-1)), q.id); if (fun) o[1].fun = 1; v.legs.push(...o); aboard = { q, j: n.j, seat: n.seat }; t = q.early(n.j, n.seat); here = q.outs[b]; return true; };
      const move = (to, late) => { const w = byTrain(here, to, t); if (w) board(w.q, w.a, w.b); return step1(to, late); };
      const step1 = (to, late, on) => { const w = aboard ? getOff(to, on) : walk(g, here, to, t, t + (late ?? 90), null, on); if (!w) return false; if (w.t > t && !w.off) v.legs.push({ k: 'wait', a: t, b: w.t, c: here & TILE }); v.legs.push({ k: 'walk', a: w.t, cells: w.cells, b: w.t + Math.max(0, w.cells.length - 1) }); t = w.t + Math.max(0, w.cells.length - 1); here = to; return true; };
      /** From the seat onto the path and on, in one go. When there is no room: one halt more, sitting. */
      const getOff = (to, on) => { const { q, seat } = aboard; for (;;) { const j = aboard.j, u = q.early(j, seat), w = walk(g, q.outs[q.visits[j].stop], to, u, u + 60, (s) => q.may(j, seat, s), on); if (w) { const leg = q.leave(j, seat, w.t, q.id), last = v.legs.at(-1); last.b = leg.a; last.j = j; v.legs.push(leg); aboard = null; w.off = true; return w; } const k = q.stay(j, seat); if (k < 0) { stuck.push(g); return null; } aboard.j = k; v.more = (v.more ?? 0) + 1; here = q.outs[q.visits[k].stop]; t = q.early(k, seat); } };
      const serve = (k) => { let best = null, m = REACH; for (const s of food) if (s.k === k && (s.a ?? 0) <= t && t < (s.b ?? 1e9)) { const d = dist((here & TILE) << 2, stop[s.i]); if (d < m && spots[s.i].filter((z) => z[1] > t + d && z[0] < t + d + 16).length < ROOM) { m = d; best = s; } } if (!best) return false; if (!move(stop[best.i])) return false; const used = new Set(spots[best.i].filter((z) => z[1] > t && z[0] < t + 14).map((z) => z[2])); let p = 0; while (used.has(p)) p++; spots[best.i].push([t, t + 14, p]); v.legs.push({ k: 'stall', a: t, b: t + 14, s: best.i, p }); t += 14; return true; };
      while (t < live && rides.length) {
        if (wc < t) { if (!serve('wc')) sad('wc', t, here & TILE); wc = 1e9; }
        if (hungry < t) { if (serve('food')) { v.food = t; let c = null, late = t + 26; v.paper = late; } else sad('hungry', t, here & TILE); hungry = eat > 1 && !v.twice ? (v.twice = 1, t + 330) : 1e9; }
        if (thirsty < t) { if (serve('drink')) { cool = t + 150; if (rnd(g, 6, day) < 0.45) wc = t + 110 + rnd(g, 7, day) * 60; } else sad('thirsty', t, here & TILE); thirsty = t + thirst; }
        // The next ride: what somebody likes and what is not too far. A new ride only calls those who like it.
        let ri = -1, best = -1e9; rides.forEach((r, i) => { const q = RIDES[r.k]; const like = rnd(g, r.id, 17) * 70 - Math.abs(q.wild - bold) * 34 - feels(here, ins[i], far(here & TILE, r.gate)) * 0.55 - (been.includes(i) ? 60 : 0) - (been.at(-1) === i ? 80 : 0) - Math.max(0, peek(i, t + far(here & TILE, r.gate) + 14) - 40) * 0.8; if (like > best) { best = like; ri = i; } });
        if (trains.length) { let q0 = null, a0 = 0; for (const q of trains) q.goals.forEach((c, a) => { const like = rnd(g, 700 + q.id, 17) * 70 - bold * 34 - reach(here, c) * 0.55 - (been.includes(-1 - q.id) ? 80 : 0) + 8; if (like > best) { best = like; q0 = q; a0 = a; } }); if (q0) { been.push(-1 - q0.id); const n = q0.goals.length; if (board(q0, a0, q0.line.closed ? (a0 + n - 1) % n : a0 < n / 2 ? n - 1 : 0, 1)) continue; } }
        const r = rides[ri]; const s = seat(ri, t + Math.min(far(here & TILE, r.gate), (byTrain(here, ins[ri], t)?.end ?? 1e9) - t) + 14); if (!s) break; been.push(ri); const from = t; if (!move(ins[ri])) { v.lost = (v.lost ?? 0) + 1; break; }
        if (v.paper) { drop(v); }
        if (t > s.board) { v.late = (v.late ?? 0) + 1; const z = seat(ri, t); if (!z) break; Object.assign(s, z); }
        v.legs.push({ k: 'queue', a: t, b: s.board, ri, n: s.n, seat: s.seat }); waits[ri].push([t, s.board, g]); const w = s.board - t; if (w > 130) sad('bored', t + 110, r.gate);
        const near = (e) => Math.hypot(e.x - r.gate % N, e.y - ((r.gate / N) | 0)) < e.r; let u0 = Math.max(t, HOT[0], cool), longest = 0; for (const e of deeds) if (e.k === 'cool' && near(e) && e.t > t - 5 && e.t < s.board) { longest = Math.max(longest, e.t - u0); u0 = Math.max(u0, e.t + 60); } longest = Math.max(longest, Math.min(s.board, HOT[1]) - u0);
        if (heat && longest > 75 && !shade[r.gate] && !v.sad.some((x) => x.k === 'hot')) sad('hot', Math.max(t, HOT[0]) + 40, r.gate); if (rain && !v.coat && t < rain[0] + 20 && s.board > rain[0] + 10 && !roof[r.gate] && !deeds.some((e) => e.k === 'roof' && near(e) && rain[0] + 10 >= e.t - 5 && rain[0] + 10 < e.t + 100)) sad('wet', rain[0] + 10, r.gate);
        v.legs.push({ k: 'ride', a: s.board, b: s.off, ri, n: s.n, seat: s.seat, love: rnd(g, r.id, 17) }); t = s.off + 2 + (s.seat >> 2); here = outs[ri]; }
      if (!move(gate, 400)) v.lost = (v.lost ?? 0) + 1; if (v.paper) drop(v); v.home = t; if (g % 8 === 7) yield g; }
  }
  /** Paper goes into a bin on the way, when there is one near within some steps after eating. */
  function drop(v) { const p = v.paper; v.paper = 0; let last = null; for (const l of v.legs) if (l.k === 'walk' && l.b > p - 26) for (let i = 0; i < l.cells.length; i++) { const q = l.a + i; if (q < p - 26) continue; if (bins[l.cells[i] >> 2]) { (v.bins ??= []).push(q); return; } if (q <= p + 30) last = [q, l.cells[i]]; } if (last) { trouble.push({ k: 'litter', t: last[0], c: last[1] >> 2, g: v.n }); litter.push({ t: last[0], c: last[1] }); } }
  const it = go(); return { step: () => !it.next().done, end() { while (this.step()); return this.result(); }, result: () => ({ trains, guests, stuck, trouble: trouble.sort((a, b) => a.t - b.t), litter, waits, spots, round, tries, cells: P * 4, late: guests.reduce((a, v) => a + (v.late ?? 0), 0), lost: guests.filter((v) => v.lost).length }) };
}
