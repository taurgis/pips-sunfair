// Pip's friends who are not in a stall. They have one tool each and do small things by themselves. They never solve what the child can solve:
// paper on the ground still counts as missed, a friend only makes it tidy again afterwards. They walk by the same rules as everybody:
// a round is a way to somewhere, a while of work, and the way on to the gate, all held at once. A friend may change its mind at every step.
import { FAR, T, goal, rnd, tileOf } from './ways.js';
export const TOOLS = ['broom', 'can', 'fiddle'];
export const F = { hear: 90, see: 90, line: 60, sweep: 6, water: 8, play: 12, look: 10, retry: 8 };
export function friends({ park, ways, paper, rides, lines, things, day, many, add, born }) {
  const home = goal(park.gates[1] ?? park.gates[0]), seen = new Set();
  const list = Array.from({ length: many }, (_, i) => ({ n: 5000 + i, tool: TOOLS[i % 3], here: home, round: null, alarm: 0, legs: [] }));
  const again = (w, t) => { w.alarm++; add({ t, n: w.n, w, alarm: w.alarm }); };
  /** The whole round as one row of cells, one a tick. */
  const held = (h, stay) => ({ a: h.a, cells: [...h.cells, ...Array(stay).fill(h.cells.at(-1)), ...h.tail.slice(1)], work: h.b, stay });
  /** What it looks like: walking there, working, walking on. n: only the first n + 1 cells. */
  function legs(r, n = r.cells.length - 1) { const o = [], end = r.a + n, a = Math.min(end, r.work); o.push({ k: 'walk', a: r.a, b: a, cells: r.cells.slice(0, a - r.a + 1), why: r.why });
    if (r.stay && end > r.work) o.push({ k: 'do', a: r.work, b: Math.min(end, r.work + r.stay), c: r.cells[r.work - r.a], why: r.why });
    if (end > r.work + r.stay) o.push({ k: 'walk', a: r.work + r.stay, b: end, cells: r.cells.slice(r.work + r.stay - r.a, n + 1), why: 'round' }); o[o.length - 1].gone = n === r.cells.length - 1 ? 1 : 0; return o; }
  function turn(w, now) {
    const o = w.round, k = o ? Math.max(0, now + 1 - o.a) : 0, s = o ? o.a + k : now; if (o && k >= o.cells.length) { w.round = null; w.here = home; again(w, now + F.retry); return; }
    if (o) w.here = goal(o.cells[k] >> 2, 1 << (o.cells[k] & 3)); if (now > T - 10) return; // it already holds the way home
    const near = (to) => ways.away(w.here, to, now);
    const go = (to, why, stay, then) => { if (tileOf(to) === tileOf(w.here) || near(to) > FAR) return false; if (o) ways.cut(o, k, 1);
      const h = ways.thenHome(w.n, home, now, 1, stay, (z) => (o ? ways.onFrom(w.n, o.cells[k], to, now, s, 1, stay, z) : ways.walk(w.n, w.here, to, now, s, s + 40, 1, stay, null, z))); if (!h) { if (o) ways.back(o, k, 1); return false; }
      if (o) w.legs.splice(o.from, 9, ...legs(o, k)); w.round = { ...held(h, stay), why, from: w.legs.length }; w.legs.push(...legs(w.round)); then?.(h.b); again(w, Math.max(now + 1, h.b + stay - 1)); return true; };
    // 1. something was just built: the nearest one comes and looks
    for (const [i, r] of [...rides, ...things].entries()) if (born(r) > 0 && born(r) <= now && now < born(r) + 50 && !seen.has(i) && near(goal(r.gate)) < F.hear && go(goal(r.gate), 'build', F.look, () => seen.add(i))) return;
    // 2. its own work
    if (w.tool === 'broom') { let best = null, d = F.see; for (const x of paper) if (x.t <= now && !x.claimed) { const a = near(goal(x.c >> 2)); if (a < d) { d = a; best = x; } } if (best && go(goal(best.c >> 2), 'sweep', F.sweep, (b) => { best.claimed = 1; best.until = b + F.sweep; })) return; }
    if (w.tool === 'fiddle') { let best = -1, m = 0; lines.forEach((l, i) => { const last = l.rounds[l.rounds.length - 1]; if (last && last[2] > m && !(l.tune > now) && near(goal(rides[i].gate, 3)) < F.line) { m = last[2]; best = i; } }); if (best >= 0 && go(goal(rides[best].gate, 3), 'play', F.play, (b) => { lines[best].tune = b + 60; })) return; }
    // 3. otherwise it goes on its round
    const p = park.sights; for (let j = 0; j < 3; j++) if (go(goal(p[Math.floor(rnd(w.n, now, 50 + j) * p.length)]), w.tool === 'can' ? 'water' : 'round', w.tool === 'can' ? F.water : 0)) return;
    // 4. nothing works out: on towards the gate, and try again
    again(w, now + F.retry); }
  list.forEach((w, i) => again(w, 4 + i * 4));
  return { list, turn, again }; }
