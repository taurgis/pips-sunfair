/**
 * @file Visitors as they sit in a basket of the park train: each animal as it sits elsewhere (art/models/animals/),
 * without what is under the rim: legs, feet and tail. Nobody sees them there, and a train with twelve riders has to
 * stay within its triangles. One model for each kind, `train-<animal>`, with a shape for each hat: `0` to `2`.
 */
import { duck } from '../animals/duck.js';
import { LOOKS, shaped } from '../animals/form.js';
import { hedgehog } from '../animals/hedgehog.js';
import { mole } from '../animals/mole.js';
import { mouse } from '../animals/mouse.js';
import { penguin } from '../animals/penguin.js';
import { sit } from '../animals/poses.js';
import { rabbit } from '../animals/rabbit.js';

/** Head, body and arms of a seated visitor. */
export function bust(animal, look, eyes) {
  const figure = shaped(animal, sit(animal), look, eyes);
  const [torso] = figure.children;
  for (const hidden of figure.children.slice(1)) figure.remove(hidden);
  // the body holds its own belly first and the tail after it (animals/form.js)
  const [body] = torso.children;
  body.remove(body.children[1]);
  // without the point for a hat the shape counts as a small part of a ride, which may be coarser than a visitor
  const points = [];
  figure.traverse((o) => o.userData.marker && points.push(o));
  for (const point of points) point.removeFromParent();
  return figure;
}

export default [duck, hedgehog, mole, mouse, penguin, rabbit].map((animal) => ({
  name: `train-${animal.name}`,
  set: 'train',
  live: true,
  outline: false,
  // 200 at the usual zoom, where the whole train may have 4,500 with twelve riders, and about 520 close by
  ride: { big: 0.37, keep: 200 },
  frames: {},
  shapes: Object.fromEntries(LOOKS.map((look, l) => [`${l}`, () => bust(animal, look)])),
}));
