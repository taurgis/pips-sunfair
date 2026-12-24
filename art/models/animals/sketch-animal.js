/**
 * @file The visitors of the first pixel park: one body in three hats, walking to four sides, standing, sad, cheering and
 * sitting. From docs/reference/park/bake/. Frames are `hat.direction.step` with the directions +x, -x, +z, -z, then
 * `hat.stand0`, `hat.stand2`, `hat.sad`, `hat.cheer` and `hat.sit0` to `hat.sit7` (turned by eighths, from +z).
 */
import { both, donut, group, mesh, nub, head } from '../../kit/index.js';

const TAU = Math.PI * 2;
const HATS = ['#ff5a4a', '#2f7de0', '#ffc928'];
const DIRECTIONS = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];

/** A cap, a scarf or a backpack. */
function extra(hat, top) {
  const colour = HATS[hat];
  if (hat === 0) return [nub([0, top, 0.01], [0.13, 0.045, 0.13], colour), nub([0, top + 0.05, 0.01], [0.075, 0.06, 0.075], colour)];
  if (hat === 1) return [donut(0.135, 0.045, colour, [0, 0.33, 0.02], [Math.PI / 2, 0, 0], TAU, 16)];
  return [nub([0, 0.26, -0.17], [0.12, 0.13, 0.07], colour)];
}

/** One body at one moment of its step, 0 to 1. With `apart` each foot is a part of its own, for the ride: it makes them walk. */
export function visitorBody(animal, hat, step = 0, pose = 'walk', apart = false) {
  const s = Math.sin(step * TAU);
  const c = Math.cos(step * TAU);
  const body = group(mesh([...animal.shape(), ...extra(hat, animal.top)]), head(0, animal.top, 0.01));
  const foot = (at, size, q) => nub(at(q), size, animal.foot);
  const feet = (at, size) =>
    apart
      ? group(...[1, -1].map((q, i) => Object.assign(mesh([foot(at, size, q)]), { userData: { part: i + 1 } })))
      : mesh(both((q) => foot(at, size, q)));
  if (pose === 'sit') {
    body.position.y = -0.03;
    return group(
      body,
      feet((q) => [0.08 * q, 0.06, 0.16], [0.05, 0.05, 0.09]),
    );
  }
  body.position.y = 0.05 + Math.abs(c) * 0.045 + (pose === 'cheer' ? 0.02 : 0);
  body.rotation.z = s * 0.07;
  body.rotation.x = pose === 'sad' ? 0.28 : 0.05;
  if (pose === 'cheer') body.scale.y = 1.05;
  const swing = pose === 'walk' ? c * 0.12 : 0;
  const g = group(
    body,
    feet((q) => [0.085 * q, 0.045 + Math.max(0, s * q) * 0.06, 0.03 + swing * q], [0.062, 0.05, 0.095]),
  );
  if (pose === 'cheer') g.add(mesh(both((q) => nub([0.2 * q, 0.52, 0.02], [0.045, 0.13, 0.045], animal.foot))));
  return g;
}

/** The body turned to an angle and at the size it has in the park. */
function placed(body, angle, scale) {
  body.rotation.y = angle;
  body.scale.multiplyScalar(scale);
  return group(body);
}

function framesOf(animal) {
  const frames = {};
  HATS.forEach((_, hat) => {
    DIRECTIONS.forEach((angle, d) => {
      for (let f = 0; f < 4; f++) frames[`${hat}.${d}.${f}`] = () => placed(visitorBody(animal, hat, f / 4), angle, 0.82);
    });
    for (const d of [2, 0]) frames[`${hat}.stand${d}`] = () => placed(visitorBody(animal, hat, 0.25, 'stand'), DIRECTIONS[d], 0.82);
    for (const p of ['sad', 'cheer']) frames[`${hat}.${p}`] = () => placed(visitorBody(animal, hat, 0.25, p), Math.PI / 4, 0.82);
    for (let d = 0; d < 8; d++) frames[`${hat}.sit${d}`] = () => placed(visitorBody(animal, hat, 0, 'sit'), (d / 8) * TAU, 0.95);
  });
  return frames;
}

/** For the ride: each hat standing and sitting, looking at +z. */
function shapesOf(animal) {
  return Object.fromEntries(
    HATS.flatMap((_, hat) => [
      [`${hat}.stand`, () => placed(visitorBody(animal, hat, 0.25, 'stand', true), 0, 0.82)],
      [`${hat}.sit`, () => placed(visitorBody(animal, hat, 0, 'sit'), 0, 0.95)],
    ]),
  );
}

/** The model of one kind of visitor. `animal`: its `shape()`, the colour of its feet and the height of its head. */
export const sketchAnimal = (name, animal) => ({
  name,
  set: 'visitors',
  sketch: true,
  outline: false,
  animal,
  frames: framesOf(animal),
  shapes: shapesOf(animal),
});
