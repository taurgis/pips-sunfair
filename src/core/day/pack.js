/**
 * @file A worked-out day in typed arrays, so that it goes from the worker to the page without copying.
 * Every body, visitors first and then friends, has its legs one after the other; a leg has its keys
 * (off the path), its quarters (on it) and its moves up in a line.
 */
import { ANIMALS } from '../../shared/animals.js';
import { LAST } from './constants.js';
import { xOf, yOf } from './cells.js';
import { reallyThere } from './changes.js';
import { BODY, KEY, KINDS, LEG, MOODS, WHYS } from './words.js';

/** How much room everything takes. */
function measure(bodies) {
  const size = { legs: 0, keys: 0, cells: 0, steps: 0, moods: 0 };
  for (const { body, moods } of bodies) {
    size.legs += body.legs.length;
    size.moods += moods?.length ?? 0;
    for (const leg of body.legs) {
      size.keys += leg.keys.length / 3;
      size.cells += leg.cells?.length ?? 0;
      size.steps += leg.steps?.length ?? 0;
    }
  }
  return size;
}

function createStore(bodies) {
  const size = measure(bodies);
  return {
    table: new Int32Array(bodies.length * BODY),
    legs: new Int32Array(size.legs * LEG),
    keys: new Float32Array(size.keys * KEY),
    cells: new Uint16Array(size.cells),
    walked: new Uint16Array(size.cells),
    steps: new Int32Array(size.steps * 2),
    moods: new Int32Array(size.moods * 3),
    at: { leg: 0, key: 0, cell: 0, step: 0, mood: 0 },
  };
}

/** The keys of a leg, with the ground covered; then, on a path, the quarters with the quarter tiles walked. */
function putLeg(store, leg) {
  const { at, keys, cells, walked } = store;
  const row = at.leg * LEG;
  const table = store.legs;
  table[row] = KINDS.indexOf(leg.kind);
  table[row + 1] = leg.from;
  table[row + 2] = leg.to;
  table[row + 3] = leg.why ? WHYS.indexOf(leg.why) : -1;
  table[row + 4] = leg.at ?? -1;
  table[row + 5] = leg.round ?? -1;
  table[row + 6] = leg.place ?? -1;
  table[row + 7] = at.key;
  table[row + 8] = leg.keys.length / 3;
  table[row + 9] = at.cell;
  table[row + 10] = leg.cells?.length ?? 0;
  table[row + 11] = at.step;
  table[row + 12] = leg.steps?.length ?? 0;
  table[row + 13] = leg.cellsAt ?? 0;
  let far = 0;
  let x = leg.keys[1];
  let y = leg.keys[2];
  for (let i = 0; i < leg.keys.length; i += 3) {
    const dx = leg.keys[i + 1] - x;
    const dy = leg.keys[i + 2] - y;
    far += Math.sqrt(dx * dx + dy * dy);
    x += dx;
    y += dy;
    keys[at.key * KEY] = leg.keys[i];
    keys[at.key * KEY + 1] = x;
    keys[at.key * KEY + 2] = y;
    keys[at.key * KEY + 3] = far;
    at.key++;
  }
  if (leg.cells) {
    const path = leg.cellsAt - leg.from;
    let quarters = path > 0 ? Math.round(far * 2) : 0;
    for (let i = 0; i < leg.cells.length; i++) {
      const c = leg.cells[i];
      if (i > path) {
        const dx = xOf(c) - xOf(leg.cells[i - 1]);
        const dy = yOf(c) - yOf(leg.cells[i - 1]);
        if (dx || dy) quarters++;
      }
      cells[at.cell] = c;
      walked[at.cell] = quarters;
      at.cell++;
    }
  }
  for (const [tick, place] of leg.steps ?? []) {
    store.steps[at.step * 2] = tick;
    store.steps[at.step * 2 + 1] = place;
    at.step++;
  }
  at.leg++;
}

function putBody(store, n, who) {
  const row = n * BODY;
  const { table, at } = store;
  const legs = who.body.legs;
  table[row] = ANIMALS.indexOf(who.animal);
  table[row + 1] = who.look ?? 0;
  table[row + 2] = who.party ?? n;
  table[row + 3] = who.umbrella ? 1 : 0;
  table[row + 4] = at.leg;
  table[row + 5] = legs.length;
  table[row + 6] = at.mood;
  table[row + 7] = who.moods?.length ?? 0;
  table[row + 8] = (who.missed ?? []).reduce((mask, need) => mask | (1 << MOODS.indexOf(need)), 0);
  if (legs.length && !who.gone) legs[legs.length - 1].to = LAST;
  for (const leg of legs) putLeg(store, leg);
  for (const [from, to, mood] of who.moods ?? []) {
    store.moods[at.mood * 3] = from;
    store.moods[at.mood * 3 + 1] = to;
    store.moods[at.mood * 3 + 2] = MOODS.indexOf(mood);
    at.mood++;
  }
}

/** Gives a packer: `step(most)` packs that many bodies and is true when all are in; then `result`. */
export function createPacker(sim) {
  /* Visitors, then friends, then Pip, then who passes by (passers.js). */
  const bodies = sim.visitors.concat(sim.friends, sim.pip, sim.passers);
  let store = null;
  let n = 0;
  return {
    step(most) {
      /* Making room is a step of its own. */
      if (!store) {
        store = createStore(bodies);
        return false;
      }
      for (let i = 0; i < most && n < bodies.length; i++, n++) putBody(store, n, bodies[n]);
      return n >= bodies.length;
    },
    result() {
      const { at: _, ...arrays } = store;
      /* Inside the day a visitor has a number of their own; in the plan they are known by their place in the list. */
      const place = new Map(sim.visitors.map((v, i) => [v.n, i]));
      const guests = sim.visitors.flatMap((v, i) => (v.guest ? [[i, v.guest]] : []));
      return {
        input: sim.input,
        count: sim.visitors.length,
        friends: sim.friends.map((friend) => friend.at),
        books: sim.visitors.map((v) => v.book),
        passers: sim.passers.map((passer) => passer.at),
        rain: sim.rain,
        ...reallyThere(sim),
        ...(sim.trains.length ? { trains: sim.trains.flatMap((run) => (run.day ? [[run.id, run.day]] : [])) } : {}),
        rounds: sim.rides.flatMap((run) => run.rounds.map((round) => ({ ride: run.id, ...round, seats: round.seats.map((who) => place.get(who) ?? -1) }))),
        troubles: sim.troubles.map((one) => ({ ...one, visitor: place.get(one.visitor) })).sort((a, b) => a.tick - b.tick || a.visitor - b.visitor),
        litter: sim.litter.slice().sort((a, b) => a.tick - b.tick || a.x - b.x || a.y - b.y),
        visitors: sim.visitors.filter((v) => v.came).length,
        rode: sim.visitors.flatMap((v, i) => (v.rode.size ? [i] : [])),
        ...(guests.length ? { guests } : {}),
        ...arrays,
      };
    },
  };
}

/** The buffers that may be handed over instead of copied. */
export const buffers = (packed) => ['table', 'legs', 'keys', 'cells', 'walked', 'steps', 'moods'].map((name) => packed[name].buffer);
