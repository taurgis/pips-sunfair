// Pips photo album. A photo is a small picture and the way back to it: the park, the day, the moment and who was in it.
// It stays on this device. Nothing in it can be missed or lost, and nobody counts the photos.
const KEY = 'pip7-album', MOST = 30;
const EMPTY = () => ({ photos: [], parks: {} });
const hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return `p${(h >>> 0).toString(36)}`; };
export function createAlbum() {
  let A = EMPTY(); try { A = JSON.parse(localStorage.getItem(KEY)) ?? A; } catch (e) { console.warn(e); }
  const keep = () => { const used = new Set(A.photos.map((f) => f.park)); for (const k of Object.keys(A.parks)) if (!used.has(k)) delete A.parks[k]; try { localStorage.setItem(KEY, JSON.stringify(A)); return true; } catch (e) { console.warn(e); return false; } };
  return {
    get photos() { return A.photos; }, get full() { return A.photos.length >= MOST; }, parkOf: (f) => A.parks[f.park],
    /** Gives false when there is no room for it; then nothing changed. */
    add(photo, park) { if (this.full) return false; const k = hash(park); A.parks[k] = park; A.photos.push({ ...photo, park: k }); if (keep()) return true; A.photos.pop(); keep(); return false; },
    remove(i) { A.photos.splice(i, 1); keep(); },
  };
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The pages of the album. */
export const pages = (al, gone, S) => `<header><h2>Pips fotoalbum</h2><button class="gp-card" data-a="shut" aria-label="Sluit het album">${S('<path d="M6 6l12 12M18 6L6 18"/>')}</button></header>${al.photos.length ? `<p>${gone ? 'Tik op de foto die weg mag.' : 'Tik op een foto. Dan ga je terug naar dat moment.'}</p><div class="gp-photos${gone ? ' gone' : ''}">${al.photos.map((f, i) => ({ f, i })).reverse().map(({ f, i }) => `<button data-p="${i}" aria-label="${gone ? 'Haal weg: ' : ''}${esc(f.cap)}"><img src="${f.img}" alt=""><span>${esc(f.cap)}</span></button>`).join('')}</div><button class="gp-card gp-less" data-a="gone" aria-pressed="${gone}">${gone ? 'Klaar' : 'Foto weghalen'}</button>` : '<p class="gp-none">Hier komen jouw foto’s. Tik in het park op een dier, loop met hem mee, en tik op de camera.</p>'}`;
