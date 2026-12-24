// The three signature shows of the sketch. Everything follows from the tick alone, so the sun can go back through a show.
// No Three.js and no DOM: the park, the ride along and the checks all use these same functions.
const TAU = Math.PI * 2, { sin, cos, min, max, floor, hypot, PI } = Math;
export const S = (a, b, x) => { const u = min(1, max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const mix = (a, b, f) => a + (b - a) * f;
/** Turns `all` in total between a and b, with a soft start and end of r seconds. */
const turned = (u, a, b, r, all) => { const x = min(b, max(a, u)) - a, L = b - a, v = all / (L - r); return x < r ? v * x * x / 2 / r : x > L - r ? all - v * (L - x) ** 2 / 2 / r : v * (x - r / 2); };
export const SEC = 0.6; // seconds in a tick
/** Seconds since the show began, or -1 when nothing runs. */
export const into = (ph, cyc) => (ph > 3 && ph < cyc - 5 ? (ph - 3) * SEC : -1);
const col = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// ------------------------------------------------------------------------------------------------ the moonflower
export const MOON = { cup: 1.95, rim: 0.98, L: 2.85, petals: 10, stage: 1.84, ring: 1.3, benches: 6, seats: 18, floor: 1.0, end: 49 };
const EVENING = 1040;
/** u: seconds in the show or -1. start: the tick this round began. t: the tick now. */
export function moon(u, start, t, calm = false) {
  const eve = start >= EVENING ? 1 : 0, dusk = S(1000, 1060, t); const rest = mix(0.42, 0.8, dusk); const run = u >= 0;
  const o = { eve, open: rest, rise: 0, tilt: 0, lean: 0, spin: 0, glow: 0, flies: 0, moth: null, beat: 0, u };
  if (!run) return done(o);
  o.beat = u / 2.25; // one bar of the evening tune, 80 beats a minute in three
  if (eve) {
    o.open = u < 11 ? mix(rest, 0, S(3, 8.5, u)) : u < 42 ? S(11.5, 19, u) : mix(1, rest, S(43, 48, u));
    o.dark = S(5, 8.6, u) * (1 - S(12, 17.5, u)); o.veins = S(5.6, 10.2, u) * 1.15; // seen from a seat: dark under the petals, then light that climbs up their veins
    o.glow = S(6, 9, u) * (1 - S(17, 22, u)) * (0.75 + 0.25 * sin(u * TAU / 2.25));
    o.rise = 0.95 * S(14, 21, u) * (1 - S(41, 46.5, u)) - 0.25 * S(33, 35.5, u) * (1 - S(38, 40.5, u));
    o.spin = turned(u, 1, 47, 4, TAU * 2.5); const w = S(20, 24, u) * (1 - S(39, 43, u)); o.tilt = 0.1 * w; o.lean = -u * TAU / 11;
    o.flies = S(15, 21, u) * (1 - S(43, 48, u)); o.moth = moth(u);
  } else { o.open = rest + 0.1 * S(2, 8, u) * (1 - S(41, 47, u)) + 0.02 * sin(u * 0.8) * S(2, 8, u) * (1 - S(41, 47, u)); o.rise = 0.12 * S(3, 8, u) * (1 - S(41, 46, u)); o.spin = turned(u, 1, 47, 4, TAU * 1.5); o.tilt = 0.025 * S(8, 12, u) * (1 - S(39, 43, u)); o.lean = -u * TAU / 14; }
  if (calm) { o.tilt = 0; o.spin *= 0.4; }
  // the leaves look at each other in the bud, turn round to see the petals open, and turn back for the guest
  o.turn = (i) => PI + (i % 2 ? -1 : 1) * (eve ? PI * S(12.8, 19.5, u) + PI * S(20.5, 30, u) : TAU * S(6, 40, u)) + 0.2 * sin(o.beat * TAU / 2 + i * 1.05) * S(3, 6, u) * (1 - S(43, 46, u));
  return done(o);
}
function done(o) { o.turn ??= () => PI; o.base = MOON.floor + o.rise; o.up = (x, z) => o.base + o.tilt * (x * sin(o.lean) + z * cos(o.lean)); return o; }
/** She comes out of the dark in a wide bend, hangs before the heart of the flower, drinks, and goes. */
function moth(u) { if (u < 25 || u > 48.5) return null; const a = S(25, 33.5, u), b = S(40, 48.5, u); const far = 1 - a + b; const ang = 3.93 + (1 - a) * 3.4 - b * 3.2, r = 0.95 + far * 6.2, h = 3.45 + far ** 0.6 * 3.0 + 0.05 * sin(u * 2.6); const x = sin(ang) * r, z = cos(ang) * r;
  const A = (q) => { const aa = S(25, 33.5, q), bb = S(40, 48.5, q), f = 1 - aa + bb, g = 3.93 + (1 - aa) * 3.4 - bb * 3.2, R = 0.95 + f * 6.2; return [sin(g) * R, cos(g) * R]; }; const [x1, z1] = A(u + 0.15); const go = hypot(x1 - x, z1 - z); let dir = Math.atan2(x1 - x, z1 - z); const home = Math.atan2(-x, -z); if (go < 0.12) { const d = ((((home - dir + PI) % TAU) + TAU) % TAU) - PI; dir += d * (1 - go / 0.12); } return { x, z, h, dir, wing: u * 4.2, drink: S(33.5, 34.8, u) * (1 - S(38.8, 40, u)) }; }
/** Where everybody sits: x, height, z, turn. Six leaves of three. */
export function moonSeat(o, seat) { const b = seat % 6, k = floor(seat / 6) - 1; const [x, y, z, r] = moonBench(o, b); return [x + cos(r) * k * 0.345, y + 0.2, z - sin(r) * k * 0.345, r]; }
export function moonBench(o, i) { const a = o.spin + i * TAU / 6, x = sin(a) * MOON.ring, z = cos(a) * MOON.ring; return [x, o.up(x, z), z, a + o.turn(i)]; }
const PIN = col('#fffdf6'), RIB = col('#dff2c4'), OUT = col('#dccbf7'), OUTR = col('#b9a0ea'), INKC = col('#3a3560'), WARM = col('#ffe7a0'), LIP = col('#ffd0e8');
/** The middle line of a petal: 13 points as [distance from the middle, height]. o 0 is shut, 1 is wide open. */
export function petalLine(o, front = 0) { const p = []; let r = MOON.cup - 0.04, y = MOON.rim; const n = 12, f = min(1, o + front * (o > 0.05 ? 1 : o / 0.05)); p.push([r, y]); for (let i = 0; i < n; i++) { const s = (i + 0.5) / n; const shut = 0.12 - 1.72 * s ** 0.72, wide = 0.95 + 0.72 * s; const a = mix(shut, wide, f); r += sin(a) * MOON.L / n; y += cos(a) * MOON.L / n; p.push([max(0.03, r), y]); } return p; }
const VIEW = [0.612, 0.5, 0.612];
class Tris { constructor(n) { this.d = new Float32Array(n * 36); this.i = 0; } v(p, c, n) { const d = this.d, i = this.i; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 6] = c[0]; d[i + 7] = c[1]; d[i + 8] = c[2]; d[i + 9] = n[0]; d[i + 10] = n[1]; d[i + 11] = n[2]; this.i += 12; } quad(a, b, c, e, k, n) { this.v(a, k, n); this.v(b, k, n); this.v(c, k, n); this.v(a, k, n); this.v(c, k, n); this.v(e, k, n); } tri(a, b, c, k, n) { this.v(a, k, n); this.v(b, k, n); this.v(c, k, n); } get used() { return this.d.subarray(0, this.i); } }
const cross = (a, b, c) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2]; const n = [y * w - z * v, z * u - x * w, x * v - y * u]; const l = hypot(...n) || 1; return n.map((q) => q / l); };
const lerp3 = (a, b, f) => a.map((x, i) => x + (b[i] - x) * f);
/** Half as wide as the petal is at s. */
const half = (s) => 0.7 * sin(PI * min(1, 0.27 + s * 0.73)) ** 0.62;
/** Petal i as a grid of points. */
export function petal(o, i) { const phi = (i + 0.5) / MOON.petals * TAU, cs = cos(phi), sn = sin(phi); const front = 0.16 * max(0, cos(phi)) ; const own = o.eve && o.u > 10 && o.u < 22 ? S(11.5 + (i % 5) * 0.55, 17.5 + (i % 5) * 0.55, o.u) : o.open; const line = petalLine(own, front * (own > 0.3 ? 1 : 0) * S(0.3, 0.5, own)); const lift = i % 2 ? 0.035 : 0; const g = []; for (let k = 0; k < line.length; k++) { const s = k / (line.length - 1), [r, y] = line[k], w = half(s); const row = []; for (let j = -2; j <= 2; j++) { const c = j / 2, q = w * c; const R = mix(hypotIn(r + lift, q), r + lift, min(1, own * 1.6)), H = y + own * 0.16 * c * c * sin(PI * s) + lift; row.push([sn * R + cs * q, H, cs * R - sn * q]); } g.push(row); } return { g, own, phi }; }
const hypotIn = (r, q) => (r > Math.abs(q) ? Math.sqrt(r * r - q * q) : r * 0.4); // shut: the petal follows the round of the bud
const DEEP = col('#452a7a'), EMBER = col('#ff9a8f'), VEIN = col('#fff0a8'), TIP = col('#ffc9ec'), HALO = col('#9a55a5'), HALO0 = col('#ffb07a');
/** From a seat, in the bud: a line of light up the middle of a petal, with side veins in a bow, as far as the light has climbed. A wider, softer line lies under each. */
function veins(T, at, g, phi, o) { const n = g.length - 1, cs = cos(phi), sn = sin(phi); const pull = (p, d) => { const l = hypot(p[0], p[2]) || 1; return [p[0] - p[0] / l * d, p[1] - d * 0.7, p[2] - p[2] / l * d]; };
  const point = (k, side) => { k = min(n, k); const i = min(n - 1, floor(k)), a = g[i], b = g[i + 1], j = 2 + side * 2, q = min(3, floor(j)); const row = (r) => lerp3(r[q], r[q + 1], j - q); return lerp3(row(a), row(b), k - i); };
  const strip = (a, b, w0, w1, s) => { const on = min(1, max(0, (o.veins - s) * 6)) * o.dark; if (on < 0.02) return; const beat = 0.85 + 0.15 * sin(o.beat * TAU - s * 5); const h = (p, w) => [p[0] + cs * w * on, p[1], p[2] - sn * w * on];
    for (const [wide, d, c] of [[2.3, 0.006, lerp3(HALO0, HALO, min(1, s * 1.6))], [1, 0.012, lerp3(VEIN, TIP, s * 0.9)]]) { const A = pull(a, d), B = pull(b, d), k = c.map((q) => q * beat); T.quad(at(h(A, -w0 * wide)), at(h(A, w0 * wide)), at(h(B, w1 * wide)), at(h(B, -w1 * wide)), k, [0, 0.04, 0]); } };
  for (let k = 0; k < n; k++) strip(g[k][2], g[k + 1][2], 0.036 * (1 - k / n * 0.85), 0.036 * (1 - (k + 1) / n * 0.85), k / n);
  for (let k = 0; k < n - 4; k += 1.6) for (const side of [-1, 1]) { const m = 4, w = 0.02 * (1 - k / n * 0.6); for (let i = 0; i < m; i++) { const p = (f) => point(k + 2.6 * f ** 1.5, side * 0.72 * Math.sqrt(f) * f ** 0.35); strip(p(i / m), p((i + 1) / m), w * (1 - i / m * 0.85), w * (1 - (i + 1) / m * 0.85), k / n + 0.05 + i * 0.03); } } }
