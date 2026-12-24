/** The shapes a child draws first, each in several places of the open island: for the test and the measuring tool. */
const round = (cx, cy, rx, ry, from = 0, turns = 1, steps = 48) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = from + (i / steps) * Math.PI * 2 * turns;
  return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
});
const through = (cx, cy, points) => points.map(([x, y]) => [cx + x, cy + y]);
const curve = (cx, cy, at, steps = 64) => Array.from({ length: steps + 1 }, (_, i) => {
  const [x, y] = at(i / steps);
  return [cx + x, cy + y];
});

export const SHAPES = {
  circle: (cx, cy) => round(cx, cy, 8, 8),
  small: (cx, cy) => round(cx, cy, 3, 3),
  oval: (cx, cy) => round(cx, cy, 11, 6),
  eight: (cx, cy) => curve(cx, cy, (t) => [11 * Math.sin(t * Math.PI * 2), 5.5 * Math.sin(t * Math.PI * 4)]),
  heart: (cx, cy) => curve(cx, cy, (t) => {
    const a = t * Math.PI * 2;
    const x = 16 * Math.sin(a) ** 3;
    const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    return [x * 0.6, -y * 0.6];
  }),
  star: (cx, cy) => {
    const tips = Array.from({ length: 11 }, (_, i) => {
      const a = -Math.PI / 2 + (i % 10) * Math.PI / 5;
      const r = i % 2 ? 5 : 11;
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    return through(cx, cy, tips);
  },
  spiral: (cx, cy) => curve(cx, cy, (t) => [(10 - 7 * t) * Math.cos(t * Math.PI * 4), (10 - 7 * t) * Math.sin(t * Math.PI * 4)]),
  zigzag: (cx, cy) => through(cx, cy, [[-12, 3], [-8, -4], [-4, 3], [0, -4], [4, 3], [8, -4], [12, 3]]),
  scribble: (cx, cy) => through(cx, cy, [[-9, 1], [-6, -6], [1, -3], [-2, 4], [5, 6], [9, 0], [4, -6], [10, -7], [11, 5], [2, 9], [-8, 8], [-9, 2]]),
};

/** Five places with the most open ground round them, well apart, on a list of open tiles. */
export function placesOn(tiles) {
  const open = new Set(tiles.map(([x, y]) => `${Math.floor(x)},${Math.floor(y)}`));
  const room = ([cx, cy]) => {
    let n = 0;
    for (let y = -9; y <= 9; y += 3) for (let x = -9; x <= 9; x += 3) n += open.has(`${Math.floor(cx) + x},${Math.floor(cy) + y}`) ? 1 : 0;
    return n;
  };
  const best = tiles.map((tile) => [tile, room(tile)]).sort((a, b) => b[1] - a[1]);
  const out = [];
  for (const [[x, y]] of best) {
    if (out.every(([u, v]) => Math.hypot(u - x, v - y) > 11)) out.push([x, y]);
    if (out.length === 5) break;
  }
  return out;
}
