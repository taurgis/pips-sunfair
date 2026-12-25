/** @file Bakes one model: its pictures in one strip, and what belongs to them. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { flat } from './flat.mjs';
import { ROOT } from './models.mjs';
import { picture, project } from './picture.mjs';
import { encode } from './png.mjs';
import { closed, cover, hangOf, headOf, isInside, lampsOf, seatsOf } from './points.mjs';
import { shapeFile, shapeOf } from './shapes.mjs';
import { shadow } from './shadow.mjs';
import { crop, strip } from './strip.mjs';
import { FLOOR, takeApart } from './triangles.mjs';
import { SHADOW_SUNS } from '../../src/shared/palette.js';

/** Everything that changes how a model comes out, besides the model. */
let tools;
function toolSource() {
  if (tools) return tools;
  const own = readdirSync(`${ROOT}tools/bake`).filter((f) => f.endsWith('.mjs') && !['run.mjs', 'worker.mjs'].includes(f)).sort();
  const hash = createHash('sha256');
  for (const file of [...own.map((f) => `tools/bake/${f}`), 'src/shared/palette.js']) hash.update(readFileSync(ROOT + file));
  return (tools = hash.digest('hex'));
}

const fixed = (list, steps) => Int32Array.from(list, (v) => Math.round(v * steps));

function add(hash, name, mesh) {
  hash.update(name);
  for (const part of [fixed(mesh.position, 1e4), fixed(mesh.normal, 1e2), fixed(mesh.colour, 1), mesh.slot, mesh.flags, mesh.part]) {
    hash.update(part);
  }
  const markers = mesh.markers.map((m) => ({ ...m, row: m.row === undefined ? undefined : 1 }));
  hash.update(JSON.stringify(markers, (_, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)));
}

const frameNames = (model) => Object.keys(model.frames ?? {});
/** The frame in which a thing stands still. */
const stillName = (model) => (model.frames.e ? 'e' : frameNames(model)[0]);

/**
 * What is seen from a ride: `shapes` of the model, or what stands still. A flat drawing has no shape. `turned`: the frames
 * that are also needed from another side, each a shape of its name.
 */
function shapeMakers(model) {
  if (model.flat) return {};
  const shapes = model.shapes ?? { [stillName(model)]: model.frames[stillName(model)] };
  return { ...Object.fromEntries((model.turned ?? []).map((frame) => [frame, model.frames[frame]])), ...shapes };
}

/** Whether the shape of this name is a little frame of `turned`, which one size does for. */
const isSmall = (model, name) => name !== stillName(model) && Boolean(model.turned?.includes(name));

/** A `live` model is all shapes: it may have no pictures, which would never be drawn. */
function checkLive(model) {
  if (frameNames(model).length || !Object.keys(model.shapes ?? {}).length) {
    throw new Error(`${model.name}: a live model has shapes and no frames`);
  }
}

/**
 * Takes apart every frame and shape and gives each to `each` or `eachShape`; returns the number that says whether what
 * was baked is up to date.
 */
function walk(model, each, eachShape = () => {}) {
  if (model.live) checkLive(model);
  const hash = createHash('sha256').update(toolSource());
  const about = [model.name, model.set, !!model.casts, !!model.sketch, model.outline ?? true, model.flat ?? null, !!model.lantern, !!model.live];
  hash.update(JSON.stringify(about));
  hash.update(JSON.stringify(model.ride ?? null));
  for (const name of frameNames(model)) {
    const made = model.frames[name]();
    if (model.flat) {
      hash.update(name).update(made);
      each(name, made);
      continue;
    }
    const mesh = takeApart(made);
    add(hash, name, mesh);
    each(name, mesh);
  }
  for (const [name, make] of Object.entries(shapeMakers(model))) {
    const mesh = takeApart(make());
    add(hash, `shape ${name}`, mesh);
    eachShape(name, mesh);
  }
  return hash.digest('hex').slice(0, 16);
}

/** The `source` that a fresh bake would write, without drawing anything. */
export const sourceOf = (model) => walk(model, () => {});

function bakeFlat(model) {
  const pictures = [];
  const frames = {};
  const source = walk(model, (name, svg) => {
    frames[name] = model.flat.sizes.map((size) => pictures.push(flat(svg, model.flat.box, size)) - 1);
  });
  return { pictures, about: { frames, outline: [], tall: 0 }, source };
}

