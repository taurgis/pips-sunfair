/** @file The stand-in day. Package DY replaces it with a real planner. */
import { RIDES } from '../../shared/catalog/index.js';
import { xyOf } from '../../shared/iso.js';

const VISITORS = 10;
const GATE = [32.5, 57.5];
/** Ticks for one tile. */
const PACE = 4;
/** When somebody gets hungry, without a stall that opened before. */
const NOON = 400;
const ANIMALS = /** @type {const} */ (['rabbit', 'duck', 'hedgehog', 'penguin', 'mouse', 'mole']);

const middleOf = (tile) => {
  const [x, y] = xyOf(tile);
  return [x + 0.5, y + 0.5];
};
const length = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const there = (stay, t) => stay.opens <= t && (stay.until === undefined || stay.until > t);

/** The day of one visitor, leg after leg. Each leg looks only at what is there when it starts. */
function legsOf(n, input) {
  const legs = [];
  let t = 10 + n * 14;
  let here = [GATE[0] - 1 + (n % 3), GATE[1]];
  const add = (kind, ticks, to, more = {}) => {
    legs.push({ kind, from: t, to: t + ticks, ax: here[0], ay: here[1], bx: to[0], by: to[1], ...more });
    t += ticks;
    here = to;
  };
  const walk = (to, why) => add('walk', Math.max(1, Math.round(length(here, to) * PACE)), to, { why });
  for (let turn = 0; turn < 40; turn++) {
    if (t >= 1100) break;
    const open = input.rides.filter((ride) => there(ride, t));
    if (!open.length) {
      walk([30.5 + (n % 4), 42.5 + ((n + turn) % 5)], 'look');
      walk([GATE[0] - 1 + (n % 3), GATE[1] - 3], 'look');
      continue;
    }
    const ride = open[(n + turn) % open.length];
    const spec = RIDES[ride.kind];
    walk(middleOf(ride.gate), turn ? 'again' : 'new');
    const cycle = spec.round + 10;
    const round = Math.ceil((t + 1) / cycle) + (n >= spec.seats ? 1 : 0);
    add('queue', round * cycle - t, [ride.x + 0.3 + (n % 5) * 0.55, ride.y + spec.h - 0.5], { at: ride.id, place: n % spec.seats });
    add('ride', spec.round, [ride.x + spec.cx, ride.y + spec.cy], { at: ride.id, round, place: n % spec.seats });
    walk(middleOf(ride.out), 'look');
  }
  walk(GATE, 'home');
  return legs;
}

/** Where somebody is at tick t, or null before coming and after going home. */
function whereOn(legs, t, mood, out) {
  const leg = legs.find((other) => t >= other.from && t < other.to);
  if (!leg) return null;
  const moving = leg.kind === 'walk' || leg.kind === 'queue';
  const k = (t - leg.from) / (leg.to - leg.from);
  // In a queue the walk to the place takes a few ticks, then they stand.
  const share = moving ? Math.min(1, leg.kind === 'walk' ? k : (t - leg.from) / 8) : 1;
  out.x = leg.ax + (leg.bx - leg.ax) * share;
  out.y = leg.ay + (leg.by - leg.ay) * share;
  out.turn = Math.abs(leg.bx - leg.ax) > Math.abs(leg.by - leg.ay) ? (leg.bx > leg.ax ? 0 : 0.5) : (leg.by > leg.ay ? 0.25 : 0.75);
  out.far = length([leg.ax, leg.ay], [out.x, out.y]);
  out.doing = leg.kind;
  out.k = k;
  out.why = leg.why ?? null;
  out.mood = mood;
  out.ride = leg.kind === 'ride' ? leg.at : -1;
  out.seat = leg.kind === 'ride' ? leg.place : -1;
  out.round = leg.kind === 'ride' ? leg.round : -1;
  return out;
}

/**
 * @param {import('../../contracts.js').DayInput} input
 * @returns {import('../../contracts.js').DayPlan}
 */
export function createStubPlan(input) {
  const days = Array.from({ length: VISITORS }, (_, n) => legsOf(n, input));
  const fed = input.things.some((thing) => thing.kind === 'icecream' && there(thing, NOON));
  const troubles = [];
  const missed = days.map(() => []);
  if (!fed) {
    for (const n of [2, 3, 4]) {
      const at = whereOn(days[n], NOON + n * 6, null, /** @type {any} */ ({}));
      if (!at) continue;
      missed[n].push('hungry');
      troubles.push({ need: /** @type {const} */ ('hungry'), tick: NOON + n * 6, tile: Math.floor(at.y) * 64 + Math.floor(at.x), visitor: n });
    }
  }
  const moodAt = (n, t) => (troubles.some((trouble) => trouble.visitor === n && t >= trouble.tick) ? 'hungry' : null);

  const visitor = (n) => ({
    n, animal: ANIMALS[n % ANIMALS.length], look: n, party: n, missed: missed[n],
    legs: days[n].map(({ ax: _ax, ay: _ay, bx: _bx, by: _by, ...leg }) => leg),
  });

  return {
    input,
    count: VISITORS,
    visitor,
    friends: [],
    where: (n, t, out) => whereOn(days[n], t, moodAt(n, t), out),
    friendAt: () => null,
    rounds(id) {
      const rounds = new Map();
      days.forEach((legs, n) => {
        for (const leg of legs) {
          if (leg.kind !== 'ride' || leg.at !== id) continue;
          const spec = RIDES[input.rides.find((ride) => ride.id === id).kind];
          const round = rounds.get(leg.round) ?? { from: leg.from, to: leg.to, seats: new Int16Array(spec.seats).fill(-1) };
          round.seats[leg.place] = n;
          rounds.set(leg.round, round);
        }
      });
      return [...rounds.values()].sort((a, b) => a.from - b.from);
    },
    troubles,
    balloons(most) {
      if (!troubles.length || most < 1) return [];
      const [first] = troubles;
      const [x, y] = xyOf(first.tile);
      return [{
        need: first.need, x: x + 0.5, y: y + 0.5, count: troubles.length, first: first.tick, lead: first.tick - 30,
        visitors: troubles.map((trouble) => trouble.visitor),
      }];
    },
    litter: [],
    score() {
      const rode = days.map((legs) => legs.some((leg) => leg.kind === 'ride'));
      const happy = rode.filter((did, n) => did && !missed[n].length).length;
      const riders = rode.filter(Boolean).length;
      return { visitors: VISITORS, rode: riders, happy, hearts: riders + 2 * happy, wishes: [] };
    },
  };
}
