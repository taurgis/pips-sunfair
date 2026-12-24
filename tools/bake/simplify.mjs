/**
 * @file Fewer triangles with the same silhouette: edges are collapsed one by one, the one that changes the shape least
 * first (quadric error, Garland and Heckbert). A point only ever moves onto a point that was there, so colours and round
 * normals stay true. When no edge can go any more, the smallest loose pieces go. Eyes and mouths are never among them:
 * they are counted apart, or a face would be blank at the size of the park.
 */

const sub = (p, a, b) => [p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalOf = (p, a, b, c) => cross(sub(p, b, a), sub(p, c, a));

/** Adds the plane through point `at` with normal `n`, `weight` heavy, to the quadric of a vertex. */
function plane(q, v, n, p, at, weight) {
  const length = Math.hypot(n[0], n[1], n[2]);
  if (!length) return;
  const [a, b, c] = [n[0] / length, n[1] / length, n[2] / length];
  const d = -(a * p[at * 3] + b * p[at * 3 + 1] + c * p[at * 3 + 2]);
  const add = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d];
  for (let k = 0; k < 10; k++) q[v * 10 + k] += add[k] * weight;
}

function errorAt(q, u, v, p) {
  const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2];
  const s = (k) => q[u * 10 + k] + q[v * 10 + k];
  return (
    s(0) * x * x + 2 * s(1) * x * y + 2 * s(2) * x * z + 2 * s(3) * x + s(4) * y * y + 2 * s(5) * y * z + 2 * s(6) * y + s(7) * z * z +
    2 * s(8) * z + s(9)
  );
}

/** A queue that gives the smallest first; of two alike, the one that came first. */
function createHeap() {
  const items = [];
  let count = 0;
  const before = (a, b) => a.cost < b.cost || (a.cost === b.cost && a.order < b.order);
  return {
    push(item) {
      item.order = count++;
      let i = items.push(item) - 1;
      while (i && before(item, items[(i - 1) >> 1])) {
        items[i] = items[(i - 1) >> 1];
        i = (i - 1) >> 1;
      }
      items[i] = item;
    },
    pop() {
      const top = items[0];
      const last = items.pop();
      if (items.length) {
        let i = 0;
        for (let c = 1; c < items.length; c = i * 2 + 1) {
          if (c + 1 < items.length && before(items[c + 1], items[c])) c++;
          if (!before(items[c], last)) break;
          items[i] = items[c];
          i = c;
        }
        items[i] = last;
      }
      return top;
    },
  };
}

/** The quadrics of all vertices. An edge where the colour changes, or with nothing beside it, holds its place more. */
function quadrics(p, faces) {
  const q = new Float64Array((p.length / 3) * 10);
  const edges = new Map();
  for (const face of faces) {
    const n = normalOf(p, ...face.v);
    const area = Math.hypot(...n) / 2;
    for (let k = 0; k < 3; k++) {
      const a = face.v[k], b = face.v[(k + 1) % 3];
      plane(q, a, n, p, a, area);
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      const seen = edges.get(key);
      if (seen) seen.faces.push(face);
      else edges.set(key, { a, b, faces: [face] });
    }
  }
  for (const { a, b, faces: beside } of edges.values()) {
    if (beside.length === 2 && beside[0].key === beside[1].key) continue;
    for (const face of beside) {
      const along = sub(p, b, a);
      const wall = cross(along, normalOf(p, ...face.v));
      const weight = dot(along, along) * 2;
      plane(q, a, wall, p, a, weight);
      plane(q, b, wall, p, a, weight);
    }
  }
  return q;
}

/** Whether moving `u` onto `v` turns a triangle over. */
function folds(p, around, u, v) {
  return around.some((face) => {
    if (face.v.includes(v)) return false;
    const before = normalOf(p, ...face.v);
    const after = normalOf(p, ...face.v.map((i) => (i === u ? v : i)));
    return dot(before, after) <= 0.2 * Math.hypot(...before) * Math.hypot(...after);
  });
}

