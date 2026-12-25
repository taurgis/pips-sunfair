/**
 * @file What is drawn for a thing when the view was turned (docs/view.md). Who has pictures for every way takes another one,
 * what is built is seen from another side (a picture made on the device), and what is round stays as it is. What lies flat,
 * shadows and floors, is turned by the shaders.
 */
import { turnDir, turns } from '../../shared/catalog/facing.js';
import { LIT } from '../../shared/shape.js';
import { frameOfFace } from './turned.js';

/** What is built and looks different from another side, besides the rides and stalls that the child can turn. */
const BUILT = new Set(['coaster', 'elephant', 'moonflower-booth', 'moonflower-fence', 'lamp', 'planter', 'shelter', 'signpost',
  'bandstand', 'birdhouse', 'castle', 'snowman', 'gate', 'arch', 'lighthouse', 'mountain', 'post', 'pennants', 'lights', 'train-stop']);

/** @param {string} model whether its other sides are pictures of their own, made from its shape */
export const isBuilt = (model) => BUILT.has(model) || turns(model) || model.endsWith('-asleep');

/** The corners of a fence or hedge, and the four benches, in the order in which a turn takes one to the next. */
const CORNERS = ['ne', 'se', 'sw', 'nw'];
const BENCH = ['e', 'w1', 'w2', 'w3'];

/** A way (0 to +x, 1 to +y, 2 to -x, 3 to -y) after `v` quarters of the view. */
const way = (w, v) => (Number(w) + 4 - v) % 4;

/**
 * The frame that shows the same thing after `v` quarters of the view, for who has pictures for every way.
 * @param {string} model @param {string} frame @param {number} v 0 to 3
 */
export function frameSeen(model, frame, v) {
  if (!v) return frame;
  if (model === 'fence' || model === 'hedge') {
    if (frame === 'e' || frame === 'n') return v % 2 ? (frame === 'e' ? 'n' : 'e') : frame;
    const at = CORNERS.indexOf(frame);
    return at < 0 ? frame : CORNERS[(at + 4 - v) % 4];
  }
  if (model === 'bench') return BENCH[(BENCH.indexOf(frame) + v) % 4] ?? frame;
  if (model === 'umbrella') return frame.replace(/^(..)([0-3])$/, (_, kind, w) => `${kind}${way(w, v)}`);
  if (model === 'booth-friend' || model.startsWith('friend-')) return frameOfFace(model, frame, v);
  if (model === 'pip' || model === 'pip-low') {
    // With his back to the child his eyes are not seen: there is no picture of him blinking that way.
    return frame.replace(/^(walk|sit|blink|point|bin|half|low)\.([0-3])/,
      (_, kind, w) => `${kind === 'blink' && way(w, v) > 1 ? 'sit' : kind}.${way(w, v)}`);
  }
  // A visitor, by look. Who wants something, is sad or eats looks at the child from every side.
  return frame
    .replace(/^(\d)\.(walk|stand|wait|look)\.([0-3])/, (_, look, kind, w) => `${look}.${kind}.${way(w, v)}`)
    .replace(/^(\d)\.sit\.(\d+)$/, (_, look, n) => `${look}.sit.${(Number(n) + 2 * v) % 8}`)
    .replace(/^(\d)\.straddle\.(\d+)$/, (_, look, n) => `${look}.straddle.${(Number(n) + 4 * v) % 16}`);
}

/**
 * The view as the lists of pictures need it. `quarters`: how far it is turned; `quarter`: the whole one that it is nearest
 * to; `turning`: it is between two; `rest`: the cosine and sine of how far past that quarter.
 * @param {any} sheets from createSheets
 * @param {(model: string, frame: string, face: number) => number} idOf as `Painter.id` with a face
 */
export function createSides(sheets, idOf) {
  /** For each quarter: the number of a picture → the number of what is seen instead. */
  const known = [null, new Map(), new Map(), new Map()];
  const rest = /** @type {[number, number]} */ ([1, 0]);
  const state = { quarters: 0, quarter: 0, turning: false, rest };

  /** The number of the picture that stands for picture `id` in a view turned `v` whole quarters. */
  function picture(id, v) {
    if (!v) return id;
    let seen = known[v].get(id);
    if (seen !== undefined) return seen;
    const info = sheets.of(id);
    if (!info) return id;
    const { name, face = 0 } = info;
    const frame = !face ? sheets.frameOf(id) : info.part === LIT ? 'lit' : info.frame ?? (info.bare ? 'bare' : 'e');
    seen = (isBuilt(name) ? idOf(name, frame, (face + v) % 4) : sheets.id(name, frameSeen(name, frame, v))) || id;
    known[v].set(id, seen);
    return seen;
  }

  /** A number from 0 to 1 that stays with a row of paint. */
  const share = (paint) => (paint * 0.618) % 1;

  return {
    state,
    picture,
    /**
     * The quarter that what moves, painted so, is seen in now: while it turns they do not all change at the same moment.
     */
    of(paint) {
      return state.turning ? Math.round(state.quarters + (share(paint) - 0.5) * 0.4) % 4 : state.quarter;
    },
    /**
     * The soft lights of the lamps of a picture as they lie in the park, from where the picture that is seen has them.
     * @param {any} info of the picture that is seen @param {number} v
     */
    lamps(info, v) {
      // A picture made on the device has the lamps that its side sees, once it was made.
      const list = info.face ? info.shines : info.lamps;
      if (!v || !list?.length) return list;
      info.around ??= [];
      return (info.around[v] ??= list.map(([dx, dy, up, radius]) => [...turnDir([dx, dy], (4 - v) % 4), up, radius]));
    },
    /** @param {number} quarters 0 to under 4 @returns {boolean} whether the lists of what stands must be filled anew */
    turn(quarters) {
      const quarter = Math.round(quarters) % 4;
      const turning = !Number.isInteger(quarters);
      const past = ((quarters - Math.round(quarters)) * Math.PI) / 2;
      rest[0] = turning ? Math.cos(past) : 1;
      rest[1] = turning ? Math.sin(past) : 0;
      const again = quarter !== state.quarter || turning !== state.turning;
      state.quarters = quarters;
      state.quarter = quarter;
      state.turning = turning;
      return again;
    },
  };
}
