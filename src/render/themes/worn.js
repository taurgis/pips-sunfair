/**
 * @file What a theme puts on what moves. Hats on visitors and Pip on foot, on riders and on the elephant: each a piece of
 * the theme at the top of a head, a picture on foot and a part of its own on a ride (`RidePart`), in its front so that it
 * covers no ear. A theme may give lanterns instead: at the paw of those who walk, on the pole of Pip's flag and on the
 * roof of the elephant's tower; nobody then wears anything on their head. And lights along a moving part that carries
 * points for them (`RidePart.hang`), such as a basket of the train: they go where it goes.
 */
import { landRow, ROW, ROWS_A_THEME, THEME_ROW, THEMES } from '../../shared/themes/index.js';
import { capped, carries, DROP, ELEPHANT, FAR_KNOB, HANDS, HEADS, hatAt, heldAt, knobOf, onPart, PIP, ROOF, wears } from './hats.js';
import { NAMES } from './tiles.js';

/** Bits of `how`: in the shade and picked out, as whoever wears it, and throwing no shadow of its own. */
const KEPT = 1 | 2;
const NO_SHADOW = 8;
/** On a moving part a light every so far, with no cord: it is drawn from its shape every time, so it stays light. */
const APART = 0.2;
/** A copy of a part is used again for another part: nothing of the old one may stay on it. */
const BLANK = Object.freeze({ on: undefined, joins: undefined, pitch: undefined, roll: undefined, live: undefined, hang: undefined, far: undefined });
/** The rows of a theme (`shared/themes/`): what is built, and the land's for hats, which catch no snow. */
const builtRow = (t) => THEME_ROW + (t - 1) * ROWS_A_THEME + ROW.built;
const hatRow = landRow;
const lanterns = (t) => THEMES[NAMES[t - 1]].wear === 'lantern';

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

  /** The lights and the star of part `i`, after `count` pieces. @returns {number} how many pieces there are now */
  function strung(t, part, i, count) {
    const { lights } = THEMES[NAMES[t - 1]].string;
    let lit = 0;
    const add = (piece, x, ahead, height, turn) => {
      onPart(part, x, height, ahead, at);
      list.push(hat(count++, t, piece, at[0], at[1], at[2], turn, i));
    };
    for (const row of part.hang.rim ?? []) {
      let next = APART / 2;
      for (let k = 0; k + 1 < row.length; k++) {
        const [a, b] = [row[k], row[k + 1]];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        for (; next < long; next += APART) {
          const u = next / long;
          add(lights[lit++ % lights.length], a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u - 0.05, part.turn);
        }
        next -= long;
      }
    }
    // A star looks at the child, however the part is turned.
    for (const [x, ahead, height] of part.hang.top ?? []) add('top', x, ahead, height, 0);
    return count;
  }

  /**
   * The row of colours of somebody in theme `t`, mostly their own. A feast may not show some colour of cap, and then
   * dresses Pip's friends in its own colours too, whose bands are otherwise green.
   */
  function coat(t, model, frame, paint) {
    const { caps } = THEMES[NAMES[t - 1]];
    if (!caps) return paint;
    if (model.startsWith('friend-')) return hatRow(t);
    return capped(model, frame) ? caps[paint] ?? paint : paint;
  }

  return {
    coat,
    /** A hat or lantern for who was just put at [x, height, y], if they are a visitor or Pip, or the flag of Pip. */
    onFoot(t, id, x, height, y, how, paint) {
      const model = kinds.modelOf(id);
      const frame = kinds.frameOf(id);
      const flag = model === 'pip' && frame.startsWith('flag');
      const inPaw = lanterns(t);
      if (model === 'pip') {
        // a hat sits on his head; a lantern hangs on the pole of his flag, here the large one seen from far
        if (flag !== inPaw) return;
      } else if (!((inPaw ? carries : wears)(model, frame, paint) && dry())) return;
      const head = flag ? null : painter.facts?.(model)?.head?.[frame];
      if (!flag && !head) return;
      const piece = idOf(`${NAMES[t - 1]}-${model === 'pip' ? 'pip' : 'hat'}`);
      if (!piece) return;
      const off = (how & KEPT) | NO_SHADOW;
      if (flag) {
        at[0] = x;
        at[1] = y;
        at[2] = FAR_KNOB - DROP;
      } else if (inPaw) heldAt(x, y, head[3], HANDS[model], at);
      else {
        hatAt(head, model === 'pip' ? PIP : HEADS[model], at);
        at[0] += x;
        at[1] += y;
      }
      painter.put(piece, at[0], height + at[2], at[1], 0, off, hatRow(t));
    },

    /**
     * The parts of one ride with the hats of its riders, in the row of the ride's theme. A part with a paint of its own,
     * such as one cabin of a wheel, takes one of the two rows of what is built; riders keep their own colours, but for
     * what `coat` changes.
     */
    live(t, x, y, how, paint, parts, count) {
      let worn = 0;
      list.length = 0;
      for (let i = 0; i < count; i++) {
        const part = parts[i];
        let to = part.paint;
        if (to !== undefined && to < 16) to = kinds.kindOf(part.model) ? builtRow(t) + (to & 1) : coat(t, part.model, part.frame, to);
        if (to === part.paint) list.push(part);
        else {
          const copy = Object.assign((copies[i] ??= {}), BLANK, part);
          copy.paint = to;
          list.push(copy);
        }
      }
      for (let i = 0; i < count; i++) {
        const part = parts[i];
        if (part.hang) worn = strung(t, part, i, worn);
        if (part.model === 'pip' && part.frame === 'pole-high' && lanterns(t)) {
          knobOf(part, /** @type {any} */ (parts.find((other) => other.frame === 'cloth')), at);
          list.push(hat(worn++, t, 'pip', at[0], at[1], at[2] - DROP, 0, i));
        }
        if (part.model === ELEPHANT.model && part.frame === ELEPHANT.frame) {
          const [rx, ry, rz] = ROOF;
          if (lanterns(t)) list.push(hat(worn++, t, 'giant', rx, ry, rz, 0, undefined));
          else {
            const [hx, hy, hz] = ELEPHANT.at;
            onPart(part, hx, hy, hz, at);
            list.push(hat(worn++, t, 'giant', at[0], at[1], at[2], part.turn, part.on ?? i));
          }
        } else if (!lanterns(t) && dry() && wears(part.model, part.frame, part.paint ?? paint)) {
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
