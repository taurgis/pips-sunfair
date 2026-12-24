/**
 * @file The squirrel. It sits in a tree beside a stop with a nut, jumps onto the roof over the train's driver while the
 * train stands, rides one round with its tail in the wind, and jumps back into its tree.
 */
import { readTrain, trainAt } from '../../core/train/index.js';
import { N } from '../../shared/iso.js';
import { TAU, createPartList, ease, onBody } from './place.js';
import { squirrelOf } from './when.js';

/**
 * Its seat on the kettle's grip over the driver: how far behind the middle of the engine and how high. Behind the top of
 * the grip, where the star hangs when the train is dressed for a feast (render/trains/numbers.js).
 */
const ROOF = { ahead: -0.5, high: 1.52 };
/** Where in the crown of each tree it sits: how high, and how far out towards the child. */
const BRANCH = { tree: [1.18, 0.6], tree2: [1.52, 0.6], stonepine: [1.86, 0.62], willow: [1.26, 0.64], spruce: [1.04, 0.54] };
/** Ticks of a jump, and of the calm climb. */
const JUMP = 1.6;
const CALM = 4;
/** It is in its tree this long before it jumps, and this long after. */
const BEFORE = 60;
const STAY = 40;
/** The lengths of its tail, root first. */
const LENGTH = 0.085;

const mod = (value, of) => ((value % of) + of) % of;

/** The tail: from the root behind it, each length with its own lean, in turns: 0 up, below 0 back, above 0 forward. */
function tail(parts, at, heading, root, leans) {
  let ahead = root.ahead;
  let up = root.up;
  for (let k = 0; k < leans.length; k++) {
    const part = onBody(parts, 'secret-squirrel-tail', k === leans.length - 1 ? 'tip' : 'e', at, heading, 0, ahead, up);
    part.pitch = leans[k];
    part.on = 0;
    ahead += Math.sin(leans[k] * TAU) * LENGTH;
    up += Math.cos(leans[k] * TAU) * LENGTH;
  }
}

/** Sitting up: the tail stands up behind and curls over, and flicks now and then. */
function sitting(parts, at, heading, seconds, calm) {
  const flick = !calm && seconds % 3.7 < 0.6 ? Math.sin(seconds * 30) * 0.035 : 0;
  onBody(parts, 'secret-squirrel', 'sit', at, heading, 0, 0, 0);
  const turn = !calm && seconds % 5 > 3.6 ? 0.09 : 0;
  onBody(parts, 'secret-squirrel-head', 'e', at, heading + turn, 0, 0.038, 0.186).on = 0;
  tail(parts, at, heading, { ahead: -0.07, up: 0.035 }, [-0.13 + flick, -0.02 + flick, 0.11 + flick * 2]);
}

/** Crouched on all fours, the tail streaming behind: on the roof of a moving train. */
function riding(parts, at, heading, seconds, calm) {
  const wave = (k) => (calm ? 0 : Math.sin(seconds * 17 - k * 1.6) * 0.035);
  onBody(parts, 'secret-squirrel', 'stand', at, heading, 0, 0, -0.012);
  onBody(parts, 'secret-squirrel-head', 'e', at, heading, 0, 0.11, 0.115).on = 0;
  tail(parts, at, heading, { ahead: -0.09, up: 0.075 }, [-0.21 + wave(0), -0.24 + wave(1), -0.2 + wave(2)]);
}

/** In the air from one place to the other, `p` from 0 to 1. */
function leaping(parts, from, to, p, high) {
  const at = { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p, height: from.height + (to.height - from.height) * p + high * 4 * p * (1 - p) };
  const heading = Math.atan2(to.x - from.x, to.y - from.y) / TAU;
  /* Nose up as it takes off, down as it lands. */
  const lean = -0.11 + 0.22 * p;
  const body = onBody(parts, 'secret-squirrel', p < 0.1 || p > 0.92 ? 'stand' : 'leap', at, heading, 0, 0, 0);
  body.pitch = lean;
  const head = onBody(parts, 'secret-squirrel-head', 'e', at, heading, 0, 0.125, 0.115 - lean * 0.5);
  head.pitch = lean;
  head.on = 0;
  tail(parts, at, heading, { ahead: -0.1, up: 0.08 + lean * 0.4 }, [-0.25 + lean, -0.23 + lean * 0.5, -0.18]);
}

