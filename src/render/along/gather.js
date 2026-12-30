/**
 * @file What the recorder noted, as things in 3D: each with its shape, its place, how it is turned and painted. What
 * stands still is made again only when a block of it changed; what moves is made anew each frame.
 */
import { HOW } from '../gl/sprite-shaders.js';
import { ITEM } from './record.js';
import { gait, walkOf } from './motion.js';
import { createKeepers, KEEPER_PIECES, KEEPERS } from './keeper.js';
import { stanceOf } from './names.js';
import { AWAY_BIT, CLOSE_BIT, ROOF_BIT, SEAM_BIT, TALL, WARM_BIT } from './who.js';

const TAU = Math.PI * 2;
/** What `Thing.own` says. */
export const OWN_CAR = 2;
export const OWN_BASKET = 3;
/** The car that the child sits in: the first of a coaster, the front half of the ferry. */
const ownCar = ({ model, frame }) => (model === 'coaster-car' && frame === '0') || (model === 'moon-boat' && frame === 'front');

/**
 * One thing in 3D. `poses` moving pieces of its shape by their part number, or 1.
 * @typedef {{
 *   entry: any, x: number, h: number, y: number, turn: number, pitch: number, roll: number, paint: number, how: number,
 *   low: number, poses: number, gait: import('./motion.js').Gait|null, id: number, model: string,
 *   matrices: Float32Array|null, near: boolean, own: number, close: boolean, whole: number
 * }} Thing `matrices`: a pose of its own for each piece, such as Pip's; `near`: within reach of the eyes;
 * `own`: 0, or `OWN_CAR`, `OWN_BASKET` for what the child sits in, of which some is not drawn (shaders.js);
 * `close`: somebody drawn with their finer shape; `whole`: for a piece of a larger thing, how large it is judged at least
 */

const thing = () => ({
  entry: null, x: 0, h: 0, y: 0, turn: 0, pitch: 0, roll: 0, paint: 0, how: 0, low: 1, poses: 1, gait: null,
  id: 0, model: '', matrices: null, near: false, own: 0, close: false, whole: 0,
});

/** A list of things that is filled again and keeps its objects. */
function createThings() {
  const list = /** @type {Thing[]} */ ([]);
  let used = 0;
  return {
    list,
    get count() { return used; },
    clear() { used = 0; },
    next() {
      const made = (list[used] ??= thing());
      used++;
      made.pitch = made.roll = made.turn = 0;
      made.poses = 1;
      made.low = 1;
      made.gait = null;
      made.matrices = null;
      made.own = 0;
      made.close = false;
      made.whole = 0;
      return made;
    },
    /** Takes back the last one. */
    back() { used--; },
  };
}

/**
 * @param {import('./record.js').Recorder} recorder
 * @param {{ find(model: string, name: string): any }} shapes
 * @param {(x: number, h: number, y: number, model: string) => boolean} [hidden] what is not drawn, such as who sits
 * in the front car
 * @param {(model: string, x: number, h: number, y: number) => string[]|undefined} [finer] the models with finer shapes
 * for one that moves close by
 * @param {(model: string, x: number, y: number) => boolean} [basket] whether this is the basket the child sits in
 * @param {(model: string, shape: string) => number} [glance] how much further a part is turned, in turns
 */
