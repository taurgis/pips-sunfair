// The whole day, worked out in order of time. Whoever decides at tick t knows only what exists and what is reserved at t,
// so what happened before a change stays exactly the same.
import { N, T, NEVER, goal, makeWays, rnd, spot, tileOf } from './ways.js';
import { GAP, LAG, PACE, ROW, makeLine } from './line.js';
import { makeStall } from './stall.js';
import { R, booklet, nerveOf, sees } from './rules.js';
import { life } from './visitor.js';
import { friends } from './friends.js';
export { HOT } from './visitor.js';
export const EARLY = 10, CHANGE = 10;
export const EARLY_AT = [[30.62, 60.5], [34.38, 60.5], [30.62, 60.95], [34.38, 60.95], [30.62, 61.4], [34.38, 61.4], [30.2, 60.72], [34.8, 60.72], [30.2, 61.2], [34.8, 61.2]];
const born = (x) => x.opens ?? 0, gone = (x) => x.closes ?? NEVER;

/** What is there: the lines, stalls and seats, and from when a tile has a bin, shade or a roof near it. */
function lay(park) {
  const { rides, things } = park;
  const lines = rides.map((r) => { const east = r.out % N > r.gate % N, l = makeLine(r, { x: r.x, y: r.y, east }); return { ...l, q: [], held: 0, loose: 0, settled: 0, tail: 0, last: 0, doors: new Set(), inn: goal(r.gate, east ? 8 : 4), out_: goal(r.out, east ? 4 : 8), rounds: [], cyc: r.len + CHANGE }; });
  const side = (s) => { const a = s.gate % N, b = (s.gate / N) | 0, x = s.f % N, y = (s.f / N) | 0; return goal(s.gate, x > a ? 6 : x < a ? 9 : y > b ? 3 : 12); };
  const stalls = things.map((s) => (s.f === undefined ? null : { to: side(s), ...makeStall(s) }));
  const seats = things.map((s) => (s.k === 'bench' ? [0, 1].map((k) => { const y = (s.c / N) | 0, g = (s.gate / N) | 0, x = s.c % N, a = s.gate % N; const q = y < g ? [3, 2][k] : y > g ? [0, 1][k] : x > a ? [2, 1][k] : [3, 0][k]; const [u, v] = spot((s.gate << 2) | q); return { to: goal(s.gate, 1 << q), who: null, x: u + (x - a) * 0.52, y: v + (y - g) * 0.52 }; }) : null));
  const after = () => new Int32Array(N * N).fill(NEVER), bins = after(), shade = after(), roof = after();
  const spread = (z, c, r, t) => { const x = c % N, y = (c / N) | 0; for (let v = Math.max(0, y - r); v <= Math.min(N - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(N - 1, x + r); u++) z[v * N + u] = Math.min(z[v * N + u], t); };
  for (const c of park.trees ?? []) spread(shade, c, 2, 0);
  for (const s of things) { const t = born(s); if (s.k === 'bin') spread(bins, s.c, 4, t); if (s.k === 'tree') spread(shade, s.c, 3, t); if (s.k === 'tent') { spread(shade, s.c, 4, t); spread(roof, s.c, 3, t); } }
  return { lines, stalls, seats, bins, shade, roof }; }

/** One heap in order of time, then of number. */
function makeHeap() { const h = [], before = (a, b) => a.t < b.t || (a.t === b.t && a.n < b.n); return { get length() { return h.length; },
  add(e) { let i = h.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (!before(h[i], h[p])) break; const z = h[i]; h[i] = h[p]; h[p] = z; i = p; } },
  next() { const top = h[0], e = h.pop(); if (h.length) { h[0] = e; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && before(h[c + 1], h[c])) c++; if (!before(h[c], h[i])) break; const z = h[i]; h[i] = h[c]; h[c] = z; i = c; } } return top; } }; }

