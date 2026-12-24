// The themes as data: rows of paint, what lies on the ground, what falls, the light, and what hangs where. Nothing here knows a ride.
export const KEYS = ['xmas', 'lny', 'hallo'];
/** Four rows of paint for each theme. R: rides and stalls. P: petals, for the flower wheel and flowers. L and M: what grows. */
const PAINT = {
  xmas: {
    R: { '#ff6a55': '#dd3338', '#ff8f7d': '#e8565a', '#5fc4ee': '#3d9b67', '#2f7de0': '#237a4b', '#5fb7e8': '#dd3338', '#ff9dbb': '#dd3338', '#fff8ea': '#ffffff', '#fff0cf': '#ffffff', '#ffb52e': '#dd3338', '#8bd3a0': '#d9ecf7', '#8bd3f5': '#4fae78', '#ffe08a': '#ffffff', '#7fb8a4': '#dd3338', '#e9d3a4': '#dfe9f2', '#c98f5a': '#b8705a', '#fff3dc': '#f7f3ee', '#b9e28d': '#e3eef6', '#8bc46a': '#b9cfe0' },
    P: { '#ffd23e': '#dd3338', '#ffb52e': '#b9262c', '#8a5a34': '#e8b93a', '#a8744d': '#ffd95c', '#ff8f7d': '#e8565a', '#5fc4ee': '#3d9b67', '#ff6a55': '#dd3338', '#2f7de0': '#237a4b', '#e9d3a4': '#dfe9f2', '#c98f5a': '#b8705a', '#5fa84c': '#2f8f5b', '#6cc35a': '#3da56b', '#8bd36f': '#4fae78' },
    L: { '#6cc35a': '#3f9a63', '#5fb552': '#358a57', '#7acb66': '#4dab70', '#ff6a55': '#dd3338', '#ff9dbb': '#cfe2f2', '#ffb9cb': '#e2eefa', '#ff8fae': '#b9d3e8', '#3f8f5a': '#2f8455', '#5fc4ee': '#cfeefb', '#8fdcf2': '#e3f6fd' } },
  lny: {
    R: { '#ff6a55': '#d9262c', '#ff8f7d': '#ea4a45', '#5fc4ee': '#d9262c', '#2f7de0': '#1f8f7d', '#5fb7e8': '#d9262c', '#ff9dbb': '#ea4a45', '#fff8ea': '#ffd257', '#fff0cf': '#ffe7a6', '#ffffff': '#ffd257', '#ffd23e': '#ffc02e', '#8bd3a0': '#ea4a45', '#8bd3f5': '#2aa38f', '#ffe08a': '#ffd257', '#7fb8a4': '#1f8f7d', '#e9d3a4': '#f0c9a0', '#c98f5a': '#c2352f', '#b9e28d': '#f0c9a0', '#8bc46a': '#c2352f', '#aab6bd': '#c9a77a' },
    P: { '#ffd23e': '#ff7f9f', '#ffb52e': '#f0587c', '#8a5a34': '#d9262c', '#a8744d': '#ffc02e', '#ff8f7d': '#ea4a45', '#5fc4ee': '#ffd257', '#ff6a55': '#d9262c', '#2f7de0': '#ffc02e', '#fff8ea': '#ffe7a6', '#e9d3a4': '#f0c9a0', '#c98f5a': '#c2352f', '#ff9dbb': '#ff7f9f', '#c79bf0': '#ffc02e' },
    L: { '#6cc35a': '#ffa6bf', '#5fb552': '#ff8fae', '#7acb66': '#ffbfd0', '#ff6a55': '#ffe08a', '#a8744d': '#7d5238' } },
  hallo: {
    R: { '#ff6a55': '#f27a1c', '#ff8f7d': '#f79a45', '#5fc4ee': '#8a5fd0', '#2f7de0': '#6a44b0', '#5fb7e8': '#7a50c2', '#ff9dbb': '#8a5fd0', '#fff8ea': '#ffe9c4', '#fff0cf': '#ffe0ae', '#8bd3a0': '#a8c94a', '#8bd3f5': '#a98be0', '#ffe08a': '#f79a45', '#7fb8a4': '#6a44b0', '#e9d3a4': '#c9a27a', '#c98f5a': '#6a4a58', '#b9e28d': '#c8bf74', '#8bc46a': '#7a6a4a', '#fff3dc': '#f1e0c8' },
    P: { '#ffd23e': '#f79a2e', '#ffb52e': '#e0641a', '#8a5a34': '#4d3a6e', '#a8744d': '#6a4a98', '#ff8f7d': '#8a5fd0', '#5fc4ee': '#a8c94a', '#ff6a55': '#6a44b0', '#2f7de0': '#7c9a30', '#e9d3a4': '#c9a27a', '#c98f5a': '#6a4a58', '#5fa84c': '#6b6a3a', '#6cc35a': '#7f7d44', '#8bd36f': '#98924e' },
    L: { '#6cc35a': '#e8862e', '#5fb552': '#d56a26', '#7acb66': '#f0a63c', '#ff6a55': '#ffd23e', '#ff9dbb': '#c9503a', '#ffb9cb': '#dd6c4a', '#ff8fae': '#b04032', '#3f8f5a': '#5b7a4a' },
    M: { '#6cc35a': '#efc04a', '#5fb552': '#d9a338', '#7acb66': '#f7d36c', '#ff6a55': '#e8862e', '#ff9dbb': '#e8862e', '#ffb9cb': '#f0a63c', '#ff8fae': '#d56a26' } } };