/** Where the floor, the shadows and the points of the frame that stands still come from. */
function still(model, mesh, pictures, about) {
  const screen = project(mesh);
  const put = (p) => pictures.push(crop(p)) - 1;
  if (mesh.flags.some((f) => f & FLOOR)) about.floor = [0, 1, 2].map((lv) => put(picture(mesh, screen, lv, { floor: true })));
  if (model.casts) about.casts = Array.from({ length: SHADOW_SUNS }, (_, k) => put(shadow(mesh, k)));
  const lamps = lampsOf(mesh.markers);
  if (lamps.length) about.lamps = lamps;
  const hang = hangOf(mesh.markers);
  if (hang) about.hang = hang;
  about.triangles = mesh.flags.length;
}

function bakeSolid(model) {
  const pictures = [];
  const about = { frames: {}, outline: [], tall: 0 };
  const seats = {}, head = {};
  const cells = new Set();
  const shapes = {};
  let feet = [];
  const picturesOf = (name, mesh) => {
    const screen = project(mesh);
    about.frames[name] = [0, 1, 2].map((lv) => pictures.push(crop(picture(mesh, screen, lv))) - 1);
    if (name === stillName(model)) {
      still(model, mesh, pictures, about);
      feet = mesh.markers.filter((m) => m.kind === 'foot');
    }
    const sat = seatsOf(mesh.markers);
    if (sat.length) seats[name] = sat;
    const hat = headOf(mesh.markers);
    if (hat) head[name] = hat;
    for (let i = 1; i < mesh.position.length; i += 3) about.tall = Math.max(about.tall, mesh.position[i]);
    if (model.outline !== false) cover(mesh, cells);
  };
  const source = walk(model, picturesOf, (name, mesh) => (shapes[name] = shapeOf(mesh, model, isSmall(model, name))));
  const { inside, outline } = closed(cells);
  const out = feet.find((m) => !isInside(inside, m.x, m.y));
  if (out) throw new Error(`${model.name}: the point on the ground at ${out.x.toFixed(2)}, ${out.y.toFixed(2)} is outside its outline`);
  about.outline = outline;
  if (model.lantern) about.lantern = true;
  if (model.turned) about.turned = model.turned;
  about.tall = Math.round(about.tall * 100) / 100;
  if (Object.keys(seats).length) about.seats = seats;
  if (Object.keys(head).length) about.head = head;
  return { pictures, about, source, shape: shapeFile(model.name, shapes) };
}

/** A part that moves on a ride: it is drawn from its shapes, so it has no pictures. `triangles`: of its first shape. */
function bakeLive(model) {
  const shapes = {};
  const about = { frames: {}, outline: [], tall: 0, live: true };
  const source = walk(model, () => {}, (name, mesh) => {
    shapes[name] = shapeOf(mesh, model);
    about.triangles ??= mesh.flags.length;
    for (let i = 1; i < mesh.position.length; i += 3) about.tall = Math.max(about.tall, mesh.position[i]);
  });
  about.tall = Math.round(about.tall * 100) / 100;
  if (model.lantern) about.lantern = true;
  return { pictures: [], about, source, shape: shapeFile(model.name, shapes) };
}

/**
 * @returns `json`: a `BakedModel` (src/contracts/picture.js), `png`: its strip, not for a live model, `shape`: its
 * `.shape.bin`, not for a flat drawing
 */
export function bake(model) {
  const made = model.flat ? bakeFlat : model.live ? bakeLive : bakeSolid;
  const { pictures, about, source, shape } = made(model);
  const json = { name: model.name, set: model.set, source, ...about };
  if (!pictures.length) return { json, shape, size: [0, 0] };
  const { width, height, data, cuts } = strip(pictures);
  const cut = (i) => cuts[i];
  about.frames = Object.fromEntries(Object.entries(about.frames).map(([name, three]) => [name, three.map(cut)]));
  if (about.floor) about.floor = about.floor.map(cut);
  if (about.casts) about.casts = about.casts.map(cut);
  return { json: { ...json, ...about }, png: encode(data, width, height), shape, size: [width, height] };
}