export function createGather(recorder, shapes, hidden = () => false, finer = () => undefined, basket = () => false, glance = () => 0) {
  const still = createThings();
  const moving = createThings();
  let seen = '';
  const gaits = [];
  let walkers = 0;
  /** The shapes that were asked for and are not here yet: what stands still is made again when they come. */
  let missing = 0;
  /** Who works the rides, where the eyes are, and when it is. */
  const keepers = createKeepers();
  const about = { eye: { x: 0, h: 0, y: 0 }, now: 0, calm: false };

  /** The finer shape of somebody close by, or null. */
  function fineOf(model, shape, x, h, y) {
    for (const close of finer(model, x, h, y) ?? []) {
      const entry = shapes.find(close, shape);
      if (entry) return entry;
    }
    return null;
  }

  /** Who works a ride: a body, an arm that waves and a head that looks. */
  function keep(made, waving) {
    made.poses = KEEPER_PIECES;
    made.matrices = keepers.pose(made.model, made, waving, about.eye, about.now, about.calm);
  }

  /** From a picture to a thing, or null when it is not drawn or not here yet. */
  function pictured(into, data, at) {
    const named = recorder.names.get(data[at]);
    if (!named) return null;
    const [model, frame, face] = named;
    // Pip is in the car beside the child: not on the paths too.
    if (model === 'pip' || model === 'pip-low') return null;
    const stance = stanceOf(model, frame, (name) => Boolean(shapes.find(model, name)));
    const fine = stance && into === moving ? fineOf(model, stance.shape, data[at + 1], data[at + 2], data[at + 3]) : null;
    const entry = fine || (stance && shapes.find(model, stance.shape));
    if (!entry) {
      missing++;
      return null;
    }
    const made = into.next();
    made.entry = entry;
    made.close = Boolean(fine);
    made.model = model;
    made.x = data[at + 1] + Math.sin(stance.turn * TAU) * stance.ahead;
    made.h = data[at + 2];
    made.y = data[at + 3] + Math.cos(stance.turn * TAU) * stance.ahead;
    made.turn = stance.turn + face / 4;
    made.low = stance.low;
    made.how = data[at + 5] | (fine ? CLOSE_BIT | WARM_BIT : 0) | (TALL.has(model) ? AWAY_BIT : 0)
      | (model === 'coaster' || model === 'moon-ferry' ? ROOF_BIT : 0);
    made.paint = data[at + 6];
    if (stance.walk >= 0) {
      made.gait = walkOf(model.replace('friend-', ''), stance.walk, (gaits[walkers] ??= gait()));
      walkers++;
      made.poses = 3;
      made.h += made.gait.lift;
      made.roll = made.gait.roll;
      made.pitch = made.gait.pitch;
    }
    if (KEEPERS[model]) keep(made, stance.up);
    return made;
  }

  function standing() {
    const now = recorder.blocks.map((block) => block.version).join();
    if (now === seen && !missing) return false;
    seen = now;
    missing = 0;
    still.clear();
    for (const block of recorder.blocks) {
      for (let i = 0; i < block.count; i++) {
        const made = pictured(still, block.data, i * ITEM);
        if (made && hidden(made.x, made.h, made.y, made.model)) still.back();
      }
    }
    return true;
  }

  /** The largest piece of one live call: its model, and how far it reaches from its middle. */
  function largest(call) {
    let reach = 0;
    let model = '';
    for (let i = 0; i < call.count; i++) {
      const entry = shapes.find(call.parts[i].model, call.parts[i].frame);
      if (entry && entry.radius > reach) [reach, model] = [entry.radius, call.parts[i].model];
    }
    return { reach, model };
  }

  function parts() {
    const { calls, count } = recorder.live;
    for (let c = 0; c < count; c++) {
      const call = calls[c];
      // A large thing of pieces keeps its thin ones: each counts as half the largest, or the elephant loses her trunk.
      const body = largest(call);
      for (let i = 0; i < call.count; i++) {
        const part = call.parts[i];
        const x = call.x + part.x;
        const y = call.y + part.y;
        const fine = fineOf(part.model, part.frame, x, part.height, y);
        const entry = fine || shapes.find(part.model, part.frame);
        if (!entry || hidden(x, part.height, y, part.model)) continue;
        const made = moving.next();
        made.entry = entry;
        made.close = Boolean(fine);
        made.model = part.model;
        made.own = ownCar(part) ? OWN_CAR : basket(part.model, x, y) ? OWN_BASKET : 0;
        made.whole = part.model === body.model ? body.reach / 2 : 0;
        made.x = x;
        made.h = part.height;
        made.y = y;
        made.turn = part.turn + glance(part.model, part.frame);
        made.pitch = part.pitch || 0;
        made.roll = part.roll || 0;
        made.how = (fine ? call.how | CLOSE_BIT | WARM_BIT : call.how) | (part.model.startsWith('hour-') ? WARM_BIT : 0)
          | (part.model === 'moonflower-petal' ? SEAM_BIT : 0);
        made.paint = part.paint ?? call.paint;
      }
    }
  }

  return {
    still,
    moving,
    /**
     * Takes what was recorded of this frame.
     * @param {{ x: number, h: number, y: number }} [eye] @param {number} [now] seconds of the screen @param {boolean} [calm]
     * @returns {boolean} true when what stands still is another list
     */
    take(eye = about.eye, now = 0, calm = false) {
      Object.assign(about, { eye, now, calm });
      walkers = 0;
      moving.clear();
      const { puts } = recorder;
      const before = missing;
      for (let i = 0; i < puts.count; i++) {
        const made = pictured(moving, puts.data, i * ITEM);
        if (made && hidden(made.x, made.h, made.y, made.model)) moving.back();
      }
      missing = before;
      parts();
      return standing();
    },
    /** Bits of `how` that the drawing knows. */
    how: HOW,
  };
}