/** The petals and the stage, as triangles. x, z: where the flower stands. */
export function moonMesh(o, X = 0, Z = 0, eye = VIEW) {
  const near = typeof eye === 'function' && o.dark > 0.01; const T = new Tris(near ? 7600 : 1700); const at = (p) => [p[0] + X, p[1], p[2] + Z];
  for (let i = 0; i < MOON.petals; i++) { const { g, phi } = petal(o, i); const n = g.length;
    for (let k = 0; k < n - 1; k++) for (let j = 0; j < 4; j++) { const a = g[k][j], b = g[k][j + 1], c = g[k + 1][j + 1], d = g[k + 1][j]; let N = cross(a, b, d); const mid = (k + 0.5) / (n - 1); const inward = N; const e = typeof eye === 'function' ? eye(a) : eye; let f = inward[0] * e[0] + inward[1] * e[1] + inward[2] * e[2]; if (f < 0) N = N.map((q) => -q); const inside = f < 0 ? 1 : 0; // the side you look at
        const rib = (j === 1 || j === 2) && mid < 0.86; let c3 = inside ? (rib ? RIB : mid > 0.8 ? LIP : PIN) : rib ? OUTR : OUT; N = [N[0] * 0.75, N[1] * 0.75 + 0.62, N[2] * 0.75]; { const l = hypot(...N); N = N.map((q) => q / l); } const gl = o.glow * (0.45 + 0.55 * (1 - mid)); if (gl > 0) { c3 = lerp3(c3, WARM, gl * 0.7); N = N.map((q) => q * (1 - gl * 0.85)); } if (near && inside) { const low = Math.exp(-mid * 3); c3 = lerp3(c3, lerp3(DEEP, EMBER, low), o.dark); const m = hypot(...N) || 1; N = N.map((q) => q / m * (1 - 0.3 * low * o.dark)); } T.quad(at(a), at(b), at(c), at(d), c3, N); }
    if (near) veins(T, at, g, phi, o);
    for (const j of [0, 4]) for (let k = 0; k < n - 1; k++) { const a = g[k][j], b = g[k + 1][j], q = j ? 1 : -1, z = g[k][2], y = g[k + 1][2]; const push = (p, m) => p.map((v, h) => v + (v - m[h]) * 0.075); T.quad(at(a), at(push(a, z)), at(push(b, y)), at(b), INKC, [0, 1, 0]); void q; } }
  // the stage: a floor with a star in it, tilting on its stalk
  const R = MOON.stage, n = 30; const pt = (r, a, d = 0) => { const x = sin(a) * r, z = cos(a) * r; return at([x, o.up(x, z) + d, z]); }; const tl = [-o.tilt * sin(o.lean), 1, -o.tilt * cos(o.lean)];
  for (let i = 0; i < n; i++) { const a = o.spin + i / n * TAU, b = o.spin + (i + 1) / n * TAU, m = (a + b) / 2; const star = i % 5 === 0 || i % 5 === 4; T.tri(at([0, o.base, 0]), pt(0.55, a), pt(0.55, b), col('#ffe08a'), tl); T.quad(pt(0.55, a), pt(1.55, a), pt(1.55, b), pt(0.55, b), star ? col('#f7e3f7') : col('#fff6da'), tl); T.quad(pt(1.5, a), pt(R - 0.07, a), pt(R - 0.07, b), pt(1.55, b), i % 2 ? col('#cdb7ee') : col('#e4d6f8'), tl); T.quad(pt(R - 0.07, a), pt(R, a), pt(R, b), pt(R - 0.07, b), INKC, tl); T.quad(pt(R, a), pt(R, a, -0.2), pt(R, b, -0.2), pt(R, b), col('#a98fdc'), [sin(m), 0.2, cos(m)]); }
  if (o.rise > 0.03) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, m = (a + b) / 2, q = (r, w, h) => at([sin(w) * r, h, cos(w) * r]); T.quad(q(1.5, a, o.base - 0.16), q(0.62, a, 0.75), q(0.62, b, 0.75), q(1.5, b, o.base - 0.16), i % 2 ? col('#9fd07c') : col('#8bc46a'), [sin(m), -0.2, cos(m)]); }
  return T.used;
}

