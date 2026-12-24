// Walking along: the picture stays with one visitor or one train, a camera button keeps the moment, and a photo leads back to it.
import { N } from './big-rules.js';
import { createPark } from './park.js';
import { place, settle } from './coaster.js';
import { UP } from './draw.js';
import { S, THE, WISH, thumb } from './ui.js';
import { SHEET } from './sheet.js';
import { icon } from './icons.js';
import { sfx } from './sound.js';
import { where } from './crowd.js';
import { aboard, booklet, doing, faceOf, lookAt, nameOf } from './follow.js';
import { createAlbum, pages } from './album.js';
const PIC = { food: 'ice', drink: 'drink', wc: 'wc', coaster: 'station.e' }; const face = (v, s = 50) => thumb(faceOf(v), s, s, 1.7);
const pic = (k) => (k === 'coaster' ? icon('coaster', 40) : thumb(PIC[k] ?? `${k}.e`, 50, 40));
export function createFollow(G) {
  const { root, $, W, cam, calm, canvas } = G; const sheet = new Image(); sheet.src = `${G.base}park0.webp`; const box = $('.gp-follow'), who = $('.gp-who'), book = $('.gp-pages'), arrow = $('.gp-arrow'), albumBox = $('.gp-album'), al = createAlbum();
  let f = null, list = [], back = null, said = '', on = -1, snap = false, gone = false; // f: { v } or { train }, free: a finger looks elsewhere
  const cars = (id) => { const t = G.scene.tracks.get(id); return t?.cars?.[0].x === undefined ? null : t.cars; };
  const riderAt = () => G.p.rides.findIndex((r) => r.id === f.train);
  const spot = () => { if (f.train) { const c = cars(f.train); return c && { x: c[1].x, y: c[1].y, h: c[1].h, top: 0.9, fast: c.run }; } return lookAt(f.v, W.t, G.p, cars); };
  const count = () => { const b = $('.gp-book b'); b.hidden = !al.photos.length; b.textContent = al.photos.length; };
  function draw() { // the booklet, or who sits in the train
    list = f.train ? [] : booklet(f.v, G.p); on = -1; said = ''; $('.gp-who b').textContent = f.train ? 'De achtbaan' : nameOf(f.v, G.p.day); who.firstElementChild.innerHTML = f.train ? icon('coaster', 40) : face(f.v);
    book.innerHTML = list.map((q, i) => `<button data-e="${i}" aria-label="${q.bad ? WISH[q.bad][0] : THE[q.k]}"${q.bad ? ' class="bad"' : ''}>${q.bad ? icon(q.bad === 'bored' ? 'tired' : q.bad, 32) : pic(q.k)}</button>`).join(''); }
  function start(next, z) { const first = !f; f = { ...next, z: Math.max(cam.z, z ?? (G.size()[0] < 600 ? 1.5 : 1.7)) }; if (first) { G.close(); cam.to = null; } cam.vx = cam.vy = 0; box.hidden = false; root.classList.add('follow'); box.classList.toggle('train', !!f.train); if (f.train) G.ready?.(); draw(); }
  function stop() { if (!f) return; f = null; box.hidden = true; arrow.hidden = true; root.classList.remove('follow'); }
  function now() { if (!back) return stop(); const b = back; back = null; W.now = null; root.classList.remove('memory'); stop(); b(); G.line('Je bent weer in je park van nu.'); }
  /** Follows who is under the finger. Gives false when there is nobody. */
  function tap(sx, sy, m = 36) { if (!W.day) return false; let best = null; const near = (x, y, h) => { const q = G.toScreen(x, y, h); return Math.hypot(q[0] - sx, q[1] - sy); };
    for (const r of G.p.rides) { const c = r.k === 'coaster' && cars(r.id); if (c?.run) for (const q of c) { const d = near(q.x, q.y, q.h + 0.3); if (d < m) { m = d; best = { train: r.id }; } } }
    for (const v of W.day.res.guests) { const w = where(v, W.t); if (!w) continue; const d = near(w.x, w.y, 0.3); if (d < m) { m = d; best = { v }; } } if (!best) return false; sfx.hop(); start(best); return true; }
  // ---- every picture: before drawing the camera moves, after drawing the photo is taken ----
  function step(dt) { if (!f) return; if (f.v && W.day && !W.day.res.guests.includes(f.v)) { const v = W.day.res.guests[f.v.n]; if (!v) return stop(); f.v = v; draw(); }
    const q = spot(); if (!q) return; f.at = q; tell(); if (f.free) return; const [cw, ch] = G.size(); cam.to = null; const jump = calm.matches;
    const z = f.z * (q.ride?.fixed ? 0.72 : q.fast ? 0.85 : 1); cam.z = jump ? f.z : Math.exp(Math.log(cam.z) + (Math.log(z) - Math.log(cam.z)) * (1 - Math.exp(-dt * 2.6)));
    const top = 92, low = Math.min(ch * 0.45, box.offsetHeight + 12); const X = (q.x - q.y) * 32, Y = (q.x + q.y) * 16 - (q.h + (q.top ?? 0) / 2) * UP + (low - top) / 2 / cam.z;
    const dx = X - cam.x, dy = Y - cam.y; if (jump) { if (Math.abs(dx) * cam.z > cw * 0.3 || Math.abs(dy) * cam.z > (ch - top - low) * 0.3) { cam.x = X; cam.y = Y; } return; } // calm: the picture stands still until somebody leaves it
    /* a giant only fits when we stand further back */ const k = 1 - Math.exp(-dt * (W.hold || W.sweep ? 9 : q.fast ? 5 : 3.2)); cam.x += dx * k; cam.y += dy * k; }
  function tell() { const span = $('.gp-who span'); if (f.train) { const ri = riderAt(); if (ri < 0) return stop(); const l = aboard(W.day.res, ri, W.t); const s = l.length ? 'Tik op wie je wilt volgen.' : 'wacht op de volgende groep'; const key = s + l.map((v) => v.n); if (key !== said) { said = key; span.textContent = s; book.innerHTML = l.map((v) => `<button data-v="${v.n}" aria-label="${nameOf(v, G.p.day)}">${face(v, 40)}</button>`).join(''); } return; }
    const s = doing(f.v, W.t, G.p, W.wet)[0]; if (s !== said) { said = s; span.textContent = s; } let i = list.findIndex((q) => q.b > W.t); if (i < 0) i = list.length; if (i !== on) { on = i; [...book.children].forEach((b, n) => { b.classList.toggle('been', n < i); b.classList.toggle('now', n === i); }); const b = book.children[Math.min(i, list.length - 1)]; if (b) book.scrollTo({ left: b.offsetLeft - book.clientWidth / 2 + 30, behavior: calm.matches ? 'auto' : 'smooth' }); } }
  function after() { if (!f) return; const q = f.at; if (q) { const [x, y] = G.toScreen(q.x, q.y, q.h + (q.top ?? 0.75)); arrow.hidden = !!q.away; const in_ = !!q.ride; if (arrow.dataset.v !== (in_ ? faceOf(f.v) : '')) { arrow.dataset.v = in_ ? faceOf(f.v) : ''; arrow.innerHTML = in_ ? `<span>${thumb(faceOf(f.v), 34, 34, 1)}</span>` : ''; } arrow.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } if (snap) { snap = false; keep(q); } }
  // ---- photos ----
  function keep(q) { const [cw] = G.size(); const w = Math.min(cw, 460), h = w * 0.75, r = canvas.width / cw; const [x, y] = G.toScreen(q.x, q.y, q.h + (q.top ?? 0) / 2); const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#4fb5e3'; g.fillRect(0, 0, 320, 240); g.imageSmoothingQuality = 'high'; g.drawImage(canvas, (x - w / 2) * r, (y - h / 2) * r, w * r, h * r, 0, 0, 320, 240);
    if (q.ride && sheet.complete) { const [a, b, w2, h2] = SHEET[faceOf(f.v)]; g.fillStyle = '#fffaf0'; g.strokeStyle = '#173f45'; g.lineWidth = 4; g.beginPath(); g.arc(42, 198, 33, 0, 7); g.fill(); g.stroke(); const u = Math.min(50 / w2, 50 / h2); g.imageSmoothingEnabled = false; g.drawImage(sheet, a, b, w2, h2, 42 - w2 * u / 2, 198 - h2 * u / 2, w2 * u, h2 * u); } // in a ride everybody is small: the face says whose photo it is
    const what = f.train ? 'De achtbaan rijdt' : `${nameOf(f.v, G.p.day)} ${doing(f.v, W.t, G.p, W.wet)[1]}`; const cap = `${what}, ${Math.min(20, Math.floor(8 + W.t / 100))} uur`; const s = JSON.parse(G.p.save()); s.happy = 0; s.day = 0;
    if (al.full) return album('Je album is vol. Haal eerst een foto weg.'); if (!al.add({ img: c.toDataURL('image/jpeg', 0.72), cap, t: Math.round(W.t * 10) / 10, day: G.p.day, sky: W.sky, z: Math.round(f.z * 100) / 100, ...(f.train ? { train: f.train } : { v: f.v.n }) }, JSON.stringify(s))) return album('Deze foto past niet meer op dit toestel. Haal eerst een foto weg.');
    count(); const e = document.createElement('div'); e.className = 'gp-flash'; e.innerHTML = `<figure><img alt="" src="${al.photos.at(-1).img}"><figcaption>${cap}</figcaption></figure>`; root.append(e); setTimeout(() => e.remove(), 2300); }
  function album(note = '') { W.still = true; albumBox.hidden = false; albumBox.innerHTML = pages(al, gone, S); if (note) albumBox.querySelector('p').textContent = note; albumBox.querySelector('[data-a=shut]').focus({ preventScroll: true }); }
  const shut = () => { gone = false; W.still = false; albumBox.hidden = true; albumBox.innerHTML = ''; };
  /** Back to the moment of a photo. When the park has changed since, it is shown as it was, and one tap leads back to now. */
  function visit(ph) { shut(); const text = al.parkOf(ph); const s = JSON.parse(G.p.save()); s.happy = 0; s.day = 0; const same = JSON.stringify(s) === text && G.p.day === ph.day && JSON.stringify(W.sky) === JSON.stringify(ph.sky);
    if (!same) { if (back) { const b = back; back = null; b(); } const q = createPark(); q.load(text); for (const o of q.tracks ?? []) { const r = place(q, o.line, o.color); if (r) settle(q, r); } W.now = true; back = G.visit(q, ph.day, ph.sky); root.classList.add('memory'); }
    W.sweep = null; W.t = ph.t; W.done = false; $('.gp-day').hidden = true; root.classList.remove('over'); G.setSun(); G.setPlay(true); f = null; start(ph.train ? { train: ph.train } : { v: W.day.res.guests[ph.v] }, ph.z); f.z = ph.z; if (same || !calm.matches) return; cam.z = ph.z; }
  albumBox.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'shut') return shut(); if (b.dataset.a === 'gone') { gone = !gone; return album(); } const i = +b.dataset.p; if (gone) { al.remove(i); count(); sfx.back(); if (!al.photos.length) gone = false; return album(); } sfx.pick(); visit(al.photos[i]); });
  albumBox.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); }); $('.gp-book').addEventListener('click', () => { sfx.pick(); album(); });
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !f) return; const k = b.dataset.f; if (k === 'stop') { sfx.back(); return now(); } if (k === 'now') return now(); if (k === 'ride') { sfx.pick(); return G.board(f.train); } if (k === 'face') { f.free = false; return; } if (k === 'shoot') { f.free = false; snap = true; return sfx.land(); }
    if (b.dataset.v) { sfx.hop(); return start({ v: W.day.res.guests[+b.dataset.v] }); }
    const q = list[+b.dataset.e]; if (!q) return; sfx.pick(); if (q.bad && !back) { const i = W.bubbles.findIndex((g) => g.k === q.bad && Math.hypot(g.x - f.at.x, g.y - f.at.y) < 99 && has(g, q)); if (i >= 0) { stop(); return G.goTo(i); } } f.free = false; W.sweep = { a: W.t, b: q.t, s: 0 }; });
  const has = (g, q) => { const x = f.v.bad.find((b) => b.k === q.bad && b.t === q.t); return x && Math.hypot(g.x - (x.c % N) - 0.5, g.y - ((x.c / N) | 0) - 0.5) < 6.5; };
  count();
  return { start, step, after, tap, stop, now, get on() { return !!f; }, get memory() { return !!back; }, hush() { f = null; box.hidden = true; arrow.hidden = true; root.classList.remove('follow'); }, get fast() { return !!f && !f.free && (!!f.at?.fast ); }, free() { if (f) f.free = true; }, zoom(z) { if (f) { f.z = z; f.free = false; } }, album, visit, al, get who() { return f; } };
}