/** @param {import('../../contracts.js').Painter} painter */
export function createSquirrel(painter) {
  const parts = createPartList();
  const train = {};
  let known = { park: null, plan: null, found: /** @type {ReturnType<typeof squirrelOf>} */ (null), rails: null, times: null };
  /** The lap of honour of a train that was just laid: it is not drawn where the day has it, so nobody rides along. */
  let lap = /** @type {{ id: number, seconds: number, until: number|null }|null} */ (null);

  function find(park, plan) {
    if (known.park === park && known.plan === plan) return known;
    const railways = (park.trains ?? []).filter((one) => plan.train?.(one.id)).map((one) => readTrain(one, park.paths));
    const byId = new Map(railways.map((rails) => [rails.id, rails]));
    const engine = (id, stop) => {
      const today = plan.train(id);
      const visit = today.visits.find((one) => one.stop === stop && one.from >= 300);
      const found = visit && trainAt(byId.get(id), today, Math.min(visit.from, today.to), {});
      return found ? found.parts[0] : { x: -99, y: -99 };
    };
    const found = squirrelOf(park, plan.input.day, railways, engine, (id) => plan.train(id));
    known = { park, plan, found, rails: found && byId.get(found.train), times: found && plan.train(found.train) };
    return known;
  }

  /** The roof over the driver at tick t. */
  function roof(t) {
    const now = trainAt(known.rails, known.times, t, train);
    if (!now) return null;
    const engine = now.parts[0];
    return {
      x: engine.x + engine.dx * ROOF.ahead, y: engine.y + engine.dy * ROOF.ahead, height: ROOF.high,
      heading: Math.atan2(engine.dx, engine.dy) / TAU, moving: now.speed > 0.15,
    };
  }

  return {
    /** Train `id` goes on a lap of at most `seconds`. */
    lap(id, seconds) {
      lap = seconds ? { id, seconds, until: null } : null;
    },
    /** @returns {boolean} whether it is there */
    put(park, plan, t, seconds, calm, how) {
      const { found } = find(park, plan);
      if (!found) return false;
      const jump = calm ? CALM : JUMP;
      const { tree, on, off } = found;
      if (t < on - BEFORE || t > off + jump + STAY) return false;
      if (lap) {
        lap.until ??= seconds + lap.seconds;
        if (seconds >= lap.until) lap = null;
      }
      const [high, out] = BRANCH[tree.kind];
      const branch = { x: (tree.tile % N) + 0.5 + out, y: Math.floor(tree.tile / N) + 0.5 + out, height: high };
      const rise = calm ? 0.12 : 0.4;
      if (t < on || t >= off + jump || lap?.id === found.train) {
        /* It looks at the platform from its branch. */
        parts.start(branch.x, branch.y);
        sitting(parts, branch, 0.125 + (mod(Math.floor(seconds / 6), 2) ? 0.12 : -0.08), seconds, calm);
      } else if (t < on + jump) {
        const to = roof(on + jump);
        if (!to) return false;
        parts.start(to.x, to.y);
        leaping(parts, branch, to, (t - on) / jump, rise);
      } else if (t < off) {
        const seat = roof(t);
        if (!seat) return false;
        parts.start(seat.x, seat.y);
        if (seat.moving) riding(parts, seat, seat.heading, seconds, calm);
        else sitting(parts, seat, seat.heading + 0.125 * ease((t - on - jump) / 2), seconds, calm);
      } else {
        const from = roof(off);
        if (!from) return false;
        parts.start(from.x, from.y);
        leaping(parts, from, branch, (t - off) / jump, rise);
      }
      painter.live?.(parts.x, parts.y, how, 0, parts.list, parts.count);
      return true;
    },
  };
}
