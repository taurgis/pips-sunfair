/**
 * @file The way from the top of the lift back to the brakes, for a car that cannot turn sharper than a real one.
 * It goes past marks along the drawn line, and round whatever is in the way: a search over places and headings,
 * cheapest first. The way is closed to the brakes with two bends and a straight.
 */
import { laid, crowding } from './crowd.js';
import { paths, walkAlong } from './dubins.js';
import { makeQueue } from './heap.js';
import { TAU, cos, length, nearest, sin } from './maths.js';
import { BRAKE, DROP, LEVEL_IN, RAIL, STEP, WALK } from './rules.js';

const HEADINGS = 32;
const COS = Array.from({ length: HEADINGS }, (_, i) => cos(i * TAU / HEADINGS));
const SIN = Array.from({ length: HEADINGS }, (_, i) => sin(i * TAU / HEADINGS));
const WIDEST = 5; // so far a way may go over ground where no post can stand
const MOST = 1200; // places looked at before the search gives up
const EAGER = 5; // how much the way still to go counts against the way gone
const PASSED = 2.5; // so close a mark is passed

/** Marks about every seven tiles along the line, moved off anything that cannot be passed. */
export function marksOf(line, field) {
  const out = [];
  for (let i = 10; i < line.length - 8; i += 14) {
    const [x, y] = line[i];
    let spot = null;
    for (let r = 0; r <= 4 && !spot; r++) {
      for (const [u, v] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) {
        if (field.passable(x + u, y + v)) {
          spot = [x + u, y + v];
          break;
        }
      }
    }
    if (spot) out.push(spot);
  }
  return out;
}

/** True when nothing under the last tiles of a way keeps the rail from coming down to the brakes. */
function comesDown(points, field) {
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[points.length - 1 - i];
    const room = RAIL + DROP * 0.8 * Math.max(0, i * STEP - LEVEL_IN + BRAKE - 0.5);
    if (room > WALK) return true;
    if (field.floor(x, y) > room) return false;
  }
  return true;
}

/** Closes a way to the pose of the brakes, when that goes without a long detour and without hitting anything. */
function close(node, goal, search) {
  const { field, radius, history, from } = search;
  if (length(goal.x - node.x, goal.y - node.y) > 14) return null;
  const pose = { x: node.x, y: node.y, a: node.h * TAU / HEADINGS };
  for (const way of paths(pose, goal, radius)) {
    if (way.len > 30) return null;
    const { points } = walkAlong(pose, way.parts, STEP);
    const high = search.ceiling(0.9);
    if (!points.every(([x, y]) => field.passable(x, y, high)) || !comesDown(points, field)) continue;
    let { span, x, y } = node;
    let crowd = 0;
    for (let i = 2; i < points.length && span <= WIDEST && crowd < Infinity; i += 3) {
      const hx = (points[i][0] - x) / 0.75;
      const hy = (points[i][1] - y) / 0.75;
      [x, y] = points[i];
      span = field.bare(x, y, hx, hy) ? span + 0.75 : 0;
      crowd += crowding(node.chunk, node.n, x, y, hx, hy, history, from);
    }
    if (span <= WIDEST && crowd < Infinity) return { points, cost: node.cost + crowd + way.len };
  }
  return null;
}

/** How far it still is, past every mark that is left, to the brakes. */
const ahead = (search, x, y, w) => length(search.marks[w][0] - x, search.marks[w][1] - y) + search.rest[w];

/** The distance to the piece of the drawn line that leads to mark `w`. */
function strayed(search, x, y, w) {
  const [bx, by] = search.marks[w];
  const [ax, ay] = w ? search.marks[w - 1] : [search.from.x, search.from.y];
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return length(x - ax - dx * t, y - ay - dy * t);
}

