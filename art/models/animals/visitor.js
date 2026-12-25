/**
 * @file The model of one kind of visitor that walks upright: all pictures of its form, for each look, and its shapes
 * for the ride. The names of the frames are read by src/render/crowd/looks.js.
 */
import { POSTURES, SEATED, WALK } from '../../../src/render/crowd/looks.js';
import { LOOKS, shaped, stance, turned } from './form.js';
import { GESTURES } from './gestures.js';
import { armsUp, hold, sit, slide, straddle } from './poses.js';

/** The four ways along the paths, by the name in a frame: +x, +z, -x, -z, as turns from +z. */
const WAYS = [0.25, 0, 0.75, 0.5];
/** Turned to the child, who looks from between +x and +z. */
const FRONT = 0.125;

/** How an animal is when it sits: a regular guest wears something else there. */
export const sitterOf = (animal) => (animal.inSeat ? { ...animal, ...animal.inSeat } : animal);

export function visitor(animal) {
  const seated = { sit, straddle };
  const frames = {};
  const shapes = {};
  // a regular guest has one look of its own, what it wears where it sits, and a few things it does with its hands
  const sitter = sitterOf(animal);
  const after = (pose, name, n) => animal.after?.(pose, name, n) ?? pose;
  (animal.looks ?? LOOKS).forEach((look, l) => {
    // no walk yet: a kind that is being built
    const gait = WALK[animal.name] ?? { frames: 0 };
    WAYS.forEach((turn, d) => {
      frames[`${l}.stand.${d}`] = () => turned(animal, after(stance(), 'stand', 0), look, turn);
      for (let f = 0; f < gait.frames; f++) frames[`${l}.walk.${d}.${f}`] = () => turned(animal, animal.walk(f / gait.frames), look, turn);
    });
    const postures = { ...POSTURES, ...animal.postures };
    for (const [name, { count, ways }] of gait.frames ? Object.entries(postures) : []) {
      for (let n = 0; n < count; n++) {
        const make = () => after((animal.gestures?.[name] ?? GESTURES[name])(animal, n), name, n);
        if (ways === 1) frames[`${l}.${name}.${n}`] = () => turned(animal, make(), look, FRONT);
        else WAYS.forEach((turn, d) => (frames[`${l}.${name}.${d}.${n}`] = () => turned(animal, make(), look, turn)));
      }
    }
    for (const [way, count] of Object.entries(SEATED)) {
      for (let n = 0; n < count; n++) frames[`${l}.${way}.${n}`] = () => turned(sitter, seated[way](sitter), look, n / count);
    }
    for (const [way, pose] of Object.entries({ stand: stance, sit, straddle, slide, hold, up: armsUp })) {
      const who = way === 'stand' ? animal : sitter;
      shapes[`${l}.${way}`] = () => shaped(who, way === 'stand' ? after(pose(who), 'stand', 0) : pose(who), look);
    }
    // as `sit`, with the eyes squeezed shut: who is splashed (render/rides/coaster-wet.js)
    shapes[`${l}.sit-shut`] = () => shaped(sitter, { ...sit(sitter), eyes: 'shut' }, look);
  });
  // six kinds with eighteen shapes each are loaded for a ride: each a little coarser than a thing
  return { name: animal.name, set: 'visitors', outline: false, frames, shapes, ride: { big: 0.75, cap: [600] } };
}