// ------------------------------------------------------------------------------------------------ the ship in the bottle
export const BOTTLE = { y: 1.98, r: 1.72, wall: 1.62, x0: -3.1, x1: 2.28, seats: 10 };
/** calm: the ship leans three degrees and the room does not go round. */
export function bottle(u, start, calm = false) { const o = { u, eve: start >= EVENING ? 1 : 0, ship: 0, sea: 0, cork: 0, pop: -1 }; if (u < 0) return o; const w = u * TAU / 3.6;
  const big = S(2, 14, u) * (1 - S(37, 46, u)); o.ship = sin(w) * (0.04 * S(0, 3, u) * (1 - S(44, 48.5, u)) + 0.12 * big) * (calm ? 0.33 : 1); if (calm) { o.sea = -sin(w + 0.35) * 0.1 * S(2, 10, u) * (1 - S(38, 47, u)); o.pop = u > 41 ? u - 41 : -1; return o; } const osc = S(7, 18, u) * (1 - S(20, 24.5, u)) + 0.3 * S(35, 37, u) * (1 - S(40, 47, u)); o.sea = -sin(w + 0.35) * 0.95 * osc - PI * (S(22, 28, u) + S(30.5, 37, u));
  o.pop = u > 41 ? u - 41 : -1; return o; }
