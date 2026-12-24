/**
 * @file How close a way comes to the track it has laid already. What is laid is kept in pieces of eight places
 * with the box round them, so that far pieces are passed at once.
 */

/** `before`: what was laid up to here. Gives a new list with this place added; nothing of the old one changes. */
export function laid(chunk, x, y, hx, hy, n) {
  if (!chunk || chunk.items.length >= 32) return { prev: chunk, items: [x, y, hx, hy], first: n, x0: x, x1: x, y0: y, y1: y };
  return {
    prev: chunk.prev, items: [...chunk.items, x, y, hx, hy], first: chunk.first,
    x0: Math.min(chunk.x0, x), x1: Math.max(chunk.x1, x), y0: Math.min(chunk.y0, y), y1: Math.max(chunk.y1, y),
  };
}

/** What it costs to lie `d` squared away from track that is laid: a crossing a little, side by side no way at all. */
function nearness(d, dot) {
  if (d >= 1.44) return 0;
  if (dot * dot > 0.7 && d < 0.95) return Infinity;
  return 0.4 + 7 * dot * dot;
}

/**
 * The cost of passing (x, y) towards (hx, hy). The last few places behind the car do not count.
 * `history`: the straight pieces at the station, as [x, y, hx, hy]; `from`: where the way started, next to them.
 */
export function crowding(chunk, n, x, y, hx, hy, history, from) {
  let cost = 0;
  for (let c = chunk; c; c = c.prev) {
    if (x < c.x0 - 1.2 || x > c.x1 + 1.2 || y < c.y0 - 1.2 || y > c.y1 + 1.2) continue;
    const { items, first } = c;
    for (let i = 0; i < items.length && first + i / 4 <= n - 6; i += 4) {
      const d = (x - items[i]) * (x - items[i]) + (y - items[i + 1]) * (y - items[i + 1]);
      cost = Math.max(cost, nearness(d, hx * items[i + 2] + hy * items[i + 3]));
    }
  }
  for (const p of history) {
    if (n < 6 && (p[0] - from.x) * (p[0] - from.x) + (p[1] - from.y) * (p[1] - from.y) < 9) continue;
    cost = Math.max(cost, nearness((x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1]), hx * p[2] + hy * p[3]));
  }
  return cost;
}
