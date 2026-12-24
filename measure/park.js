/** The park at three zooms, standing still and being pushed. */
import { ms, paced, withChip } from './frames.js';
import { NIGHT, NOON } from './sketch.js';

export async function parkSection({ sketch, short, note }) {
  const S = await sketch();
  const count = short ? 10 : 100;
  const run = async (view, tick, label) => {
    S.look(view);
    S.world.t = tick;
    await paced(short ? 2 : 20, () => S.picture());
    const still = await paced(count, () => S.picture());
    const push = await paced(count, (i) => {
      const a = i / 16;
      S.cam.x = view.x + Math.sin(a) * 600;
      S.cam.y = view.y + (Math.cos(a) - 1) * 250;
      S.picture();
    });
    S.look(view);
    const chip = await withChip(S.gl, () => S.picture(0), short ? { batches: 1, size: 2 } : {});
    const { size, lv, calls, sprites } = S.draw.stat;
    const line = (r) => `${Math.round(r.fps)}/s, slowest of ${count} ${ms(r.longest)}, own work ${ms(r.work)}`;
    note(`${label} (zoom ${view.z.toFixed(2)}, ${size[0]}x${size[1]} pixels, size ${64 >> lv}, ${calls} drawings, ${sprites} sprites)`);
    note(`  standing: ${line(still)}`);
    note(`  pushing: ${line(push)}`);
    note(`  one picture with the chip: ${ms(chip)}`);
  };
  const [close, middle, whole] = S.views();
  for (const view of [close, middle, whole]) await run(view, NOON, `${view.name}, noon`);
  await run(middle, NIGHT, 'middle, evening with lamps');
  note(`picture memory of the park: ${Math.round(S.draw.stat.memory / 1e6)} MB`);
}
