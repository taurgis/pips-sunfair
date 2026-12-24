import { make, run, solve, glad, PARKS } from './park2.mjs';
for (const [n, z] of PARKS) { const p = make(1, n, z); solve(p, {}, n * 2 + 4); const r = run(p); console.log(n, glad(r).toFixed(2), p.things.map((t, i) => t.k + ':' + (r.stalls[i]?.visits.length ?? '')).join(' ')); }
