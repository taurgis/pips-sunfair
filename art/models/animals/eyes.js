/**
 * @file Eyes drawn on the grid of the pixels. A round eye of two pixels falls apart in the bake, so the pictures of
 * the park get small flat squares that face the child and lie exactly on whole pixels: the near eye two by three with
 * one light, the far eye smaller, and no eye where the head turns away, so that none ever sits on the outline.
 * Rosy cheeks and a small nose are made the same way. A shape for the ride gets round eyes instead.
 */
import * as THREE from 'three';
import { INK, glowing, mesh, nub, paintFlat } from '../../kit/index.js';

/** Towards the child, who looks from the south and from 30 degrees above. Moving along it moves no pixel. */
const VIEW = [0.6124, 0.5, 0.6124];
/** Pixels up for one tile of height at the largest size. */
const UP = 39.19;
const screen = (p) => [(p.x - p.z) * 32, (p.x + p.z) * 16 - p.y * UP];

/** A flat square on whole pixels, `lift` in front of the point `at`, which shows at pixel `s`. */
function square(at, s, [left, top, wide, high], lift, colour) {
  const corner = (u, v) => [
    at.x + (u - s[0]) / 64 + VIEW[0] * lift,
    at.y - (v - s[1]) / UP + VIEW[1] * lift,
    at.z - (u - s[0]) / 64 + VIEW[2] * lift,
  ];
  const [a, b, c, d] = [corner(left, top), corner(left + wide, top), corner(left, top + high), corner(left + wide, top + high)];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, c, b, b, c, d].flat(), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => VIEW).flat(), 3));
  return paintFlat(g, colour);
}

const clamp = (v, most) => Math.max(-most, Math.min(most, v));

/**
 * Which eyes can be seen when the child looks from `from` degrees aside of the front of the face: for each the
 * angle round the head at which it is drawn, and its width in pixels.
 */
export function seen(from, apart) {
  if (Math.abs(from) > 100) return [];
  const side = from >= 0 ? 1 : -1;
  const near = clamp(side * apart - from, 30);
  const list = [{ at: from + near, wide: 2 }];
  if (Math.abs(from) <= 60) {
    const far = clamp(-side * apart - from, 45);
    list.push({ at: from + far, wide: Math.abs(far) <= 32 ? 2 : 1 });
  }
  return list;
}

/** The place on the ball of the head at so many degrees round from the front and at this height, `out` times as far. */
function onBall(face, degrees, y, out = 1) {
  const a = (degrees * Math.PI) / 180;
  const level = Math.sqrt(1 - ((y - face.c[1]) / face.r[1]) ** 2) * out;
  return [face.c[0] + face.r[0] * Math.sin(a) * level, y, face.c[2] + face.r[2] * Math.cos(a) * level];
}

/** Where the eyes of a shape sit: degrees round from the front, and how far below those of the pictures. */
const SHAPE_APART = 21;
const SHAPE_LOW = 0.006;

/**
 * An eye of eight triangles, nearly sunk in the head: so few that every size of a shape keeps them all, and as wide
 * from the side as from the front, so that the far eye does not vanish when the head turns a little away.
 */
function bead(face, degrees, [wide, high]) {
  const g = new THREE.OctahedronGeometry(1);
  g.scale(wide, high, wide);
  g.rotateY((degrees * Math.PI) / 180);
  g.translate(...onBall(face, degrees, face.y - (face.low ?? SHAPE_LOW), 0.96));
  return paintFlat(g, INK);
}

/**
 * Eyes and nose of a shape for the ride, to add to the skull. It is seen from every side, so the eyes cannot be turned
 * to the child as those of the pictures are: they sit nearer to the nose, so that both still show at three quarters.
 * A head may set its own `round` (degrees) and `low`, as one with a bill or a hat in the way.
 */
export function roundEyes(face, shut) {
  const size = shut ? [0.02, 0.008] : [0.019, 0.033];
  const eyes = [-1, 1].map((s) => bead(face, s * (face.round ?? SHAPE_APART), size));
  if (face.nose) eyes.push(nub([0, face.nose.y, face.nose.front], [0.02, 0.014, 0.012], face.nose.colour));
  return mesh(eyes);
}

/** Where the light sits in an eye that is seen from close by: up and to one side, in shares of the eye. */
const GLINT = Object.freeze({ aside: 0.34, up: 0.42 });
const SIDES = 10;

