// One visitor through the whole day: who it is, where it is, what it does now, and the booklet of everything it does.
// The day is known from beginning to end, so any moment of it can be found again.
import { N, RIDES, mid, puddle, rnd } from './big-rules.js';
import { where } from './crowd.js';
import { THE } from './ui.js';
const NAMES = ['Pluis', 'Noot', 'Kiezel', 'Wollie', 'Stip', 'Bes', 'Drop', 'Kruimel', 'Mos', 'Tijm', 'Zoef', 'Knop', 'Fluit', 'Hazel', 'Vlek', 'Snuf', 'Linde', 'Dopje', 'Pep', 'Tol', 'Veer', 'Muts', 'Boon', 'Sprot'];
const SORT = ['het konijn', 'de egel', 'de pinguïn', 'de muis', 'de mol', 'het eendje'];
const ON = new Set(['gelephant', 'gturtle', 'turtle', 'ggoat', 'giraffe', 'ggiraffe', 'frog', 'pond']);
const small = (s) => s.replace(/^./, (c) => c.toLowerCase());
const the = (k) => small(THE[k]);
export const nameOf = (v, day) => `${NAMES[(rnd(v.n, 9, day) * NAMES.length) | 0]} ${SORT[v.kind]}`;
export const faceOf = (v) => `v${v.kind * 3 + (v.n % 3)}.stand2`;
/** Everything worth remembering, in order: { t, k } is a ride or a stall, { t, bad } is something that went wrong. */
export function booklet(v, park) {
  const o = [];
  for (const l of v.legs) {
    if (l.k === 'ride') o.push({ t: l.a + 6, a: l.a, b: l.b, k: park.rides[l.ri].k, ride: true });
    if (l.k === 'stall') o.push({ t: l.a + 5, a: l.a, b: l.b, k: park.things[l.s].k });
  }
  for (const b of v.bad ?? []) o.push({ t: b.t, a: b.t, b: b.t + 40, bad: b.k });
  return o.sort((a, b) => a.a - b.a);
}
const legAt = (v, t) => { let i = 0; while (i < v.legs.length - 1 && t >= v.legs[i].b) i++; return i; };
/** Where to look: { x, y, h, ride } ; ride is there while the visitor sits in one. cars gives the places of a coaster's cars. */
export function lookAt(v, t, park, cars) {
  const w = where(v, t);
  if (w) return { x: w.x, y: w.y, h: 0, top: 0.75 };
  const L = v.legs; if (!L.length || t < L[0].a || t >= L.at(-1).b) return { x: 32, y: 60.8, h: 0, top: 0.75, away: true };
  let i = legAt(v, t); while (i > 0 && L[i].ri === undefined) i--; const l = L[i];
  const r = park.rides[l.ri ?? 0]; if (!r) return null; const c = r.k === 'coaster' && cars(r.id);
  if (c) { const q = c[Math.min(2, (l.seat ?? 0) >> 2)]; return { x: q.x, y: q.y, h: q.h, top: 0.7, ride: r, fast: c.run }; }
  const [x, y] = mid(r); return { x, y, h: 0.5, top: r.fixed ? 4.6 : 1.9, ride: r };
}
/** What it is doing now, and the same in the words for under a photo. */
export function doing(v, t, park, wet = 0) {
  const L = v.legs; if (!L.length) return ['kijkt rond', 'kijkt rond'];
  if (t < L[0].a) return ['komt straks binnen', 'bij de poort']; if (t >= L.at(-1).b) return ['is weer thuis. Welterusten!', 'bij de poort'];
  const i = legAt(v, t), l = L[i]; if (wet > 0.35 && v.coat === 'splash') { const w = where(v, t); if (w && puddle(w.x | 0, w.y | 0)) return ['springt in een plas!', 'in een plas']; }
  if (l.k === 'ride') { const k = park.rides[l.ri].k; const s = `${ON.has(k) ? 'op' : 'in'} ${the(k)}`; return [`zit ${s}!`, s]; }
  if (l.k === 'queue') { const k = the(park.rides[l.ri].k); return [`wacht op ${k}`, `wacht op ${k}`]; }
  if (l.k === 'stall') { const s = { food: 'eet iets lekkers', drink: 'drinkt iets fris', wc: 'is op het toilet' }[park.things[l.s].k]; return [s, s]; }
  const n = L.slice(i + 1).find((q) => q.k === 'queue' || q.k === 'ride' || q.k === 'stall');
  if (!n) return ['gaat naar huis', 'gaat naar huis']; const s = `op weg naar ${the(n.k === 'stall' ? park.things[n.s].k : park.rides[n.ri].k)}`; return [`is ${s}`, s];
}
/** Who sits in this ride now. */
export const aboard = (res, ri, t) => res.guests.filter((v) => v.legs.some((l) => l.k === 'ride' && l.ri === ri && t >= l.a && t < l.b));