/** Five on each side, looking at each other, turning with the ship about the bar in the middle of the bottle. */
export function bottleSeat(o, seat) { const side = seat % 2 ? 1 : -1, k = (seat >> 1) - 2; const [y, z] = rolled(-0.6, side * 0.36, o.ship); return [k * 0.44, BOTTLE.y + y, z, side > 0 ? PI : 0, o.ship]; }
export const rolled = (y, z, a) => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
const WALLC = { day: { sky: ['#a9e2f7', '#8ed6f3', '#c3ecfa'], sea: ['#3fa9dc', '#2f93cb', '#55bfe6'], foam: '#ffffff', cloud: '#ffffff', sun: '#ffd23e', whale: '#5a86b8', belly: '#e9f4fb', fish: '#ff9c3a' }, eve: { sky: ['#2c3b7d', '#25326d', '#35478f'], sea: ['#1f6f9f', '#195c89', '#2a83b0'], foam: '#7dfbe4', cloud: '#55659f', sun: '#fff3c4', whale: '#7fd8ee', belly: '#d8fbff', fish: '#ffe08a' } };
/** What is painted on the wall at x along and angle a round. a 0 is the lowest line, PI the highest. Gives a colour and how much light it gives itself. */
export function wall(x, a, eve) { const C = eve ? WALLC.eve : WALLC.day; const b = Math.abs(((a + PI * 3) % TAU) - PI), left = ((a + PI * 3) % TAU) - PI < 0; const crest = 1.18 + 0.1 * sin(x * 2.4 + (left ? 0 : 1.7)) + 0.05 * sin(x * 5.3 + 1); const h = Math.abs(sin(x * 91.7 + a * 47.3) * 4375.5) % 1; const g = eve ? 1 : 0;
  // the whale swims in the sky side of the wall, that is where nobody expects her
  const wx = x + 0.3, wa = a - 1.72, body = (wx / 1.15) ** 2 + (wa / 0.4) ** 2 < 1, tail = wx < -0.85 && wx > -1.75 && Math.abs(Math.abs(wa) - (-wx - 0.95) * 0.42) < 0.13;
  if (b > crest) { if (body || tail) { const eye = hypot(wx - 0.72, wa * 1.1 - 0.1) < 0.09; return eye ? ['#173f45', g] : wa > 0.17 && body && wx > -0.5 ? [C.belly, g * 0.9] : [C.whale, g * 0.75]; }
    if (eve && h > 0.985) return ['#fff8d8', 1];
    const cl = (cx, ca, s) => ((x - cx) / (0.62 * s)) ** 2 + ((a - ca) / (0.17 * s)) ** 2 < 1 || ((x - cx - 0.3) / (0.4 * s)) ** 2 + ((a - ca - 0.09) / (0.17 * s)) ** 2 < 1; if (cl(-2.4, PI * 0.95, 1) || cl(1.1, PI * 0.98, 0.9) || cl(-2.2, PI * 1.3, 1) || cl(-0.6, PI * 1.42, 0.8)) return [C.cloud, 0]; const q = floor((b - crest) * 2.6); return [C.sky[q % 3], g * 0.15]; }
  if (crest - b < 0.075) return [C.foam, g]; const wv = Math.abs(sin(x * 3.1 + floor(b * 5.5) * 2.1)); if (wv > 0.93 && (b * 5.5) % 1 < 0.3) return [C.foam, g * 0.9];
  for (const [fx, fa] of [[-1.7, 0.5], [0.7, -0.45], [1.35, 0.72], [-0.4, 0.9]]) { const p = ((x - fx) / 0.17) ** 2 + ((a - fa - (a > PI ? TAU : 0)) / 0.05) ** 2; if (p < 1 || (x - fx < -0.12 && x - fx > -0.27 && Math.abs(a - fa - (a > PI ? TAU : 0)) < (fx - x - 0.1) * 0.35)) return [C.fish, g]; } return [C.sea[floor(b * 2.4 + 3 + 0.3 * sin(x * 2)) % 3], g * 0.25]; }
