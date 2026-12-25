/** Lines as a child draws them with a sign in it for a piece of a real coaster (docs/loops.md): an oval with small signs. */
const TAU = Math.PI * 2;

/**
 * @typedef {{ t: number, kind: 'loop'|'eee'|'snail'|'zig'|'peak', r?: number, n?: number, h?: number }} Sign
 * `t`: how far round, 0 to 1; `r`: half as wide as a curl is; `n`: how many; `h`: how high a point is, in tiles
 */
/** A sign as steps forward and aside from where it begins, and how far on the oval goes on after it. @param {Sign} sign */
function drawnAs({ kind, r = kind === 'snail' ? 2 : 1.4, n = kind === 'zig' ? 3 : 2, h = kind === 'zig' ? 2 : 3 }) {
  const out = [];
  const curl = (rounds, on, size) => {
    for (let q = 1; q <= 24 * rounds; q++) {
      const a = q / 24 * TAU;
      const wide = r * (1 - size * Math.floor(q / 24));
      out.push([wide * Math.sin(a) + on * q / 24, wide * (1 - Math.cos(a))]);
    }
  };
  if (kind === 'loop') curl(1, 0, 0);
  if (kind === 'snail') curl(n, 0, 0.12);
  if (kind === 'eee') curl(n, r * 1.1, 0);
  if (kind === 'peak') out.push([0.8, h], [1.6, 0]);
  if (kind === 'zig') for (let c = 0; c < n; c++) out.push([2.4 * c + 1.2, h], [2.4 * c + 2.4, 0]);
  const far = { loop: 0, snail: 0, eee: n * r * 1.1, peak: 1.7, zig: n * 2.4 }[kind];
  return { out, far };
}

/**
 * An oval with signs on it. @param {number} cx @param {number} cy of its middle @param {number} rx @param {number} ry
 * @param {Sign[]} signs @param {{ from?: number, steps?: number }} [how] `from`: where it begins, radians
 * @returns {[number, number][]}
 */
export function withSigns(cx, cy, rx, ry, signs, { from = Math.PI, steps = 200 } = {}) {
  const at = (i) => /** @type {[number, number]} */ ([cx + rx * Math.cos(from + i / steps * TAU), cy + ry * Math.sin(from + i / steps * TAU)]);
  const left = [...signs].sort((a, b) => a.t - b.t);
  const line = [];
  for (let i = 0; i <= steps; i++) {
    const p = at(i);
    line.push(p);
    while (left.length && left[0].t <= i / steps) {
      const { out, far } = drawnAs(left.shift());
      const b = at(i + 1);
      const long = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const u = [(b[0] - p[0]) / long, (b[1] - p[1]) / long];
      for (const [f, o] of out) line.push([p[0] + u[0] * f + u[1] * o, p[1] + u[1] * f - u[0] * o]);
      while (i < steps && Math.hypot(at(i)[0] - p[0], at(i)[1] - p[1]) < far) i++;
    }
  }
  return line;
}

/** Nine lines that a child might draw, around a place: the measure of how often a sign gets its piece. */
export const nineLines = (cx, cy) => ({
  loop: withSigns(cx, cy, 9, 6, [{ t: 0.5, kind: 'loop', r: 1.5 }]),
  twoLoops: withSigns(cx, cy, 10, 7, [{ t: 0.35, kind: 'loop', r: 1.5 }, { t: 0.7, kind: 'loop', r: 1.1 }]),
  curls: withSigns(cx, cy, 10, 7, [{ t: 0.45, kind: 'eee', r: 1.2 }]),
  snail: withSigns(cx, cy, 10, 7, [{ t: 0.55, kind: 'snail' }]),
  point: withSigns(cx, cy, 9, 6, [{ t: 0.55, kind: 'peak' }]),
  waves: withSigns(cx, cy, 10, 7, [{ t: 0.5, kind: 'zig' }]),
  earlyPoint: withSigns(cx, cy, 10, 7, [{ t: 0.3, kind: 'peak' }]),
  loopAndCurls: withSigns(cx, cy, 14, 9, [{ t: 0.4, kind: 'loop', r: 1.5 }, { t: 0.75, kind: 'eee', r: 1.2 }]),
  everything: withSigns(cx, cy, 14, 9, [{ t: 0.3, kind: 'loop', r: 1.5 }, { t: 0.5, kind: 'eee', r: 1.2 }, { t: 0.75, kind: 'snail' }]),
});