/** The number of a row: 0 is as it was. */
export const rowNo = (t, w) => 1 + KEYS.indexOf(t) * 4 + 'RPLM'.indexOf(w);
export const SNOW = [...'RPLM'].reduce((a, w) => a | (1 << rowNo('xmas', w)), 0);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** The sketch has pictures in full colour, so a row is looked up by colour here. In the game each pixel holds the number of a colour and this is one line of the palette. */
export function paintTable(images) { const seen = new Set(); for (const im of images) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const q = new Uint32Array(x.getImageData(0, 0, im.width, im.height).data.buffer); let l = 0; for (const v of q) if (v !== l) { l = v; if (v >>> 24) seen.add(v & 0xffffff); } }
  const rows = KEYS.length * 4, data = new Uint8Array(64 * 64 * 64 * rows * 4); const inks = [(v) => v, (v, k) => v * 0.36 + [14, 16, 34][k], (v, k) => v * 0.5 + [8, 10, 26][k]];
  KEYS.forEach((t) => [...'RPLM'].forEach((w) => { const row = rowNo(t, w) - 1; const list = Object.entries(PAINT[t][w] ?? {}).map(([a, b]) => [rgb(a), rgb(b)]); for (const v of seen) { const c = [v & 255, (v >> 8) & 255, (v >> 16) & 255]; let best = null, near = 5; for (const [a, b] of list) for (const f of inks) { const d = Math.max(...a.map((x, k) => Math.abs(f(x, k) - c[k]))); if (d < near) { near = d; best = b.map(f); } } if (!best) continue; const i = ((row * 64 + (c[2] >> 2)) * 4096 + (c[1] >> 2) * 64 + (c[0] >> 2)) * 4; data.set([...best.map(Math.round), 255], i); } })); return { data, rows }; }
/** Light over the whole park, only when the whole park wears the theme. Gentle: the sun of the game stays the sun. */
const TINT = { xmas: { day: [0.97, 1.0, 1.05], dusk: [0.92, 1.0, 1.14] }, lny: { day: [1.03, 1.0, 0.97], dusk: [1.1, 0.96, 0.95] }, hallo: { day: [1.05, 0.98, 0.93], dusk: [1.12, 0.92, 1.1] } };
/** While the rockets fly, the sky over the park gets darker, slowly, so that they shine. */
const dim = (l, time) => { const k = 1 - 0.3 * Math.min(1, Math.max(0, (time - 1108) / 14)); return k === 1 ? l : { ...l, sky: l.sky.map((x) => x * k) }; };
export function themeLight(l_, t, time = 0) { const l = dim(l_, time); const q = TINT[t]; if (!q) return l; const m = q.day.map((x, i) => x + (q.dusk[i] - x) * l.night); return { ...l, sky: l.sky.map((x, i) => x * m[i]), sun: l.sun.map((x, i) => x * m[i]) }; }
/** What falls, as a colour and how much of it. */
export const FALL = { xmas: [1, 1, 1, 0.42], lny: [1, 0.72, 0.80, 0.07], hallo: [0.93, 0.50, 0.18, 0.05] };
export const SPARKS = { xmas: [[1, 1, 1], [1, 0.36, 0.36], [0.45, 0.95, 0.6], [1, 0.85, 0.4]], lny: [[1, 0.32, 0.26], [1, 0.80, 0.30], [1, 0.60, 0.25], [1, 0.62, 0.72]], hallo: [[1, 0.58, 0.16], [0.75, 0.48, 1], [0.72, 0.95, 0.36]] };
/** What two of three rockets open into. */
export const SHOW = { xmas: 'star', lny: 'flower', hallo: 'pumpkin' };
/** A string: what the cord is made of, how close, which lights, and what hangs at every hook. */
export const STRING = { xmas: { cord: 'cord', step: 0.11, lights: ['l0', 'l1', 'l0', 'l2'], each: 2, hang: 'hang', every: 2 }, lny: { cord: 'cord', step: 0.09, lights: [], each: 0, hang: 'hang', every: 1 }, hallo: { cord: 'cord', step: 0.1, lights: ['l0', 'l1', 'l0', 'l2'], each: 3, hang: 'hang', every: 2 } };
/** The colour of its lamps, as a number of the glow program. */
export const GLOW = { xmas: 0, lny: 1, hallo: 2 };
/** Rails and supports of a coaster that wears the theme. */
export const RAILS = { xmas: ['#dd3338', '#f4f8fc'], lny: ['#d9262c', '#ffc02e'], hallo: ['#7a50c2', '#c9a27a'] };
