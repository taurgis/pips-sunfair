/**
 * What each step of a picture costs the chip. Safari has no clock for the chip, so a step is done 1, 2 and 4 times in the same picture, and the
 * difference tells what one time costs. Measured close by, at half past six: the most pixels, with shadows and lamps.
 */
import { ms, withChip } from './frames.js';
import { createHalo } from './halo.js';
import { DUSK } from './sketch.js';

export const cost = (once, four) => Math.max(0, (four - once) / 3);

/** Times a picture with one step done 1, 2 and 4 times, and notes what one time of that step costs, which it also gives. */
export function stepSeries(S, note, size) {
  const { state } = S.hook;
  const time = async (step, times) => {
    Object.assign(state, { step, times });
    const value = await withChip(S.gl, () => S.picture(0), size);
    Object.assign(state, { step: null, times: 1 });
    return value;
  };
  const drawings = (step) => {
    Object.assign(state, { step, times: 2, repeated: 0 });
    S.picture(0);
    Object.assign(state, { step: null, times: 1 });
    return state.repeated;
  };
  return async (step, label) => {
    const once = await time(null, 1), twice = await time(step, 2), four = await time(step, 4);
    const each = cost(once, four);
    note(`${label}: ${ms(each)} each time (${drawings(step)} drawings; whole picture 1x ${ms(once)}, 2x ${ms(twice)}, 4x ${ms(four)})`);
    return each;
  };
}

export async function stepsSection({ sketch, short, note }) {
  const S = await sketch();
  S.look(S.views()[0]);
  S.world.t = DUSK;
  const { state } = S.hook;
  const series = stepSeries(S, note, short ? { batches: 1, size: 2 } : { batches: 3, size: 10 });
  try {
    S.picture(0);
    note(`view: close, 18:30, ${S.draw.stat.size.join('x')} pixels`);
    for (const step of ['shadows', 'lamps', 'land', 'sprites', 'enlarge']) await series(step, step);
    S.hook.pictureDepth(true);
    await series('sprites', 'sprites with one depth for each picture');
    S.hook.pictureDepth(false);
    // The text of that file, not its exports (Vite's ?raw): its shaders are used as they are written there.
    const { default: themes } = await import('../docs/reference/themes/js/draw.js?raw');
    S.hook.lay(createHalo(S.gl, state, themes));
    await series('halo', 'halo of lamps, its three small drawings');
    await series('enlarge', 'enlarging with the halo');
  } finally {
    S.hook.lay(null);
    S.hook.pictureDepth(false);
    Object.assign(state, { step: null, times: 1 });
  }
}