/** The inside of the bottle, round its own middle line. It turns in the drawing, so it is made only once. */
export function wallMesh(eve) { const nx = 58, na = 116; const T = new Tris(nx * na * 2 + na * 20 * 2); const { x0, x1, wall: R } = BOTTLE; const cache = {}; const C = (h) => (cache[h] ??= col(h)); const rAt = (x) => (x > 1.35 ? R * Math.sqrt(max(0.05, 1 - ((x - 1.35) / 0.98) ** 2)) : x < x0 + 0.25 ? R - 0.12 * (1 - (x - x0) / 0.25) ** 2 : R);
  for (let i = 0; i < nx; i++) for (let k = 0; k < na; k++) { const xa = mix(x0, x1, i / nx), xb = mix(x0, x1, (i + 1) / nx), a = k / na * TAU, b = (k + 1) / na * TAU, m = (a + b) / 2; const [c, g] = wall((xa + xb) / 2, m, eve); const P = (x, w) => { const r = rAt(x); return [x, -cos(w) * r, sin(w) * r]; }; const n = [0, -cos(m), sin(m)].map((v) => v * (1.02 - g)); T.quad(P(xa, a), P(xb, a), P(xb, b), P(xa, b), C(c), n); }
  const r0 = rAt(x0); for (let j = 0; j < 20; j++) for (let k = 0; k < na; k++) { const a = k / na * TAU, b = (k + 1) / na * TAU, m = (a + b) / 2, ra = r0 * j / 20, rb = r0 * (j + 1) / 20, rm = (ra + rb) / 2; const y = -cos(m) * rm; const l = -0.38 * R + 0.07 * sin(rm * sin(m) * 5); const C2 = eve ? WALLC.eve : WALLC.day; const sun = hypot(y - 0.75, rm * sin(m) + 0.3) < 0.33; const c = sun ? C2.sun : y > l ? C2.sky[floor(max(0, y - l) * 1.6) % 3] : y > l - 0.09 ? C2.foam : C2.sea[floor(max(0, l - y) * 3) % 3]; const g = sun ? 1 : eve ? 0.25 : 0; const P = (r, w) => [x0, -cos(w) * r, sin(w) * r]; T.quad(P(ra, a), P(rb, a), P(rb, b), P(ra, b), C(c), [1.02 - g, 0, 0].map((v, q) => (q ? 0 : -v))); }
  return T.used; }