/** The places one stride further: straight on, or a bend of one or two headings to either side. */
function children(node, search, push) {
  const { field, stride, marks, history, ceiling, from } = search;
  const high = ceiling(node.w / marks.length);
  for (let level = -2; level <= 2; level++) {
    if (Math.abs(level - node.level) > 2) continue;
    const h = (node.h + level + HEADINGS) % HEADINGS;
    // the chord of the stride points halfway between the old and the new heading
    const hx = (COS[node.h] + COS[h]) * search.half[Math.abs(level)];
    const hy = (SIN[node.h] + SIN[h]) * search.half[Math.abs(level)];
    const x = node.x + hx * stride;
    const y = node.y + hy * stride;
    const mx = node.x + hx * stride / 2;
    const my = node.y + hy * stride / 2;
    if (!field.passable(x, y, high) || !field.passable(mx, my, high)) continue;
    // over a path or a yard nothing can stand, and the posts on both sides can only be so far apart
    const span = field.bare(x, y, hx, hy) ? node.span + stride : 0;
    if (span > WIDEST) continue;
    const crowd = crowding(node.chunk, node.n, mx, my, hx, hy, history, from);
    if (crowd === Infinity) continue;
    let { w } = node;
    let skip = 0;
    while (w < marks.length - 1 && length(marks[w][0] - x, marks[w][1] - y) < PASSED) w++;
    // a mark that cannot be reached is passed by at a distance, for a price
    if (w < marks.length - 1 && length(marks[w + 1][0] - x, marks[w + 1][1] - y) < PASSED * 2) {
      skip = 4;
      w++;
    }
    const cost = node.cost + stride * (1 + 0.25 * Math.min(6, strayed(search, x, y, w))) + Math.abs(level) * 0.05
      + Math.abs(level - node.level) * 0.1 + crowd * stride + skip;
    push({ x, y, h, level, w, span, cost, n: node.n + 1, parent: node, chunk: node.chunk, mx, my, hx, hy });
  }
}

/** The places of a finished way, `STEP` apart, from just after the start. */
function spell(node, search) {
  const nodes = [];
  for (let q = node; q.parent; q = q.parent) nodes.push(q);
  nodes.reverse();
  const points = [];
  for (const q of nodes) {
    const pose = { x: q.parent.x, y: q.parent.y, a: q.parent.h * TAU / HEADINGS };
    points.push(...walkAlong(pose, [{ k: q.level * TAU / HEADINGS / search.stride, len: search.stride }], STEP).points);
  }
  return points;
}

/**
 * `start`, `goal`: poses { x, y, a }, the angle of both a whole number of headings. `marks`: places to pass, in order.
 * `history`: what is laid already, as [x, y, heading x, heading y]. `ceiling(part)`: how high the rail can be
 * when this part of the marks is passed. Gives up to `most` ways, each the places after `start` up to `goal`.
 */
export function steer({ start, goal, marks, field, radius, history, ceiling, most = 2 }) {
  const all = [...marks, [goal.x, goal.y]];
  const rest = all.map(() => 0);
  for (let i = all.length - 2; i >= 0; i--) rest[i] = rest[i + 1] + length(all[i + 1][0] - all[i][0], all[i + 1][1] - all[i][1]);
  const stride = radius * 2 * TAU / HEADINGS; // two headings a stride make exactly this radius
  const half = [0, 1, 2].map((level) => {
    const turn = level * TAU / HEADINGS;
    // half the sum of the two headings, stretched to the length of the chord
    return level ? sin(turn / 2) / (turn / 2) / cos(turn / 2) / 2 : 0.5;
  });
  const search = { marks: all, rest, field, radius, stride, half, history, ceiling, from: start };
  const first = nearest(start.a / TAU * HEADINGS) % HEADINGS;
  const queue = makeQueue();
  queue.push({ x: start.x, y: start.y, h: first, level: 0, w: 0, span: 0, cost: 0, n: 0, parent: null, chunk: null }, 0);
  const seen = new Set();
  const out = [];
  const keyOf = (q) => (((q.w * 128 + nearest(q.x * 0.9)) * 128 + nearest(q.y * 0.9)) * HEADINGS) + (q.h >> 1);
  for (let looked = 0; queue.size && looked < MOST && out.length < most; looked++) {
    const node = queue.pop();
    const key = keyOf(node);
    if (seen.has(key)) continue;
    seen.add(key);
    if (node.parent) node.chunk = laid(node.chunk, node.mx, node.my, node.hx, node.hy, node.parent.n);
    if (node.w >= all.length - 2 && looked % 3 === 0) {
      const way = close(node, goal, search);
      if (way) {
        // ways that are alike say the same thing: keep different ones
        if (!out.some((o) => Math.abs(o.n - node.n) < 6)) out.push({ n: node.n, node, way });
        continue;
      }
    }
    children(node, search, (child) => {
      if (!seen.has(keyOf(child))) queue.push(child, child.cost + EAGER * ahead(search, child.x, child.y, child.w));
    });
  }
  out.sort((a, b) => a.way.cost - b.way.cost);
  return out.map(({ node, way }) => [...spell(node, search), ...way.points]);
}
