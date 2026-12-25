/**
 * @file The visitors right beside the child on a ride: the same figures, sitting, with far more of their triangles kept
 * and with a light in their eyes. One model for each kind, `<name>-near`, with a shape `<look>.sit` for each look; and
 * `train-<animal>-near` for a basket of the park train. Only the ride along loads them, as a set
 * of their own (render/along/).
 */
import { bust } from '../train/riders.js';
import { duck } from './duck.js';
import { closeEyes } from './eyes.js';
import { LOOKS, shaped } from './form.js';
import { guestMole } from './guest-mole.js';
import { guestMouse } from './guest-mouse.js';
import { guestRabbit } from './guest-rabbit.js';
import { hedgehog } from './hedgehog.js';
import { mole } from './mole.js';
import { mouse } from './mouse.js';
import { penguin } from './penguin.js';
import { sit } from './poses.js';
import { rabbit } from './rabbit.js';
import { sitterOf } from './visitor.js';

/** So many triangles a figure keeps: beside the child there are never more than a few. The other sizes are not drawn. */
const KEEP = 1500;
const RIDE = Object.freeze({ keep: KEEP, cap: [KEEP, 200, 60] });

const model = (name, shapes) => ({ name, set: 'near', live: true, outline: false, ride: RIDE, frames: {}, shapes });

const seated = (animal) => {
  const sitter = sitterOf(animal);
  const shapes = {};
  (animal.looks ?? LOOKS).forEach((look, l) => {
    shapes[`${l}.sit`] = () => shaped(sitter, sit(sitter), look, closeEyes);
  });
  return model(`${animal.name}-near`, shapes);
};

const inTrain = (animal) => model(`train-${animal.name}-near`, Object.fromEntries(
  LOOKS.map((look, l) => [`${l}`, () => bust(animal, look, closeEyes)]),
));

const KINDS = [duck, hedgehog, mole, mouse, penguin, rabbit];

export default [...KINDS, guestMole, guestMouse, guestRabbit].map(seated).concat(KINDS.map(inTrain));
