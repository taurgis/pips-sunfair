/**
 * @file The shapes of a model for riding along (`ShapeHead` in src/contracts/picture.js): each in three sizes, with the
 * numbers of colours of the pictures.
 */
import { numberOf } from './colours.mjs';
import { headOf } from './points.mjs';
import { simplify } from './simplify.mjs';
import { FLOOR, LAMP } from './triangles.mjs';
import { INK } from '../../art/kit/index.js';
import { FLOOR_PART } from '../../src/shared/shape.js';

/** The colour of eyes and mouths. */
const INK_NUMBER = numberOf(...[1, 3, 5].map((i) => parseInt(INK.slice(i, i + 2), 16)));

/** A point is stored in 2000ths of a tile. */
export const SCALE = 2000;
const POINT = 12;
/** For each size: the share of the triangles that stays, and how many at most. */
const SIZES = [
  [0.45, 1400],
  [0.16, 420],
  [0.05, 90],
];
/**
 * For each size what is kept at least: by a live part, so that its legs and its pole stay, and by a body (it says where
 * its hat goes), so that ears and paws are those of its picture when somebody steps onto a ride.
 */
export const LEAST = { live: [400, 200, 60], body: [600, 300, 90] };

/**
 * How many triangles each size may have. A model says `ride: { big, keep }` when it is large (`big` times as many) or
 * when it falls apart with few (`keep` at least), and `cap` when a size has more than its pixels can show: at most so
 * many for each size, 0 for no bound of its own. `cap` goes before the other two. `kind`: of `LEAST`, for a live part or
 * a body.
 */
export function limitsOf(total, { big = 1, keep = 0, cap = [] } = {}, kind = undefined) {
  return SIZES.map(([share, most], i) => {
    const least = Math.max(keep, 24 * big, LEAST[kind]?.[i] ?? 0);
    return Math.round(Math.min(total, Math.max(least, Math.min(total * share, most * big)), cap[i] || Infinity));
  });
}

/**
 * The colour of a triangle: that of most of its corners. Their mean would give a third colour along every edge between
 * two colours, such as round a white muzzle.
 */
function colourOf(colour, t) {
  const [a, b, c] = [0, 1, 2].map((k) => numberOf(...colour.subarray(t * 9 + k * 3, t * 9 + k * 3 + 3)));
  return b === c ? b : a;
}

/** The points that lie together become one, and every triangle says what kind it is. */
function weld(mesh) {
  const at = new Map();
  const points = [];
  /** For each point the normals that the corners there had. */
  const normals = [];
  const triangles = [];
  for (let t = 0; t < mesh.flags.length; t++) {
    const number = mesh.slot[t] || colourOf(mesh.colour, t);
    const lamp = mesh.flags[t] & LAMP ? 1 : 0;
    const part = mesh.part[t] || (mesh.flags[t] & FLOOR ? FLOOR_PART : 0);
    const key = `${number},${lamp},${part}`;
    const own = [];
    const v = [0, 1, 2].map((c) => {
      const o = t * 9 + c * 3;
      const place = [mesh.position[o], mesh.position[o + 1], mesh.position[o + 2]];
      const id = `${part},${place.map((n) => Math.round(n * 1000))}`;
      let i = at.get(id);
      if (i === undefined) {
        at.set(id, (i = points.length / 3));
        points.push(...place);
        normals.push([]);
      }
      const normal = [mesh.normal[o], mesh.normal[o + 1], mesh.normal[o + 2]];
      own.push(normal);
      normals[i].push({ normal, key });
      return i;
    });
    const mark = number === INK_NUMBER;
    if (v[0] !== v[1] && v[1] !== v[2] && v[2] !== v[0]) triangles.push({ v, key, number, lamp, mark, part, own });
  }
  return { points, normals, triangles };
}

/** Of the normals that were at a point, the one most like `normal`, of the same kind if there is one. */
function nearest(list, normal, key) {
  const same = list.filter((e) => e.key === key);
  let best = normal;
  let found = -Infinity;
  for (const { normal: n } of same.length ? same : list) {
    const d = n[0] * normal[0] + n[1] * normal[1] + n[2] * normal[2];
    if (d > found) [best, found] = [n, d];
  }
  return best;
}

