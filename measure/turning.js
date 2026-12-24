/**
 * The live rides, drawn as the game will draw them (docs/reference/live/): twelve running rides from their shapes, and the same with 96
 * visitors on them, at normal zoom, in all and step by step. The shapes are those of the bake (art/baked/). A ride turns as a whole, and they
 * stand where they can be seen, not where the park has its rides.
 */
import { ms, paced, withChip } from './frames.js';
import { blocksOf, cells, instances, reach, RIDERS } from './live-data.js';
import { createLive, vertexReads } from './live.js';
import { readShapes } from './shape.js';
import { NOON } from './sketch.js';
import { stepSeries } from './steps.js';

export const RIDES = ['octopus-ride', 'turtle-ride', 'frog-tower', 'swan-pond'];
export const RIDER = { file: 'rabbit', shape: '0.sit' };
/** Normal zoom, 32 pixels a tile, in the units of the sketch (64 a tile). */
const SCALE = 0.5;

/** Twelve places in four columns and three rows round the middle of the view, in tiles. */
export function places(x, y) {
  const out = [];
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 4; column++) {
      const across = (x + (column - 1.5) * 260) / 32, down = (y + (row - 1) * 220) / 16;
      out.push([(across + down) / 2, (down - across) / 2]);
    }
  }
  return out;
}

/**
 * What is drawn. `shapes` are those of the four rides, `rider` that of a sitting visitor, `at` the twelve places. A ride is drawn in its finest
 * size and a visitor in the middle one, and the shadows in the coarsest. `alone` are the rides only, `full` the rides with their visitors.
 */
export function sceneOf(shapes, rider, at) {
  const { data, at: parts } = blocksOf([...shapes.map((s) => s.lods[0]), rider.lods[1], ...shapes.map((s) => s.lods[2]), rider.lods[2]]);
  const fine = { rides: parts.slice(0, 4), rider: parts[4] }, coarse = { rides: parts.slice(5, 9), rider: parts[9] };
  const reaches = shapes.map((s) => reach(s.lods[0], s.centre));
  const spots = cells(at.map((_, r) => reaches[r % shapes.length]), SCALE);
  const rides = at.map((place, r) => {
    const kind = r % shapes.length;
    return { kind, at: place, cell: spots[r], centre: shapes[kind].centre, round: reaches[kind].round, speed: 0.8 + kind * 0.15, phase: r * 2.1 };
  });
  const size = (riders) => {
    const triangles = (of) => rides.reduce((sum, { kind }) => sum + of.rides[kind].triangles + (riders ? RIDERS * of.rider.triangles : 0), 0);
    return {
      picture: instances(rides, fine.rides, fine.rider, riders), shadow: instances(rides, coarse.rides, coarse.rider, riders),
      triangles: triangles(fine), flat: triangles(coarse),
    };
  };
  return { data, rides, scale: SCALE, alone: size(false), full: size(true) };
}

async function load(name) {
  const reply = await fetch(`shapes/${name}.shape.bin`);
  if (!reply.ok) throw new Error(`no shape ${name}: ${reply.status}`);
  return readShapes(await reply.arrayBuffer());
}

export async function turningSection({ sketch, short, note }) {
  const S = await sketch();
  const { floats, ints, units } = vertexReads(S.gl);
  const can = (yes) => (yes ? 'yes' : 'NO');
  note(`textures read in the vertex program: RGBA32F ${can(floats)}, RGBA16I ${can(ints)} (${units} texture units there)`);
  if (!floats || !ints) return;

  const shapes = [];
  for (const name of RIDES) shapes.push(Object.values(await load(name))[0]);
  const rider = (await load(RIDER.file))[RIDER.shape];
  // The text of that file, not its exports (Vite's ?raw): its shaders are used as they are written there.
  const { default: text } = await import('../docs/reference/live/site/t.js?raw');
  const view = S.views()[1];
  const made = sceneOf(shapes, rider, places(view.x, view.y));
  const scene = { ...made, ...made.alone, now: S.now };
  const layer = createLive(S.gl, S.hook.state, scene, text);
  const count = short ? 5 : 60;
  const size = short ? { batches: 1, size: 2 } : { batches: 3, size: 8 };

  const measure = async (label, laid) => {
    S.hook.lay(laid);
    S.look(view);
    S.world.t = NOON;
    await paced(short ? 2 : 10, () => S.picture());
    const still = await paced(count, () => S.picture());
    const chip = await withChip(S.gl, () => S.picture(0), size);
    note(`${label}: ${Math.round(still.fps)}/s, slowest of ${count} ${ms(still.longest)}, own work ${ms(still.work)}, `
      + `one picture with the chip ${ms(chip)}`);
    return chip;
  };
  try {
    const bare = await measure('normal zoom without live rides', null);
    const series = stepSeries(S, note, size);
    for (const [key, name, part] of [['(a)', 'twelve rides', made.alone], ['(b)', 'twelve rides with 96 riders', made.full]]) {
      Object.assign(scene, part);
      note(`${key} ${name}: ${part.triangles} triangles, ${part.flat} in the flat shadow, 4 drawings`);
      const chip = await measure(`${key} with them`, layer);
      note(`${key} adds ${ms(Math.max(0, chip - bare))} to a picture, own work included`);
      let steps = 0;
      for (const [step, label] of [['live1', 'triangles into 1024x1024 samples'], ['live2', 'down to 512x512 pixels'],
        ['live3', 'twelve pictures into the park'], ['live4', 'the flat shadow']]) steps += await series(step, `${key} ${label}`);
      note(`${key} the four drawings on the chip together: ${ms(steps)}`);
    }
  } finally {
    S.hook.lay(null);
  }
}
