/** @file A painter that only writes down what it is asked to draw, knowing the pictures of the bake. */
import fs from 'node:fs';
import path from 'node:path';

const BAKED = new URL('../../../art/baked/', import.meta.url).pathname;

/** model → what the bake wrote of it */
export const MODELS = new Map(fs.readdirSync(BAKED, { withFileTypes: true }).filter((set) => set.isDirectory())
  .flatMap((set) => fs.readdirSync(path.join(BAKED, set.name)).filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(fs.readFileSync(path.join(BAKED, set.name, file), 'utf8'))))
  .map((model) => [model.name, model]));

export function fakePainter() {
  /** number → [model, frame] */
  const names = [null];
  const ids = new Map();
  /** What was put since the last `clear`. */
  const puts = [];
  return {
    puts,
    names,
    has: () => true,
    id(model, frame = 'e') {
      if (!MODELS.get(model)?.frames[frame]) return 0;
      const key = `${model}/${frame}`;
      if (!ids.has(key)) ids.set(key, names.push([model, frame]) - 1);
      return ids.get(key);
    },
    put(id, x, height, y, front, how, paint) {
      const [model, frame] = names[id] ?? [null, null];
      puts.push({ model, frame, x, height, y, how, paint });
    },
    live(x, y, how, paint, parts, count) {
      for (let i = 0; i < count; i++) {
        const { model, frame, x: dx, y: dy, height, turn, paint: row = paint } = parts[i];
        // What looks east is drawn with x and y changed places (`How.mirror` in the contracts).
        const [u, v] = how & 256 ? [dy, dx] : [dx, dy];
        puts.push({ model, frame, x: x + u, height, y: y + v, turn, how, paint: row, live: true });
      }
    },
    clear() {
      puts.length = 0;
    },
  };
}
