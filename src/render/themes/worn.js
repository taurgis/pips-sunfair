/**
 * @file Hats: on visitors and Pip on foot, on riders, and on the elephant. Each is a piece of the theme at the top of a
 * head, a picture on foot and a part of its own on a ride (`RidePart`), in its front so that it covers no ear.
 */
import { ROWS_A_THEME, THEME_ROW } from '../../shared/themes/index.js';
import { ELEPHANT, HEADS, hatAt, onPart, PIP, wears } from './hats.js';
import { NAMES } from './tiles.js';

/** Bits of `how`: in the shade and picked out, as whoever wears it, and throwing no shadow of its own. */
const KEPT = 1 | 2;
const NO_SHADOW = 8;
/** The rows of a theme (`index.js`): the first two are what is built, the last is for hats, which catch no snow. */
const builtRow = (t) => THEME_ROW + (t - 1) * ROWS_A_THEME;
const hatRow = (t) => builtRow(t) + 3;

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {{ kinds: ReturnType<typeof import('./kinds.js').createKinds>, dry: () => boolean }} with_
 */
export function createWorn(painter, { kinds, dry }) {
  const at = [0, 0, 0];
  const from = [0, 0, 0];
  /** Parts of the hats on one ride, and copies of its own parts that had a paint, used again. */
  const hats = /** @type {any[]} */ ([]);
  const copies = /** @type {any[]} */ ([]);
  const list = /** @type {any[]} */ ([]);
  const made = new Map();
  const idOf = (name) => {
    let id = made.get(name);
    if (!id) made.set(name, (id = painter.id(name, 'e')));
    return id;
  };

  function hat(i, t, piece, x, y, height, turn, on) {
    const part = (hats[i] ??= { model: '', frame: 'e', live: true, x: 0, y: 0, height: 0, turn: 0, paint: 0, on: undefined });
    part.model = `${NAMES[t - 1]}-${piece}`;
    part.x = x;
    part.y = y;
    part.height = height;
    part.turn = turn;
    part.paint = hatRow(t);
    part.on = on;
    return part;
  }

  return {
    /** A hat for who was just put at [x, height, y], if they are a visitor or Pip. */
    onFoot(t, id, x, height, y, how, paint) {
      const model = kinds.modelOf(id);
      const frame = kinds.frameOf(id);
      const isPip = model === 'pip' && !frame.startsWith('flag');
      if (!isPip && !(wears(model, frame, paint) && dry())) return;
      const head = painter.facts?.(model)?.head?.[frame];
      if (!head) return;
      const piece = idOf(`${NAMES[t - 1]}-${isPip ? 'pip' : 'hat'}`);
      if (!piece) return;
      hatAt(head, isPip ? PIP : HEADS[model], at);
      painter.put(piece, x + at[0], height + at[2], y + at[1], 0, (how & KEPT) | NO_SHADOW, hatRow(t));
    },

    /**
     * The parts of one ride with the hats of its riders, in the row of the ride's theme. A part with a paint of its own,
     * such as one cabin of a wheel, takes one of the two rows of what is built; riders keep their own colours.
     */
    live(t, x, y, how, paint, parts, count) {
      let worn = 0;
      list.length = 0;
      for (let i = 0; i < count; i++) {
        const part = parts[i];
        if (part.paint === undefined || part.paint >= 16 || !kinds.kindOf(part.model)) list.push(part);
        else list.push(Object.assign((copies[i] ??= {}), part, { paint: builtRow(t) + (part.paint & 1) }));
      }
      for (let i = 0; i < count; i++) {
        const part = parts[i];
        if (part.model === ELEPHANT.model && part.frame === ELEPHANT.frame) {
          const [hx, hy, hz] = ELEPHANT.at;
          onPart(part, hx, hy, hz, at);
          list.push(hat(worn++, t, 'giant', at[0], at[1], at[2], part.turn, part.on ?? i));
        } else if (dry() && wears(part.model, part.frame, part.paint ?? paint)) {
          const head = painter.headOf?.(part.model, part.frame);
          if (!head) continue;
          hatAt(head, HEADS[part.model], from);
          onPart(part, from[0], from[2], from[1], at);
          list.push(hat(worn++, t, 'hat', at[0], at[1], at[2], part.turn + head[3], part.on ?? i));
        }
      }
      painter.live?.(x, y, how, paint, list, list.length);
    },
  };
}
