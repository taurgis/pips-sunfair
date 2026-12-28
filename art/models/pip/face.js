/**
 * @file His face. The engine paints brows, blush, mouth and shut eyes in a material (`fox/face-paint.js`); the bake
 * reads only shapes and colours. So here they are painted into the shape itself, with the engine's same sums without a
 * shader (`fox/face-flat.js`): the triangles of his face are cut small where two colours meet, and each gets the one
 * colour of its middle.
 */
import { BufferAttribute, BufferGeometry } from 'three';
import { EYE_BONES, faceVertex, paintFace } from 'pips-engine/fox/face-flat.js';

/**
 * How he is painted. On the front of his head no side is longer than `coarse`, and no cut makes one shorter than `fine`,
 * in the numbers of his head. The pictures are painted finely. A shape that the ride draws has few triangles to spare:
 * a triangle with nothing painted in it stays `whole`, as the engine made it, and far off (`idle`) the paint is coarse.
 * On the Pip in the car the line of his mouth is `wide` broader and dark brown,
 * not ink: the bake takes a small piece of ink for an eye and leaves it a handful of triangles, which tears a line up.
 */
export const PAINT = Object.freeze({
  picture: { coarse: 0.012, fine: 0.0035 },
  far: { coarse: 0.024, fine: 0.012, whole: true },
  car: { coarse: 0.018, fine: 0.0035, whole: true, lip: [0.153, 0.023, 0.024], wide: 0.005 },
});
/** So much two colours differ (linear, summed) before there is a border between them. */
const BORDER = 0.03;
/** His blush: the engine's place and colour, but with a clear edge and fuller: soft, it is lost in a picture this small. */
const BLUSH = [1.0, 0.36, 0.27];
const FULL = 0.85;

const mid = (a, b) => ({
  face: a.face.map((v, k) => (v + b.face[k]) / 2),
  at: a.at.map((v, k) => (v + b.at[k]) / 2),
  normal: a.normal.map((v, k) => (v + b.normal[k]) / 2),
  base: a.base.map((v, k) => (v + b.base[k]) / 2),
});
const long = (a, b) => Math.hypot(a.face[0] - b.face[0], a.face[1] - b.face[1], a.face[2] - b.face[2]);
const differs = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > BORDER;
/** Where brows, eyes, blush and mouth can be. */
const front = ([, y, z]) => z > 0.05 && y > 0.47 && y < 0.77;
const cheek = ([x, y, z]) => z > 0.06 && Math.hypot((Math.abs(x) - 0.128) / 0.036, (y - 0.567) / 0.024) < 0.8;

/** The paint of one point: the engine's, and his blush here. What it leaves alone comes back as `base` itself. */
function paint(at, base, eye, uLid, uMouth, { lip, wide }) {
  const colour = paintFace(at, base, eye, uLid, { ...uMouth, w: 0 });
  // Ink that the engine paints on the muzzle, here or a little above or below: the line of his mouth.
  const inked = (up) => {
    const there = paintFace([at[0], at[1] + up, at[2]], base, eye, uLid, uMouth);
    return there !== base && there[0] < 0.05;
  };
  if (lip && !eye && at[2] > 0.15 && at[1] < 0.57 && [0, wide, -wide].some(inked)) return lip;
  // The nose and the inside of the mouth are left alone by the engine too.
  const skin = base[0] >= 0.2 || base[1] >= 0.05;
  return !eye && skin && colour === base && cheek(at) ? base.map((v, k) => v + (BLUSH[k] - v) * FULL) : colour;
}

/**
 * Emits the triangles that a triangle of the face becomes, each in one colour.
 * @param {any[]} corners @param {(corner: any) => readonly number[]} colourAt @param {{ coarse: number, fine: number }} how
 * @param {(corners: any[], colour: readonly number[], feature: boolean) => void} emit
 */
