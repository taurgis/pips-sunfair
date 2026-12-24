/**
 * @file Draws shapes as the park draws its pictures: the same flat colours, ink line and depth as the bake, from
 * any side, level or slanted, or from the eyes of a rider, by day or in the evening.
 */
import { picture, project } from '../bake/picture.mjs';
import { takeApart } from '../bake/triangles.mjs';
import { UP } from '../bake/view.mjs';
import { CODE_INK, CODE_LAMP, DIRECTIONS, PALETTE } from '../../src/shared/palette.js';

const GRASS = [124, 186, 90];
const NIGHT = [36, 52, 92];
const rgbOf = PALETTE.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
const SUN = [-0.45, 0.75, 0.48];

/** Turns the whole scene round its middle, so that another side faces the child. */
function turned(mesh, turns) {
  const a = turns * Math.PI * 2;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const spin = (list) => {
    const out = Float64Array.from(list);
    for (let i = 0; i < out.length; i += 3) {
      out[i] = list[i] * c + list[i + 2] * s;
      out[i + 2] = -list[i] * s + list[i + 2] * c;
    }
    return out;
  };
  return { ...mesh, position: spin(mesh.position), normal: Float32Array.from(spin(mesh.normal)) };
}

/** Seen level, straight from the front (+y): what a measured drawing shows. A tile is 64 pixels. */
function level({ position }) {
  const out = new Float64Array(position.length);
  for (let i = 0; i < position.length; i += 3) {
    out[i] = position[i] * 64;
    out[i + 1] = -position[i + 1] * UP * 1.1547;
    out[i + 2] = position[i + 2];
  }
  return out;
}

/** Every pixel of a picture of numbers as a colour, on a plain ground. */
function colour({ width, height, data }, ground, evening) {
  const out = new Uint8Array(width * height * 3);
  const glow = [];
  for (let i = 0; i < width * height; i++) {
    const [number, code] = [data[i * 3], data[i * 3 + 1]];
    let c = number ? rgbOf[number] : ground;
    let light = 1;
    if (number && code > CODE_INK) {
      const d = DIRECTIONS[code - 2];
      light = 0.8 + 0.28 * Math.max(0, d[0] * SUN[0] + d[1] * SUN[1] + d[2] * SUN[2]);
    }
    c = c.map((v) => Math.min(255, v * light));
    if (number && code === CODE_LAMP) {
      c = evening ? [255, 232, 150] : rgbOf[number];
      if (evening) glow.push(i);
    } else if (evening && number) c = c.map((v, k) => v * 0.42 + NIGHT[k] * 0.3);
    out.set(c, i * 3);
  }
  for (const i of glow) halo(out, width, height, i % width, Math.floor(i / width));
  return { width, height, data: out };
}

/** A soft warm ring round a lamp. */
function halo(out, width, height, x, y) {
  for (let v = -5; v <= 5; v++) {
    for (let u = -5; u <= 5; u++) {
      const d = Math.hypot(u, v);
      if (!d || d > 5 || x + u < 0 || y + v < 0 || x + u >= width || y + v >= height) continue;
      const i = ((y + v) * width + x + u) * 3;
      const k = 0.035 * (1 - d / 5);
      out[i] += (255 - out[i]) * k;
      out[i + 1] += (210 - out[i + 1]) * k;
      out[i + 2] += Math.max(0, 120 - out[i + 2]) * k;
    }
  }
}

/** Puts a picture on a canvas of one size, so that the middle of the ride stays where it is from picture to picture. */
function placed(source, ax, ay, box, ground) {
  const out = new Uint8Array(box.width * box.height * 3);
  for (let i = 0; i < box.width * box.height; i++) out.set(ground, i * 3);
  for (let y = 0; y < source.height; y++) {
    const v = y - ay + box.ay;
    if (v < 0 || v >= box.height) continue;
    for (let x = 0; x < source.width; x++) {
      const u = x - ax + box.ax;
      if (u >= 0 && u < box.width) out.set(source.data.subarray((y * source.width + x) * 3, (y * source.width + x) * 3 + 3), (v * box.width + u) * 3);
    }
  }
  return { width: box.width, height: box.height, data: out };
}

/**
 * @param object shapes (a Three.js object)
 * @param {{ side?: number, view?: 'park'|'level', evening?: boolean, ground?: number[], box?: { width: number,
 *   height: number, ax: number, ay: number } }} how `side`: turns of the ride towards the child
 */