/**
 * A round eye as a shallow dome, `wide` by `high`, facing `out` (level). Its one point inside the rim lies up and to the
 * side and, in an open eye, faces straight up; and the whole eye is marked as a lamp: dark ink that shines is nothing
 * else, so the ride knows it, draws the light round that point and no light at all (render/along/shaders.js). A light
 * of triangles of its own would be the first thing the bake takes away.
 */
function dome([x, y, z], [ox, oz], [wide, high, deep], lit, sides) {
  const at = (u, v, far) => [x + oz * u + ox * far, y + v, z - ox * u + oz * far];
  const rim = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return [at(Math.cos(a) * wide, Math.sin(a) * high, 0), [ox, 0, oz]];
  });
  const top = lit ? [at(GLINT.aside * wide, GLINT.up * high, deep), [0, 1, 0]] : [at(0, 0, deep), [ox, 0, oz]];
  const corners = rim.flatMap((p, i) => [top, p, rim[(i + 1) % sides]]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([p]) => p), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(corners.flatMap(([, n]) => n), 3));
  return paintFlat(g, glowing(INK));
}

/**
 * As `roundEyes`, for a head that is seen from a seat right beside it: round eyes with a light in each, as Pip's. A head
 * with something over the ball where the eyes sit, such as the penguin's mask, says how far out they are (`near`); one
 * with a nose of ink, which the bake counts with the eyes, gives them fewer `sides` so that none of the light is lost.
 */
export function closeEyes(face, shut) {
  const size = shut ? [0.025, 0.006, 0.008] : [0.024, 0.031, 0.012];
  const eyes = [-1, 1].map((s) => {
    const degrees = s * (face.round ?? SHAPE_APART);
    const a = (degrees * Math.PI) / 180;
    return dome(onBall(face, degrees, face.y - (face.low ?? SHAPE_LOW), face.near ?? 1.05), [Math.sin(a), Math.cos(a)], size, !shut, face.sides ?? SIDES);
  });
  if (face.nose) eyes.push(nub([0, face.nose.y, face.nose.front], [0.02, 0.014, 0.012], face.nose.colour));
  return mesh(eyes);
}

/**
 * The squares for the face of a head that stands somewhere: `skull` is its group, `face` its ball (`c`, `r`), the
 * height of the eyes, how far apart they are in degrees, the colour of the cheeks and the nose ({ y, front, colour }), if any.
 */
export function pixelEyes(skull, face, shut) {
  const toHead = skull.getWorldQuaternion(new THREE.Quaternion()).invert();
  const towards = new THREE.Vector3(...VIEW).applyQuaternion(toHead);
  const from = (Math.atan2(towards.x, towards.z) * 180) / Math.PI;
  const onFace = (degrees, y) => skull.localToWorld(new THREE.Vector3(...onBall(face, degrees, y)));
  const eyes = seen(from, face.apart);
  const squares = eyes.flatMap(({ at, wide }, i) => {
    const point = onFace(at, face.y);
    const s = screen(point);
    const left = wide === 2 ? 2 * Math.round((s[0] - 1) / 2) : Math.round(s[0] - 0.5);
    const top = Math.round(s[1] - 1.5);
    const near = i === 0;
    const eye = shut
      ? [square(point, s, [left, top + 1, wide, 1], 0.05, INK)]
      : [square(point, s, [left, near ? top : top + 1, wide, near ? 3 : 2], 0.05, INK)];
    if (near && !shut) eye.push(square(point, s, [left + 1, top, 1, 1], 0.053, '#c6eefb'));
    // the cheek lies outward, away from the nose
    if (near && face.cheek) eye.push(square(point, s, [from >= 0 ? left + 1 : left - 2, top + 3, 3, 1], 0.05, face.cheek));
    return eye;
  });
  // the eyes are drawn turned a little to the child, so the nose goes between them as they are drawn
  if (face.nose && eyes.length === 2) {
    const point = onFace((eyes[0].at + eyes[1].at) / 2, face.nose.y);
    const at = screen(point);
    squares.push(square(point, at, [Math.round(at[0]) - 1, Math.round(at[1] - 0.5), 2, 1], 0.09, face.nose.colour));
  }
  return squares.length ? mesh(squares) : null;
}