function createCollapser(p, faces) {
  const q = quadrics(p, faces);
  const around = Array.from({ length: p.length / 3 }, () => new Set());
  for (const face of faces) for (const v of face.v) around[v].add(face);
  const version = new Uint32Array(p.length / 3);
  const heap = createHeap();
  let left = faces.length;
  const offer = (u, v) => heap.push({ u, v, at: version[u] + version[v], cost: errorAt(q, u, v, p) });
  const offerAll = (u) => {
    const near = new Set();
    for (const face of around[u]) for (const v of face.v) if (v !== u) near.add(v);
    for (const v of near) {
      offer(u, v);
      offer(v, u);
    }
  };
  const drop = (face) => {
    face.gone = true;
    left--;
    for (const v of face.v) around[v].delete(face);
  };
  function collapse(u, v) {
    for (const face of [...around[u]]) {
      if (face.v.includes(v)) {
        drop(face);
        continue;
      }
      const corner = face.v.indexOf(u);
      face.v[corner] = v;
      face.from[corner] = v;
      around[u].delete(face);
      around[v].add(face);
    }
    for (let k = 0; k < 10; k++) q[v * 10 + k] += q[u * 10 + k];
    version[u]++;
    version[v]++;
    offerAll(v);
  }
  for (let u = 0; u < p.length / 3; u++) offerAll(u);
  return {
    get left() {
      return left;
    },
    /** Collapses until `want` triangles are left, or nothing can go. */
    to(want) {
      for (let next = heap.pop(); next; next = heap.pop()) {
        if (left <= want) {
          heap.push(next);
          return;
        }
        const { u, v, at } = next;
        if (at !== version[u] + version[v] || !around[u].size || !around[v].size) continue;
        if (!folds(p, [...around[u]], u, v)) collapse(u, v);
      }
    },
  };
}

/** A mark is a loose piece this large at most (tiles from corner to corner) of triangles that say `mark`. */
const MARK = 0.12;
/** For each size: the triangles that a mark keeps. */
const MARK_KEEPS = [24, 10, 8];

/** How far it is from one corner of the box round a piece to the other. */
const sizeOf = ({ low, high }) => Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]);

/** The loose pieces of a shape, the smallest first. */
function pieces(p, faces) {
  const parent = Array.from({ length: p.length / 3 }, (_, i) => i);
  const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (const { v } of faces) for (const i of [v[1], v[2]]) parent[root(i)] = root(v[0]);
  const found = new Map();
  for (const face of faces) {
    const key = root(face.v[0]);
    const piece = found.get(key) ?? { faces: [], low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity] };
    piece.faces.push(face);
    for (const i of face.v) {
      for (let k = 0; k < 3; k++) {
        piece.low[k] = Math.min(piece.low[k], p[i * 3 + k]);
        piece.high[k] = Math.max(piece.high[k], p[i * 3 + k]);
      }
    }
    found.set(key, piece);
  }
  return [...found.values()].sort((a, b) => sizeOf(a) - sizeOf(b));
}

/** The smallest pieces that make up what is over `want`. */
function dropPieces(points, faces, want) {
  if (faces.length <= want) return faces;
  let over = faces.length - want;
  const gone = new Set();
  for (const piece of pieces(points, faces)) {
    if (over < piece.faces.length) continue;
    over -= piece.faces.length;
    for (const face of piece.faces) gone.add(face);
  }
  return faces.filter((f) => !gone.has(f));
}

/**
 * @param {number[]|Float64Array} points x, y, z of each welded point
 * @param {{ v: number[], key: string, mark?: boolean }[]} triangles the points of each and what kind it is (colour, lamp, part);
 *   `mark`: of the colour of eyes and mouths
 * @param {number[]} wants how many triangles each size may have, the largest first
 * @returns for each size its triangles: `v` the points now, `source` the triangle it was, `from` for each corner the point whose normal it takes
 */
export function simplify(points, triangles, wants) {
  const faces = triangles.map((t, source) => ({ v: [...t.v], from: [...t.v], key: t.key, source }));
  const marks = pieces(points, faces.filter((f) => triangles[f.source].mark)).filter((piece) => sizeOf(piece) <= MARK);
  const marked = new Set(marks.flatMap((piece) => piece.faces));
  const rest = faces.filter((f) => !marked.has(f));
  const collapser = createCollapser(points, rest);
  const little = createCollapser(points, [...marked]);
  return wants.map((want, size) => {
    little.to(marks.length * MARK_KEEPS[size]);
    const eyes = [...marked].filter((f) => !f.gone);
    collapser.to(want - eyes.length);
    const kept = dropPieces(points, rest.filter((f) => !f.gone), want - eyes.length);
    return [...kept, ...eyes].map((f) => ({ v: [...f.v], from: [...f.from], source: f.source }));
  });
}