// ------------------------------------------------------------------------------------------------ the sun clock
export const CLOCK = { turn: 0.62, seats: 8, side: 2.3, z: 0.75, low: 0.34, high: 4.0 };
export const HOURS = ['rooster', 'bee', 'butterfly', 'squirrel', 'lizard', 'tortoise', 'dragonfly', 'duck', 'swallow', 'rabbit', 'hedgehog', 'bat', 'owl']; // 8 to 20 o'clock
export function clockwork(t, u) { const sec = t * SEC; const o = { swing: 0.24 * sin(sec * TAU / 2.6), hand: min(1, max(0, t / 1200)), t };
  const h = Math.round((t + 17) / 100), d = t - h * 100; o.hour = min(12, max(0, h)); o.out = d > -28 && d < -6 ? (d + 28) / 22 : t > 1 && t < 23 ? (t - 1) / 22 : -1; /* the first animal comes just after the gate opens */ const q = ((t % 50) + 50) % 50; o.bird = q > 0 && q < 9 ? S(0, 1, q) * (1 - S(8, 9, q)) * (0.8 + 0.2 * sin(q * SEC * TAU / 0.8)) : 0;
  const up = u < 0 ? 0 : S(1.5, 9.5, u) * (1 - S(18.5, 25, u)); const bob = u < 0 ? 0 : S(8, 10, u) * (1 - S(16.5, 18.5, u)) * sin((u - 9) * TAU / 6.4) * 0.24; o.cones = [CLOCK.low + (CLOCK.high - CLOCK.low) * up + bob, CLOCK.low + (CLOCK.high - CLOCK.low) * up - bob]; return o; }
const about = (x, z) => { const c = cos(CLOCK.turn), s = sin(CLOCK.turn); return [x * c + z * s, -x * s + z * c]; };
export const clockAt = about;
export function clockSeat(o, seat) { const side = seat % 2 ? 1 : -1, k = seat >> 1, a = k * TAU / 4 + PI / 4; const [x, z] = about(side * CLOCK.side + sin(a) * 0.285, CLOCK.z + cos(a) * 0.285); return [x, o.cones[side > 0 ? 1 : 0] + 0.14, z, a + CLOCK.turn]; }
/** Where the animal of the hour is on its balcony: out of the left door, a bow in the middle, in at the right. */
export function hourAnimal(o) { if (o.out < 0) return null; const f = o.out; const a = f < 0.36 ? S(0, 0.36, f) * 0.5 : f < 0.64 ? 0.5 : 0.5 + S(0.64, 1, f) * 0.5; const w = (a - 0.5) * 2.3; const x = sin(w) * 0.78, z = 0.52 + cos(w) * 0.6; const face = f < 0.33 ? 1.25 : f > 0.67 ? 1.25 : 0; const hop = f > 0.4 && f < 0.6 ? Math.abs(sin((f - 0.4) * 5 * PI * 2)) * 0.14 : 0; const [X, Z] = about(x, z); return { x: X, z: Z, h: 4.42 + hop, turn: CLOCK.turn + face, kind: HOURS[o.hour] }; }
export const SHOWS = { moon: { seat: moonSeat }, bottle: { seat: bottleSeat }, clock: { seat: clockSeat } };
