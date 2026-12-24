// Paths, and who is where on them. One quarter of a tile holds one body per tick. Pure: no DOM, no chance, only + - * / and sqrt.
//   3 NW | 2 NE     everybody keeps to the right, a tile is a small roundabout
//   0 SW | 1 SE     0 leaves to the south, 1 to the east, 2 to the north, 3 to the west
export const N = 64, T = 1200, NEVER = 1e9, FAR = 30000;
const DX = [0, 1, 0, -1], DY = [1, 0, -1, 0], INTO = [3, 0, 1, 2], TILE = 4095, L = T + 520;
export const spot = (c) => { const q = c & 3, i = c >> 2; return [(i % N) + (q === 1 || q === 2 ? 0.75 : 0.25), ((i / N) | 0) + (q < 2 ? 0.75 : 0.25)]; };
/** A fixed number between 0 and 1 for a few whole numbers. */
export const rnd = (a, b = 0, c = 0) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** A goal is a tile and which of its quarters count (bits 0 to 3). */
export const goal = (tile, quarters = 15) => tile | quarters << 12;
export const tileOf = (g) => g & TILE;

/** opens, closes: for each tile the tick from which it is a path, and from which nobody starts to walk over it any more. */
export function makeWays(opens, closes) {
  const idx = new Int32Array(N * N).fill(-1); let P = 0; for (let i = 0; i < N * N; i++) if (opens[i] < NEVER) idx[i] = P++;
  const busy = new Uint32Array(Math.ceil(P * 4 * L / 32));
  const at = (c) => idx[c >> 2] * 4 + (c & 3);
  const taken = (c, t) => { const b = at(c) * L + t; return (busy[b >>> 5] >>> (b & 31)) & 1; };
  const drop = (c, t) => { const b = at(c) * L + t; busy[b >>> 5] &= ~(1 << (b & 31)); };
  const take = (c, t) => { const b = at(c) * L + t; busy[b >>> 5] |= 1 << (b & 31); };
  // Every moment a path opens or closes begins a new map of the ways.
  const turns = [...new Set([...opens, ...closes].filter((t) => t > 0 && t < NEVER))].sort((a, b) => a - b);
  const era = (t) => { let e = 0; while (e < turns.length && turns[e] <= t) e++; return e; };
  const openAt = (i, t) => opens[i] <= t && closes[i] > t;
  const fields = new Map(), line = new Int32Array(P * 4);
  /** How many steps it is from every quarter to this goal, over the paths that are open at t. */
  function field(to, t) {
    const e = era(t), key = to + e * 65536; let f = fields.get(key); if (f) return f;
    f = new Int16Array(P * 4).fill(32000); fields.set(key, f); let a = 0, b = 0; const tile = to & TILE; if (idx[tile] < 0 || !openAt(tile, t)) return f;
    const put = (c, d) => { const k = at(c); if (f[k] > d) { f[k] = d; line[b++] = c; } };
    for (let q = 0; q < 4; q++) if (to >> 12 & 1 << q) put((tile << 2) | q, 0);
    while (a < b) { const c = line[a++], w = ((c & 3) + 3) & 3, i = c >> 2, d = f[at(c)] + 1; put((i << 2) | w, d);
      const x = i % N - DX[w], y = ((i / N) | 0) - DY[w]; if (x >= 0 && y >= 0 && x < N && y < N && openAt(y * N + x, t)) put(((y * N + x) << 2) | w, d); }
    return f; }
  const onward = (c, t) => { const q = c & 3, i = c >> 2, x = i % N + DX[q], y = ((i / N) | 0) + DY[q]; if (x < 0 || y < 0 || x >= N || y >= N) return -1; const j = y * N + x; return openAt(j, t) ? (j << 2) | INTO[q] : -1; };
  const round = (c) => (c & ~3) | ((c + 1) & 3);
  const away = (here, to, t) => { const f = field(to, t); let d = 32000; if (idx[here & TILE] >= 0) for (let q = 0; q < 4; q++) if (here >> 12 & 1 << q) d = Math.min(d, f[idx[here & TILE] * 4 + q]); return d; };
  const free = (c, t, m = 1) => { for (let i = 0; i < m; i++) if (taken(c, t + i)) return false; return true; };
  const hold = (c, t, m = 1) => { for (let i = 0; i < m; i++) take(c, t + i); };
  const letGo = (c, t, m = 1) => { for (let i = 0; i < m; i++) drop(c, t + i); };
  /** From quarter c at tick t to the goal, always the shortest way, one step aside when somebody is there. Null when that does not work out. */
  function straight(n, c, t, f, now, m, stay, land) {
    const way = [c];
    while (f[at(c)] > 0) { t++; if (t >= L - 12 - stay) return null;
      const r = round(c), o = onward(c, now), dr = f[at(r)], d_ = o < 0 ? 32001 : f[at(o)]; let g = dr < d_ || (dr === d_ && ((n + t) & 1)) ? r : o;
      if (!free(g, t, m)) { g = g === r ? o : r; if (g < 0 || !free(g, t, m) || f[at(g)] > Math.min(dr, d_) + 4) return null; }
      c = g; way.push(c); }
    if (stay && !free(c, t + 1, stay + m - 1)) return null; return !land || land(t, c) ? way : null; }
  const settle = (way, s, m, stay) => { way.forEach((c, k) => hold(c, s + k, m)); if (stay) hold(way[way.length - 1], s + way.length, stay + m - 1); return { a: s, cells: Int32Array.from(way), b: s + way.length - 1 }; };
  /** From quarter c at tick s, where somebody already is. Looks further round when the straight way is not free. A family cannot stand still on a path: it goes round. */
  function seek(n, c, s, f, now, m, stay, land) {
    if (f[at(c)] > FAR) return null; let line = [{ c, back: null }]; const chain = (e) => { const o = []; for (; e.back; e = e.back) o.push(e.c); return [c, ...o.reverse()]; };
    for (let k = 0; k < 24 && line.length; k++) { const next = [], seen = new Set();
      for (const e of line) { const way = straight(n, e.c, s + k, f, now, m, stay, land); if (way) return [...chain(e), ...way.slice(1)];
        for (const g of [round(e.c), onward(e.c, now), m > 1 ? -1 : e.c]) if (g >= 0 && !seen.has(g) && next.length < 12 && free(g, s + k + 1, m)) { seen.add(g); next.push({ c: g, back: e }); } }
      line = next; }
    return null; }
  /** Walks for m bodies behind each other, out of a safe place: waits there until the way is free. now: the tick of the decision. fits, land: whether that start and that arrival suit. */
  function walk(n, here, to, now, from, latest, m = 1, stay = 0, fits = null, land = null) {
    const f = field(to, now), a = here & TILE, side = here >> 12;
    for (let s = from; s < latest && s < L - 120; s++) for (let q = 0; q < 4; q++) { const c = (a << 2) | ((q + n) & 3); if (!(side >> (c & 3) & 1) || f[at(c)] > FAR || !free(c, s, m) || (fits && !fits(s))) continue; const way = straight(n, c, s, f, now, m, stay, land); if (way) return settle(way, s, m, stay); }
    return null; }
  /** Goes on from quarter c, where somebody walks at tick s. */
  const onFrom = (n, c, to, now, s, m = 1, stay = 0, land = null) => { const way = seek(n, c, s, field(to, now), now, m, stay, land); return way && settle(way, s, m, stay); };
  /**
   * The rule that keeps everybody moving: NOBODY EVER HOLDS A WAY THAT ENDS ON A PATH. It ends in a yard, at a stall, on a bench or at the gate.
   * Whoever only goes for a look (or works somewhere) holds the way on to the gate as well, and may change its mind at every step.
   * go: (land) => the walk. Gives { a, b, cells, tail } ; the tail starts at b + stay.
   */
  const thenHome = (n, home, now, m, stay, go) => { const f = field(home, now); let tail = null; const w = go((t, c) => (tail = seek(n, c, t + stay, f, now, m, 0, null))); if (!w) return null; for (let k = 1; k < tail.length; k++) hold(tail[k], w.b + stay + k, m); w.tail = Int32Array.from(tail); return w; };
  /** Lets go of a way after step k, or takes it back. */
  const cut = (l, k, m) => { for (let i = k + 1; i < l.cells.length; i++) letGo(l.cells[i], l.a + i, m); };
  const back = (l, k, m) => { for (let i = k + 1; i < l.cells.length; i++) hold(l.cells[i], l.a + i, m); };
  return { away, walk, onFrom, thenHome, cut, back, free, hold, letGo, taken, openAt, era, get maps() { return fields.size; }, P };
}
