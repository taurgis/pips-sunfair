/**
 * @file The model of one kind of visitor that walks upright: all pictures of its form, for each look, and its shapes
 * for the ride. The names of the frames are read by src/render/crowd/looks.js.
 */
import { LOOKS, shaped, stance, turned } from './form.js';
import { sit, straddle } from './poses.js';

/** The four ways along the paths, by the name in a frame: +x, +z, -x, -z, as turns from +z. */
const WAYS = [0.25, 0, 0.75, 0.5];
/** Seats turn with their ride: `n` of `count` pictures looks `n / count` of the way round from +z. */
export const SEATED = Object.freeze({ sit: 8, straddle: 16 });

export function visitor(animal) {
  const frames = {};
  const shapes = {};
  const seated = { sit, straddle };
  LOOKS.forEach((look, l) => {
    WAYS.forEach((turn, d) => {
      frames[`${l}.stand.${d}`] = () => turned(animal, stance(), look, turn);
    });
    for (const [way, count] of Object.entries(SEATED)) {
      for (let n = 0; n < count; n++) frames[`${l}.${way}.${n}`] = () => turned(animal, seated[way](animal), look, n / count);
      shapes[`${l}.${way}`] = () => shaped(animal, seated[way](animal), look);
    }
    shapes[`${l}.stand`] = () => shaped(animal, stance(), look);
  });
  // six kinds with nine shapes each are loaded for a ride: each a little coarser than a thing
  return { name: animal.name, set: 'visitors', outline: false, frames, shapes, ride: { big: 0.6 } };
}
