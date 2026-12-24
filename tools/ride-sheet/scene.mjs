/**
 * @file A ride at one moment as shapes: the still model, every part where the ride's `RideShow` says, at its
 * exact turn, and riders where `rider()` says. It is what the ride along shows, and it serves for any ride.
 */
import { group } from '../../art/kit/index.js';
import { loadModels } from '../bake/models.mjs';
import { RIDES } from '../../src/shared/catalog/index.js';
import { SHOWS } from '../../src/render/rides/index.js';
import { movingOf } from '../../src/render/rides/form.js';
import { bakedShape } from './baked.mjs';
import { rider } from './riders.mjs';

const TAU = Math.PI * 2;

/**
 * The shape of a part: a live part's own, and for a picture the first of its pose, which the turn of the part then turns.
 */
export function shapeOf(models, part, size) {
  const model = models.get(part.model);
  if (part.live) return size === undefined ? model.shapes[part.frame]() : bakedShape(model, part.frame, size);
  const first = part.frame.replace(/\d+$/, '0');
  return model.frames[model.frames[first] ? first : part.frame]();
}

/** Shapes at a place: first rolled about the way they look, then pitched, then turned (`RidePart`). */
export function put(what, x, height, y, turn, pitch = 0, roll = 0) {
  const holder = group(what);
  holder.position.set(x, height, y);
  holder.rotation.set(pitch * TAU, turn * TAU, roll * TAU, 'YXZ');
  return holder;
}

/** A round in which all seats are taken, from tick 0, with the times of `movingOf`. */
export function fullRound(kind) {
  const { round, seats } = RIDES[kind];
  return { from: 0, to: 2 * seats + round, seats: Int16Array.from({ length: seats }, (_, i) => i) };
}

const ANIMALS = ['rabbit', 'duck', 'hedgehog', 'mouse', 'mole', 'penguin'];
/** The shape of the game's visitor for a posture of a stand-in. */
const SHAPE = { astride: 'straddle', sit: 'sit', walk: 'stand' };

/** Which posture a seat asks for; rides with other seats add theirs. */
export const POSTURES = { carousel: (seat) => (seat < 6 ? 'astride' : 'sit') };

/**
 * @param {string} kind
 * @param {number} [size] which baked size of the live parts (0 close by, 1 normal zoom, 2 far); without it the models
 * @param {boolean} [visitors] the visitors of the game as riders; without it plain figures of the seat's measures
 * @returns a function `at(t, how)` that gives the shapes of the ride at tick t of a full round
 */
export async function shapesOf(kind, size, visitors = false) {
  const models = await loadModels();
  const show = SHOWS[kind];
  const spec = RIDES[kind];
  const round = fullRound(kind);
  const [start, end] = movingOf(round);
  const posture = POSTURES[kind] ?? (() => 'sit');
  return {
    round,
    start,
    end,
    spec,
    show,
    models,
    /** The rider of seat `n` at tick t as shapes where they are, or null before they come and after they left. */
    body(n, t, calm = false) {
      if (t < round.from + 2 * n + 1 || t > round.to + n) return null;
      const [x, y, height, turn, walking] = show.rider(n, round, t, 0, calm);
      const way = walking ? 'walk' : posture(n);
      const figure = visitors ? models.get(ANIMALS[n % ANIMALS.length]).shapes[`${n % 3}.${SHAPE[way]}`]()
        : rider(n, way, (t * 0.5) / 0.34 + n * 0.3);
      return { figure: put(figure, x, height, y, turn), walking: !!walking, at: [x, y, height, turn] };
    },
    /** `riders`: false leaves them out. `calm`: the calm version. `alone`: between rounds, k = -1. `except`: a seat. */
    at(t, { riders = true, calm = false, alone = false, except = -1 } = {}) {
      const k = alone ? -1 : show.time(round, t);
      const model = models.get(kind);
      const all = [model.frames[show.still]()];
      for (const part of show.parts(k, 0, calm, t)) {
        all.push(put(shapeOf(models, part, size), part.x, part.height, part.y, part.turn, part.pitch, part.roll));
      }
      for (let n = 0; n < (riders ? spec.seats : 0); n++) {
        const who = n !== except && this.body(n, t, calm);
        if (who) all.push(who.figure);
      }
      return group(...all);
    },
  };
}
