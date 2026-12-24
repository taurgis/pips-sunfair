// One visitor, or one family that stays together (v.m bodies). A generator: it does something, gives the tick at which it has to decide again,
// and goes on from there. day.js wakes everybody in order of time, so what is read here is always what is true at this moment.
//
// Three states. IN: in a safe place (v.roam is null): at the gate, on a bench, at a stall, in a ride. It stays there until it has a way on.
// GOING: on its way to something that is its own already: a place in a line, at a stall, on a bench. ROAMING (v.roam): it walks, may change its
// mind at every step, and holds a way that ends in a safe place all the same.
import { N, T, NEVER, FAR, goal, rnd, spot, tileOf } from './ways.js';
import { GAP, LAG, PACE, ROW, long } from './line.js';
import { FRONT } from './stall.js';
import { NEED, R, choose } from './rules.js';
export const HOT = [450, 800];

export function* life(v, D) {
  const { ways, rides, things, lines, stalls, seats, park, count, why, heat, rain, day } = D, { n, m, legs } = v;
  let now = v.from, t = now, here = v.start; // now: when it decides. t: from when its legs are free
  const say = (l) => { legs.push(l); return l; };
  const lacks = (k) => v.missed.some((q) => q.k === k);
  const miss = (k, at, c) => { if (lacks(k)) return; v.missed.push({ k, t: at, c }); for (let i = 0; i < m; i++) D.missed.push({ k, t: at, c, g: n, i }); };
  const place = () => { const o = v.roam, c = o.cells[Math.max(0, Math.min(o.cells.length - 1, now - o.a))]; here = goal(c >> 2, 1 << (c & 3)); };

  // ---------------------------------------------------------------- walking
  /** Sets out for something. land(tick, cell): is there room then? then: { arrive, undo } for when it gets there, or thinks better of it. Gives false when there is no way now; then nothing has changed. */
  function walk(to, reason, { land = null, then = null, stroll = false } = {}) {
    const o = v.roam, k = o ? now + 1 - o.a : 0; if (o) { if (k >= o.cells.length) return false; ways.cut(o, k, m); }
    const from = Math.max(t + v.lead, v.ready), go = (z) => (o ? ways.onFrom(n, o.cells[k], to, now, now + 1, m, 0, z) : ways.walk(n, here, to, now, from, from + 40, m, 0, v.fits, z));
    const w = stroll ? ways.thenHome(n, v.gate, now, m, 0, go) : go(land);
    if (!w) { if (o) ways.back(o, k, m); return false; }
    if (o) { o.cells = o.cells.slice(0, k + 1); o.b = o.a + k; o.gone = 0; D.litter(v, o); o.then?.undo?.(now); v.roam = null; }
    else { v.leave?.(w.a, w.cells[0]); v.leave = v.fits = null; v.lead = v.ready = 0; }
    const l = say({ k: 'walk', a: w.a, b: w.b, cells: w.cells, why: reason, then });
    if (stroll) { if (w.tail.length > 1) { l.cells = Int32Array.from([...w.cells, ...w.tail.slice(1)]); l.b = l.a + l.cells.length - 1; } v.roam = l; now = t = Math.max(now + 1, w.b - 2); place(); }
    else { D.litter(v, l); v.going = l; t = now = w.b; here = to; }
    return true; }
  /** Nothing worked out: walk on for a while, or wait in the safe place. */
  function pass() { const o = v.roam; if (!o) { t = now = Math.max(t, now) + R.retry; return; }
    now = t = Math.min(now + R.ahead, o.b); place(); if (now < o.b) return;
    v.roam = null; D.litter(v, o); if (o.then) v.arrive = o; else { o.gone = 1; count.outside += m; here = v.gate; } }
  /** On the way there. Something it was going to, or a path it had to cross, may go: then it chooses again from where it is. */
  function* under() { const l = v.going; const word = yield now; v.going = null; if (word?.again === undefined) { yield* l.then.arrive(l); return; } now = t = word.again; v.roam = l; count.again += m; if (now >= l.b) pass(); else place(); }

  // ---------------------------------------------------------------- 1. toilet, food, drink
  const done = { hungry() { v.want.hungry = NEVER; v.paper = t + 26; }, thirsty() { v.want.thirsty = heat ? t + 330 : NEVER; v.cool = t + 150; if (rnd(n, 6, day) < 0.45) v.want.wc = t + 110 + Math.floor(rnd(n, 7, day) * 60); }, wc() { v.want.wc = NEVER; } };
  /** To one of the two nearest stalls. It stands there until it has a way on, and thinks of what comes next while it eats. */
  function eat(need) { const near = []; things.forEach((s, i) => { if (s.k !== NEED[need] || D.born(s) > now || D.gone(s) <= now) return; const a = ways.away(here, stalls[i].to, now); if (a <= R.smell + (m > 1 ? R.asFamily : 0)) near.push([a, i]); });
    near.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [, i] of near.slice(0, m > 1 ? 3 : 2)) { const s = stalls[i]; let p = null, visit = null;
      if (walk(s.to, need, { land: (b) => (p = s.room(b, m)), then: { stall: i, undo: (at) => visit.undo(at), *arrive(w) { const l = say({ k: 'stall', a: t, b: 0, s: i, p: visit.at, why: need }); here = s.to; v.lead = FRONT; v.ready = t + R.serve + FRONT; v.fits = (a) => s.quiet(a - FRONT, a + m); v.leave = (a, c) => { l.b = a; s.go(l.p, a, c); }; done[need](); } } })) { visit = s.book(p, t, v.going.cells.at(-1)); return true; } }
    return false; }

  // ---------------------------------------------------------------- 2. the next ride
  function* line(i, w) { const r = rides[i], l = lines[i], start = t, m0 = l.q.reduce((a, e) => a + e.v.m, 0), at = spot(w.cells.at(-1));
    const late = t < l.settled ? Math.max(0, l.tail - m0) : 0; // the line is still moving up: stand behind it first, then follow
    const leg = say({ k: 'queue', a: t, b: 0, ri: i, p: m0 + late, from: at, moves: [] }); let there = t + long(l.enter(at, m0 + late + m - 1)) / PACE + m - 1; if (t < l.settled) l.tail = m0 + late + m;
    if (late) { const s = Math.max(there, l.last + LAG); leg.moves.push([s, m0]); l.last = s + (m - 1) * LAG; there = l.last + (late * GAP + 2 * ROW) / PACE; l.settled = Math.max(l.settled, Math.ceil(there)); }
    leg.there = there; l.q.push({ v, leg }); const got = yield 'line'; now = t = got.t; leg.b = t; v.waited.push(t - start); const cover = (z) => z[r.gate] <= start;
    if (t - start > R.bored) miss('bored', start + R.bored - 20, r.gate);
    if (heat && Math.min(t, HOT[1]) - Math.max(start, HOT[0], v.cool) > 75 && !cover(D.shade)) miss('hot', Math.max(start, HOT[0]) + 40, r.gate);
    if (rain && !v.dry && start < rain[0] + 20 && t > rain[0] + 10 && !cover(D.roof)) miss('wet', rain[0] + 10, r.gate);
    // the ride went away while they waited: they only walk out by the other door
    const ride = got.shut ? say({ k: 'ride', a: t, b: t, ri: i, shut: 1, why: 'shut' }) : say({ k: 'ride', a: t, b: t + l.cyc - 2, ri: i, seat: got.seat, why: w.why }); if (!got.shut) { v.rides++; if (w.why === 'wish') v.wish.met = t; t = now = t + l.cyc - 2; }
    // out one by one; whoever cannot get onto the path yet stays in a little longer
    here = l.out_; v.lead = l.outTime; v.fits = (a) => { for (let j = 0; j < m; j++) if (l.doors.has(a + j)) return false; return true; };
    v.leave = (a) => { for (let j = 0; j < m; j++) l.doors.add(a + j); ride.b = a - l.outTime; say({ k: 'out', a: a - l.outTime, b: a, ri: i }); }; yield now; }
  function rideNext(only = null) { const from = v.roam ? now : Math.max(t + v.lead, v.ready), list = [];
    rides.forEach((r, i) => { if (D.born(r) > now || D.gone(r) <= now || (only && !only(r))) return; const l = lines[i], steps = ways.away(here, l.inn, now); if (steps > FAR) return; D.slack(l, now); const arrive = from + steps + 6, turn = Math.max(Math.ceil(arrive / l.cyc), Math.ceil(now / l.cyc) + Math.floor((l.held - l.loose) / r.cap)) * l.cyc;
      list.push({ i, id: r.id, wild: r.wild, steps, wait: turn - arrive, full: l.held + m > l.size || turn > T - 20, fresh: D.born(r) > v.from }); });
    const c = only ? list.filter((q) => !q.full).sort((a, b) => a.steps - b.steps || a.i - b.i).map((q) => ({ i: q.i, why: 'wish' }))[0] : choose(v, list); if (!c) return 'none'; const l = lines[c.i];
    if (!walk(l.inn, c.why, { then: { ride: c.i, undo() { l.held -= m; v.been.pop(); why[c.why] -= m; }, *arrive(w) { yield* line(c.i, w); } } })) return 'later';
    v.idle = 0; v.been.push(c.i); l.held += m; why[c.why] = (why[c.why] ?? 0) + m; return 'going'; }

  // ---------------------------------------------------------------- 3. a rest, or a stroll
  function sit(suits = null, why = 'look') { if (m > 1) return false; let seat = null, d = suits ? FAR : 50; things.forEach((s, i) => { if (s.k === 'bench' && (!suits || suits(s)) && D.born(s) <= now && D.gone(s) > now) for (const z of seats[i]) { const a = ways.away(here, z.to, now); if (a < d && !z.who) { d = a; seat = [i, z]; } } }); if (!seat) return false; const [i, z] = seat;
    if (!walk(z.to, why, { then: { undo() { z.who = null; }, *arrive() { count.sat++; v.sat.push(i); const l = say({ k: 'sit', a: t, b: 0, s: i, x: z.x, y: z.y, why }); here = z.to; t = now = t + R.look; v.lead = 1; v.leave = (a) => { l.b = a; z.who = null; }; yield now; } } })) return false; z.who = v; return true; }
  function stroll() { if (++v.idle > 1) miss('bored', t, tileOf(here)); const s = park.sights, to = goal(s[Math.floor(rnd(n, t, 41) * s.length)]);
    if (tileOf(to) !== tileOf(here) && ways.away(here, to, now) < FAR && walk(to, 'look', { stroll: true })) count.roamed += m; else pass(); }

  // ---------------------------------------------------------------- 0. the wish of a regular guest: { ride, from, to } or { sit, by, then: ride }
  /** One wish a day. When its moment is there and the place exists, it comes before everything else; when not, the guest has a day like everybody. */
  function wish() { const w = v.wish; if (!w || w.met !== undefined || now > (w.to ?? T - 60)) return 'none'; if (now < (w.from ?? 0)) return now > w.from - 100 && w.ride && rides.some((r) => r.k === w.ride && D.born(r) <= now) ? 'soon' : 'none'; const by = (s) => rides.some((r) => r.k === w.by && Math.abs(r.x + r.w / 2 - (s.c % N) - 0.5) < r.w / 2 + 3 && Math.abs(r.y + r.h / 2 - ((s.c / N) | 0) - 0.5) < r.h / 2 + 3);
    if (w.sit && !v.sat.some((i) => by(things[i]))) return sit(by, 'wish') ? 'going' : 'none';
    return w.ride ? rideNext((r) => r.k === w.ride) : 'none'; }

  // ---------------------------------------------------------------- the day: the first rule that gives something is what happens
  yield now;
  for (let k = 0; k < 900; k++) {
    if (v.arrive) { const l = v.arrive; v.arrive = null; yield* l.then.arrive(l); continue; }
    if (v.end) return;
    if (t < v.until) {
      if (v.wish) { const w = wish(); if (w === 'going') { yield* under(); continue; } if (w === 'soon') { v.idle = 0; stroll(); yield now; continue; } } // soon: it no longer begins anything else
      let ate = false; for (const need of ['wc', 'hungry', 'thirsty']) if (v.want[need] <= t) { if (eat(need)) { ate = true; break; } if (t >= v.want[need] + R.grace + (m > 1 ? R.asFamily : 0)) miss(need, t, tileOf(here)); if (t >= v.want[need] + 260) v.want[need] = NEVER; }
      if (ate) { yield* under(); continue; }
      const next = rideNext(); if (next === 'going') { yield* under(); continue; }
      if (next === 'later') { count.held += m; pass(); yield now; continue; }
      if (t <= T - 90) { if (sit()) yield* under(); else { stroll(); yield now; } continue; }
      v.until = 0; }
    if (!legs.length) return;
    const home = { *arrive(l) { l.gone = 1; v.home = l.b; v.end = 1; } };
    if (tileOf(here) === tileOf(v.gate) && !v.roam && !v.leave) { v.home = t; return; }
    if (walk(v.gate, 'home', { then: home })) yield* under(); else { pass(); if (now > T + 380) break; yield now; } }
  count.lost += m; }