export function draw(object, { side = 0, view = 'park', evening = false, ground = GRASS, box } = {}) {
  const mesh = turned(takeApart(object), side);
  for (let i = 0; i < mesh.flags.length; i++) mesh.flags[i] &= ~1; // the floor is drawn with the rest
  const screen = view === 'level' ? level(mesh) : project(mesh);
  const made = picture(mesh, screen, 0);
  const under = evening ? ground.map((v, k) => v * 0.42 + NIGHT[k] * 0.3) : ground;
  const coloured = colour(made, under, evening);
  return box ? placed(coloured, made.ax, made.ay, box, under) : coloured;
}

/** A box that holds everything that stands at most `radius` from the middle and `tall` high, seen as the park is. */
export const boxFor = (radius, tall) => {
  const width = Math.ceil(radius * 2 * 45.3) + 16;
  const top = Math.ceil(tall * UP + radius * 22.7) + 8;
  return { width, height: top + Math.ceil(radius * 22.7) + 8, ax: width >> 1, ay: top };
};

/* ------------------------------------------------------------------ from a seat */

const NEAR = 0.06;

const corner = (mesh, t, k) => ['position', 'normal', 'colour'].map((key) => Array.from(mesh[key].subarray(t * 9 + k * 3, t * 9 + k * 3 + 3)));

/** A polygon, cut to the side of a plane where `inside` is not below zero. */
function cut(polygon, inside) {
  const kept = [];
  polygon.forEach((from, k) => {
    const to = polygon[(k + 1) % polygon.length];
    const a = inside(from[0]);
    const b = inside(to[0]);
    if (a >= 0) kept.push(from);
    if (a >= 0 !== b >= 0) kept.push(from.map((values, part) => values.map((v, i) => v + (to[part][i] - v) * (a / (a - b)))));
  });
  return kept;
}

/** Cuts off what is behind the eyes or beside the picture, so that no triangle turns inside out or grows without end. */
function clipped(mesh, planes) {
  const out = { position: [], normal: [], colour: [], slot: [], flags: [] };
  for (let t = 0; t < mesh.flags.length; t++) {
    const kept = planes.reduce(cut, [0, 1, 2].map((k) => corner(mesh, t, k)));
    for (let i = 1; i + 1 < kept.length; i++) {
      for (const point of [kept[0], kept[i], kept[i + 1]]) {
        out.position.push(...point[0]);
        out.normal.push(...point[1]);
        out.colour.push(...point[2]);
      }
      out.slot.push(mesh.slot[t]);
      out.flags.push(mesh.flags[t] & ~1);
    }
  }
  return { ...out, position: Float64Array.from(out.position), normal: Float32Array.from(out.normal), colour: Float32Array.from(out.colour) };
}

/**
 * The eyes of a rider: at `eye` (x, height, y), looking along the turn `turn`, a little down.
 * @param {{ width?: number, height?: number, evening?: boolean, down?: number }} how
 */
export function seen(object, eye, turn, { width = 384, height = 288, evening = false, down = 0.12 } = {}) {
  const a = turn * Math.PI * 2;
  const ahead = [Math.sin(a) * Math.cos(down), -Math.sin(down), Math.cos(a) * Math.cos(down)];
  const right = [-Math.cos(a), 0, Math.sin(a)];
  const up = [
    right[1] * ahead[2] - right[2] * ahead[1],
    right[2] * ahead[0] - right[0] * ahead[2],
    right[0] * ahead[1] - right[1] * ahead[0],
  ];
  const dot = (p, axis) => (p[0] - eye[0]) * axis[0] + (p[1] - eye[1]) * axis[1] + (p[2] - eye[2]) * axis[2];
  const focal = width * 0.62;
  const [wide, high] = [(width / 2 + 8) / focal, (height / 2 + 8) / focal];
  const planes = [
    (p) => dot(p, ahead) - NEAR,
    (p) => dot(p, ahead) * wide - dot(p, right),
    (p) => dot(p, ahead) * wide + dot(p, right),
    (p) => dot(p, ahead) * high - dot(p, up),
    (p) => dot(p, ahead) * high + dot(p, up),
  ];
  const mesh = clipped(takeApart(object), planes);
  const screen = new Float64Array(mesh.position.length);
  for (let i = 0; i < mesh.position.length; i += 3) {
    const p = mesh.position.subarray(i, i + 3);
    const depth = Math.max(NEAR, dot(p, ahead));
    screen[i] = (dot(p, right) / depth) * focal + width / 2;
    screen[i + 1] = height / 2 - (dot(p, up) / depth) * focal;
    screen[i + 2] = 1 / depth;
  }
  const made = picture(mesh, screen, 0);
  const sky = evening ? [46, 62, 108] : [190, 226, 245];
  return placed(colour(made, sky, evening), made.ax, made.ay, { width, height, ax: 0, ay: 0 }, sky);
}
