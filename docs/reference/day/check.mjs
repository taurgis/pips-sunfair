// node docs/reference/day/check.mjs : the time-ordered day beside the old order, and the promise that nothing before a change moves.
import * as OLD from '../park/site/js/big-rules.js';
import * as NEW from './rules.js';
import * as P from '../park/sums/lib.mjs';

const T = NEW.tick, AT = 500; // the ride is put down at 13:00
const parks = [[4, 0], [10, 1], [18, 2], [30, 5]];

/** Where visitor v is at tick t, as something that can be compared: the quarter tile, or what they wait in or ride. */
const spot = (v, t) => {
  const l = v.legs.find((q) => t >= q.a && t < q.b);
  if (!l) return v.legs.length && t >= v.legs[0].a && t < v.legs.at(-1).b ? 'between' : 'away';
  return l.k === 'walk' ? l.cells[Math.min(l.cells.length - 1, t - l.a)] : `${l.k} ${l.ri ?? l.s ?? l.c} ${l.seat ?? l.p ?? ''}`;
};
const sums = (r) => {
  const n = r.guests.length, bad = new Set(r.trouble.map((x) => x.g)).size;
  return `${Math.round(100 * (n - bad) / n)}% missed nothing, ${r.late} late, ${r.lost} lost`;
};

console.log('1. The same parks in both orders');
for (const [rides, open] of parks) for (const [name, o] of [['ordinary', {}], ['warm', { heat: 1 }], ['rain', { rain: [T(13), T(15)] }]]) {
  const p = P.make(1, rides, open); P.solve(p, {});
  const out = [OLD, NEW].map((M) => { const t0 = performance.now(); const r = M.plan(P.forPlan(p), { day: p.day, ...o }).end(); return `${sums(r)}, ${(performance.now() - t0).toFixed(0)} ms`; });
  console.log(`  ${rides} rides, ${p.guests} visitors, ${name}\n    visitor by visitor: ${out[0]}\n    in order of time:   ${out[1]}`);
}

console.log(`\n2. A ride is put down at tick ${AT}. How many visitors are somewhere else at that moment, or were before it?`);
let moved = 0;
for (const [rides, open] of parks) for (const seed of [1, 2, 3]) {
  const make = () => { const p = P.make(seed, rides, open); P.solve(p, {}); return p; };
  const p = make(), q = make(); let r = null; for (let s = 9000; s < 9100 && !r; s++) r = P.ride(q, s);
  if (!r) continue;
  const line = [['visitor by visitor', OLD], ['in order of time', NEW]].map(([name, M]) => {
    r.opens = AT;
    const a = M.plan(P.forPlan(p), { day: p.day }).end(), b = M.plan({ ...P.forPlan(q), guests: p.guests }, { day: p.day }).end();
    let now = 0, before = 0; a.guests.forEach((v, g) => { if (spot(v, AT) !== spot(b.guests[g], AT)) now++; for (let t = 0; t < AT; t++) if (spot(v, t) !== spot(b.guests[g], t)) { before++; break; } });
    if (M === NEW) moved += now + before;
    const on = b.guests.filter((v) => v.legs.some((l) => l.k === 'ride' && l.ri === q.rides.length - 1)).length;
    return `${name}: ${now} at that moment, ${before} before it, ${on} ride it`;
  });
  console.log(`  ${rides} rides, ${p.guests} visitors | ${line.join(' | ')}`);
}
console.log(moved ? `\nWRONG: ${moved} visitors moved` : '\nOK: nothing up to the change moved');
process.exitCode = moved ? 1 : 0;