function cutUp(corners, colourAt, how, emit) {
  const [a, b, c] = corners;
  const sides = [long(a, b), long(b, c), long(c, a)];
  const longest = Math.max(...sides);
  const middle = mid(mid(a, b), c);
  middle.face = a.face.map((v, k) => (v + b.face[k] + c.face[k]) / 3);
  const colour = colourAt(middle);
  if (longest > how.fine && front(middle.face)) {
    const halves = [mid(a, b), mid(b, c), mid(c, a)];
    if (longest > how.coarse || [...corners.map((one) => mid(one, middle)), ...halves].some((one) => differs(colourAt(one), colour))) {
      const [ab, bc, ca] = halves;
      for (const part of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) cutUp(part, colourAt, how, emit);
      return;
    }
  }
  emit(corners, colour, colour !== middle.base);
}

/**
 * His shape with this face painted on it: a new geometry, the one that is given stays as it is.
 * @param {BufferGeometry} geometry of `pipGeometry`
 * @param {import('three').Bone[]} bones of his skeleton
 * @param {{ x: number, y: number, z: number, w: number }} uLid @param {{ x: number, y: number, z: number, w: number }} uMouth
 * @param {{ coarse: number, fine: number, whole?: boolean, lip?: number[], wide?: number }} [how] of `PAINT`
 */
export function paintedFace(geometry, bones, uLid, uMouth, how = PAINT.picture) {
  const { index, attributes, groups } = geometry;
  const face = groups.find((group) => group.materialIndex === 1);
  // `feature`: what is painted on his fur, which is not to be taken for fur (the car's Pip in pip.js).
  const out = { position: [], normal: [], color: [], skinIndex: [], skinWeight: [], feature: [] };
  const indices = [];
  /** Points that are alike in everything are one point: what the paint does not part stays joined. */
  const points = new Map();
  const read = (name, i) => Array.from({ length: attributes[name].itemSize }, (_, k) => attributes[name].getComponent(i, k));
  const put = (values) => {
    const key = Object.keys(out).map((name) => values[name].join()).join(';');
    let at = points.get(key);
    if (at === undefined) {
      at = out.position.length / 3;
      points.set(key, at);
      for (const name in out) out[name].push(...values[name]);
    }
    return at;
  };
  /** The points of the rest of him stay as they are. */
  const kept = new Map();
  const keep = (i) => {
    if (!kept.has(i)) kept.set(i, put(Object.fromEntries(Object.keys(out).map((name) => [name, name === 'feature' ? [0] : read(name, i)]))));
    return kept.get(i);
  };
  for (let c = 0; c < index.count; c += 3) {
    const three = [0, 1, 2].map((k) => index.getX(c + k));
    if (c < face.start || c >= face.start + face.count) {
      indices.push(...three.map(keep));
      continue;
    }
    // Every point of his face hangs on one bone alone.
    const [skinIndex, skinWeight] = [read('skinIndex', three[0]), read('skinWeight', three[0])];
    const eye = EYE_BONES.includes(bones[skinIndex[0]].name);
    const corners = three.map((i) => {
      const vertex = faceVertex(read('position', i), eye, uLid);
      return { face: vertex.face, at: vertex.at, normal: read('normal', i), base: read('color', i) };
    });
    const made = [];
    cutUp(corners, (one) => paint(one.face, one.base, eye, uLid, uMouth, how), how, (parts, colour, feature) => made.push({ parts, colour, feature }));
    const plain = how.whole && !made.some((one) => one.feature);
    for (const { parts, colour, feature } of plain ? [{ parts: corners, colour: null, feature: false }] : made) {
      for (const part of parts) {
        const color = [...(colour ?? part.base)];
        indices.push(put({ position: part.at, normal: part.normal, color, skinIndex, skinWeight, feature: [Number(feature)] }));
      }
    }
  }
  const painted = new BufferGeometry();
  for (const name in out) {
    const Kind = name === 'skinIndex' ? Uint16Array : Float32Array;
    painted.setAttribute(name, new BufferAttribute(Kind.from(out[name]), attributes[name]?.itemSize ?? 1));
  }
  painted.setIndex(indices);
  return painted;
}
