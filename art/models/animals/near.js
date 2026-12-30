/**
 * @file Whoever is right beside the child on a ride: the same figures with far more of their triangles kept and with a
 * light in their eyes. For each kind of visitor `<name>-near`, with a shape `<look>.sit` for each look, and
 * `<name>-near-stand`, with `<look>.stand`; `train-<animal>-near` for a basket of the park train; and
 * `friend-<animal>-near`, `booth-friend-near` and `ferry-mole-near` for who works at a stall and at a ride. Only the ride along
 * loads them, as a set of their own (render/along/).
 */
import { keeperShape } from '../friends/booth.js';
import { ferryMoleShape } from '../friends/ferry-mole.js';
import { FRIENDS, asFriend } from '../friends/friends.js';
import { bust } from '../train/riders.js';
import { duck } from './duck.js';
import { closeEyes } from './eyes.js';
import { LOOKS, shaped, stance } from './form.js';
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

/** So many triangles a figure keeps: beside the child there are never more than a few. The last size is for the shadow. */
const KEEP = 1500;
/** Who stands is met further off than who shares the seat, and more of them at once. */
const ON_FOOT = 760;

const model = (name, shapes, keep = KEEP) => ({
  name, set: 'near', live: true, outline: false, ride: { keep, cap: [keep, 60, 60] }, frames: {}, shapes,
});

const seated = (animal) => {
  const sitter = sitterOf(animal);
  const shapes = {};
  (animal.looks ?? LOOKS).forEach((look, l) => {
    shapes[`${l}.sit`] = () => shaped(sitter, sit(sitter), look, closeEyes);
  });
  return model(`${animal.name}-near`, shapes);
};

const standing = (animal) => model(`${animal.name}-near-stand`, Object.fromEntries((animal.looks ?? LOOKS).map((look, l) =>
  [`${l}.stand`, () => shaped(animal, animal.after?.(stance(), 'stand', 0) ?? stance(), look, closeEyes)])), ON_FOOT);

const atWork = (animal) => model(`friend-${animal.name}-near`, { stand: () => shaped(asFriend(animal), stance(), 'apron', closeEyes) }, ON_FOOT);

const inTrain = (animal) => model(`train-${animal.name}-near`, Object.fromEntries(
  LOOKS.map((look, l) => [`${l}`, () => bust(animal, look, closeEyes)]),
));

const KINDS = [duck, hedgehog, mole, mouse, penguin, rabbit];

const EVERYBODY = [...KINDS, guestMole, guestMouse, guestRabbit];

export default [
  ...EVERYBODY.map(seated), ...EVERYBODY.map(standing), ...KINDS.map(inTrain), ...FRIENDS.map(atWork),
  model('booth-friend-near', { stand: () => keeperShape(closeEyes) }),
  model('ferry-mole-near', { stand: () => ferryMoleShape(closeEyes) }),
];