/** park: { opens, closes (Int32Array for each tile), rides [{ id, k, w, h, f, cap, len, wild, x, y, gate, out, opens, closes }], things [{ k, c, gate, f, opens, closes }], trees, gates, guests, sights, bench } */
export function plan(park, { day = 1, heat = 0, rain = null, early = 1, families = 0, walkers = null, regulars = [] } = {}) {
  const ways = makeWays(park.opens, park.closes), { rides, things } = park, L = lay(park), { lines, stalls, bins } = L, heap = makeHeap();
  const guests = [], missed = [], paper = [], why = {}, count = { lost: 0, sat: 0, roamed: 0, held: 0, outside: 0, again: 0 };
  const slack = (l, t) => { if (l.loose && t >= l.settled) { l.held -= l.loose; l.loose = 0; } }; // those who boarded still fill places until the line has moved up
  /** Paper is dropped some steps after eating, unless a bin comes first. */
  function litter(v, l) { if (!v.paper) return; let last = null;
    for (let i = 0; i < l.cells.length; i++) { const t = l.a + i; if (bins[l.cells[i] >> 2] <= t) { v.paper = 0; (v.bins ??= []).push(t); return; } if (t > v.paper + 30 && last) break; last = [t, l.cells[i]]; if (t > v.paper + 30) break; }
    if (!last || l.b < v.paper) return; v.paper = 0; const x = { t: last[0], c: last[1], g: v.n, until: NEVER }; paper.push(x); missed.push({ k: 'litter', t: x.t, c: x.c >> 2, g: v.n, i: 0 }); }
  const D = { ...L, ways, rides, things, park, count, why, heat, rain, day, missed, litter, slack, born, gone };
  /** Wakes somebody. An older alarm of the same one no longer counts. */
  const go = (v, word) => { const y = v.run.next(word); v.alarm = (v.alarm ?? 0) + 1; if (!y.done && typeof y.value === 'number') heap.add({ t: y.value, n: v.n, v, alarm: v.alarm }); };

  /** A ride: every round it takes the first ones in the line, and the others move up. */
  function round(i, t) { const l = lines[i], r = rides[i], shut = gone(r) <= t; slack(l, t); const on = []; let k = 0;
    while (l.q.length && l.q[0].leg.there <= t && (shut || k + l.q[0].v.m <= r.cap)) { on.push(l.q[0]); k += l.q.shift().v.m; }
    let seat = 0, p = 0, last = Math.max(t - LAG, shut ? l.last : 0); const up = (e, to) => { const s = Math.max(e.leg.there, last + LAG); e.leg.moves.push([s, to]); last = s + (e.v.m - 1) * LAG; }; // the front goes first, the next one a moment later
    for (const e of on) { up(e, -1); e.seat = seat; seat += e.v.m; }
    if (k) { for (const e of l.q) { up(e, p); p += e.v.m; } l.tail = Math.max(t < l.settled ? l.tail : 0, k + p); l.last = last; l.settled = Math.max(shut ? l.settled : 0, Math.ceil(last + (k * GAP + 2 * ROW) / PACE)); for (const e of l.q) e.leg.there = Math.max(e.leg.there, l.settled - 1); }
    l.loose += k; if (!shut) l.rounds.push([t, k, l.q.reduce((a, e) => a + e.v.m, 0)]); for (const e of on) go(e.v, shut ? { t: Math.max(t, Math.ceil(e.leg.moves.at(-1)[0] + (l.far(e.leg.moves.at(-2)?.[1] ?? e.leg.p) + 0.3) / PACE)), shut } : { t, seat: e.seat });
    if (shut) l.clear = t; const at = gone(r) > t ? Math.min(t + l.cyc, Math.max(t + 1, gone(r) > t + l.cyc ? NEVER : t + l.cyc)) : t + 10; if (shut ? l.held > l.loose : t + l.cyc < T + 160) heap.add({ t: at, n: -1000 + i, ri: i }); }
  /** Something goes: whoever was on the way to that ride, or still had to cross that path, chooses again from where they are. */
  function goes(t) { const shut = (v, l) => (l.then?.ride !== undefined && gone(rides[l.then.ride]) === t) || (l.then?.stall !== undefined && gone(things[l.then.stall]) === t) || crosses(l, t);
    // whoever has not left yet does so at its first step: until then it stands in a safe place
    for (const v of guests) if (v.going && v.going.b > t + 1 && shut(v, v.going)) { const a = Math.max(t, v.going.a); if (a === t) go(v, { again: t }); else heap.add({ t: a, n: v.n, v, alarm: v.alarm, word: { again: a } }); }
    for (const w of team.list) if (w.round && crosses(w.round, t)) team.again(w, Math.max(t, w.round.a)); }
  /** A new ride: the nearest ones who walk to another ride in sight of it, and would like it, turn round at once. So a child sees an answer to what it built. */
  function comes(i, t) { const r = rides[i], l = lines[i], near = []; for (const v of guests) { const o = v.going; if (!o || o.a > t || o.b <= t + 4 || o.then?.ride === undefined || !sees(v, r)) continue; const c = o.cells[t + 1 - o.a], d = ways.away(goal(c >> 2, 1 << (c & 3)), l.inn, t); if (d < R.sight) near.push([d, v.n, v]); }
    near.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let m = 0; for (const [, , v] of near) { if ((m += v.m) > r.cap) break; go(v, { again: t }); } }
  const crosses = (l, t) => { for (let i = Math.max(0, t + 1 - l.a); i < l.cells.length; i++) if (park.closes[l.cells[i] >> 2] === t) return true; return false; };

  // ---- who comes ----
  const enter = (n, m, from, k = NEVER) => { const first = k < EARLY && m === 1 && !families, kind = Math.floor(rnd(n, 1, day) * 6), nerve = nerveOf(n, kind, day), gate = goal(park.gates[n % park.gates.length]); if (first) from = 4 + k * 3;
    const v = { n, m, kind, nerve, party: n, from, gate, start: first ? goal(Math.floor(EARLY_AT[k][1]) * N + (k % 2 ? 33 : 31), k % 2 ? 4 : 8) : gate, early: first ? EARLY_AT[k] : null, until: Math.floor(T * (rnd(n, 3, day) < 0.7 ? 0.93 + rnd(n, 8, day) * 0.05 : 0.7 + rnd(n, 8, day) * 0.2)), legs: [], missed: [], roam: null, going: null, arrive: null, end: 0, idle: 0, lead: 0, ready: 0, paper: 0, fits: null, leave: null, been: [], sat: [], wish: null, waited: [], rides: 0, cool: 0,
      dry: rnd(n, 9, day) < 0.5 || kind === 5 || kind === 2, want: { hungry: from + 130 + Math.floor(rnd(n, 4, day) * 300), thirsty: from + 90 + Math.floor(rnd(n, 5, day) * 330), wc: NEVER } };
    v.book = booklet(n, nerve, rides.map((r, i) => ({ i, id: r.id, wild: r.wild, t: born(r) })).filter((q) => q.t <= from)); guests.push(v); if (first) { const c = (tileOf(v.start) << 2) | (k % 2 ? 2 : 3); v.fits = (a) => ways.free(c, a - 3, 3); v.leave = (a) => ways.hold(c, a - 3, 3); } v.run = life(v, D); heap.add({ t: from, n, v, alarm: undefined }); };
  const sizeOf = (n, most) => (families && rnd(n, 60, day) < families ? Math.min(most, 2 + Math.floor(rnd(n, 61, day) * R.family)) : 1); let n = 0;
  for (let k = 0; k < park.guests; n++) { const m = sizeOf(n, park.guests - k), f = k / park.guests; enter(n, m, 6 + Math.floor(f * Math.sqrt(Math.sqrt(f)) * T * 0.42 * early), k); k += m; }
  // regular guests: visitors like everybody, with a face, a nerve and a wish of their own
  regulars.forEach((g, i) => { enter(n++, 1, 20 + i * 6); Object.assign(guests[guests.length - 1], { guest: g.name, kind: g.kind, nerve: g.nerve, until: Math.floor(T * 0.96), wish: { ...g.wish } }); });
  // a ride that is put down during the day brings visitors of its own, who come after it
  rides.forEach((r, i) => { if (born(r) > 0 && park.brings) for (let k = 0; k < park.brings; n++) { const m = sizeOf(1000 * (i + 1) + k, park.brings - k); enter(n, m, born(r) + 10 + k * R.apart); k += m; } });

  rides.forEach((r, i) => { heap.add({ t: Math.ceil(Math.max(1, born(r)) / lines[i].cyc) * lines[i].cyc, n: -1000 + i, ri: i }); });
  for (const t of new Set([...rides, ...things].map(gone).concat([...park.closes]).filter((t) => t > 0 && t < NEVER))) heap.add({ t, n: -3000, goes: 1 });
  rides.forEach((r, i) => { if (born(r) > 0) heap.add({ t: born(r), n: -2000 + i, comes: i }); });
  const team = friends({ park, ways, paper, rides, lines, things, day, many: walkers ?? park.bench ?? 0, add: heap.add, born });
  const run = (function* () { for (let k = 1; heap.length; k++) { const e = heap.next(); if (e.v) { if (e.alarm === e.v.alarm) go(e.v, e.word); } else if (e.w) { if (e.alarm === e.w.alarm) team.turn(e.w, e.t); } else if (e.goes) goes(e.t); else if (e.comes !== undefined) comes(e.comes, e.t); else round(e.ri, e.t); if (k % 64 === 0) yield; } })();
  return { step: () => !run.next().done, end() { while (this.step()); return this.result(); },
    result() { for (const v of guests) { delete v.run; for (const l of v.legs) delete l.then; } missed.sort((a, b) => a.t - b.t || a.g - b.g || a.i - b.i); return { guests, missed, paper, lines, stalls, friends: team.list, why, count, shade: L.shade, maps: ways.maps, cells: ways.P * 4 }; } };
}