/** One size as its points and indices. */
function pack({ points, normals, triangles }, kept) {
  const at = new Map();
  const made = [];
  const indices = [];
  for (const face of kept) {
    const t = triangles[face.source];
    face.v.forEach((point, c) => {
      const normal = face.from[c] === face.v[c] && face.from[c] === t.v[c] ? t.own[c] : nearest(normals[point], t.own[c], t.key);
      const n = normal.map((v) => Math.round(v * 127));
      const id = `${point},${t.key},${n}`;
      let i = at.get(id);
      if (i === undefined) {
        at.set(id, (i = made.length));
        made.push({ place: [0, 1, 2].map((k) => points[point * 3 + k]), n, t });
      }
      indices.push(i);
    });
  }
  if (made.length > 65535) throw new Error('a shape has more than 65535 points');
  const bytes = Buffer.alloc(made.length * POINT);
  made.forEach(({ place, n, t }, i) => {
    place.forEach((v, k) => {
      if (Math.abs(v * SCALE) > 32767) throw new Error(`a shape reaches further than ${32767 / SCALE} tiles`);
      bytes.writeInt16LE(Math.round(v * SCALE), i * POINT + k * 2);
    });
    bytes.writeUInt8(t.part, i * POINT + 6);
    bytes.writeUInt8(t.number, i * POINT + 7);
    n.forEach((v, k) => bytes.writeInt8(v, i * POINT + 8 + k));
    bytes.writeUInt8(t.lamp, i * POINT + 11);
  });
  return { bytes, count: made.length, indices: Buffer.from(Uint16Array.from(indices).buffer), used: indices.length };
}

/** The middle of the box round a shape, and how far from it the shape reaches. */
function reach(points) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], points[i + k]);
      high[k] = Math.max(high[k], points[i + k]);
    }
  }
  const centre = low.map((v, k) => Math.round(((v + high[k]) / 2) * 1000) / 1000);
  let radius = 0;
  for (let i = 0; i < points.length; i += 3) {
    radius = Math.max(radius, Math.hypot(points[i] - centre[0], points[i + 1] - centre[1], points[i + 2] - centre[2]));
  }
  return { centre, radius: Math.ceil(radius * 1000) / 1000 };
}

/** So many triangles the one size of a little frame has at most: a door, a shutter, a puff of steam. */
const SMALL_MOST = 700;

/**
 * One shape: `mesh` from `takeApart`, `model` whose `ride` and `live` count. `head`: where a body's hat goes. `small`: one
 * size does for all three.
 */
export function shapeOf(mesh, model, small = false) {
  const welded = weld(mesh);
  const head = headOf(mesh.markers);
  const count = welded.triangles.length;
  const wants = small ? [Math.min(count, SMALL_MOST)] : limitsOf(count, model.ride, head ? 'body' : model.live && 'live');
  const made = simplify(welded.points, welded.triangles, wants).map((kept) => pack(welded, kept));
  const sizes = small ? [made[0], made[0], made[0]] : made;
  // Where a run of fence begins, which way it goes and how long it is; and how high, where it is not on the ground.
  const runs = mesh.markers.filter((m) => m.kind === 'fence')
    .map((m) => [m.x, m.y, m.turn, m.length, ...(m.height ? [m.height] : [])].map((v) => Math.round(v * 1000) / 1000));
  return { ...reach(welded.points), head, ...(runs.length ? { runs } : {}), sizes };
}

/** The bytes of a `.shape.bin`: 'PSH1', the length of the head, the head, the points and indices. */
export function shapeFile(name, shapes) {
  const parts = [];
  let size = 0;
  const put = (bytes) => {
    const at = size;
    const pad = (4 - (bytes.length % 4)) % 4;
    parts.push(bytes, Buffer.alloc(pad));
    size += bytes.length + pad;
    return at;
  };
  const head = { name, shapes: {} };
  for (const [key, { centre, radius, sizes, head: hat, runs }] of Object.entries(shapes)) {
    // A size that is there twice is written once.
    const written = new Map();
    const lods = sizes.map((s) => written.get(s) ?? written.set(s, [put(s.bytes), s.count, put(s.indices), s.used]).get(s));
    head.shapes[key] = { centre, radius, lods, head: hat, runs };
  }
  const text = JSON.stringify(head);
  const json = Buffer.from(text.padEnd(Math.ceil(text.length / 4) * 4, ' '));
  const start = Buffer.alloc(8);
  start.write('PSH1');
  start.writeUInt32LE(json.length, 4);
  return Buffer.concat([start, json, ...parts]);
}

/** Reads a `.shape.bin` again: its head, and the bytes to which the offsets count. */
export function readShape(bytes) {
  if (bytes.toString('latin1', 0, 4) !== 'PSH1') throw new Error('not a shape');
  const length = bytes.readUInt32LE(4);
  return { head: JSON.parse(bytes.toString('utf8', 8, 8 + length)), data: bytes.subarray(8 + length) };
}
