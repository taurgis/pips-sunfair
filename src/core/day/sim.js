/**
 * @file The day being worked out: everything that is there, and what is to be decided, in order of time.
 * `run(most)` takes that many decisions, so that it can be done in small steps.
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N } from '../../shared/iso.js';
import { worldOf } from '../world/index.js';
import { CHANGES, DECIDES, EARLY, LAST, STROLL, T } from './constants.js';
import { createAround, rainOf } from './around.js';
import { xOf, yOf } from './cells.js';
import { createChecks } from './checks.js';
import { createFields } from './fields.js';
import { createGround } from './ground.js';
import { createHeap } from './heap.js';
import { createLanes } from './lanes.js';
import { createWalker } from './walk.js';
import { begin, key, newBody } from './trail.js';
import { booklet, createCrowd } from './who.js';
import { closeRide, createRide, visible } from './rides.js';
import { closeStall, createBenchRun, createStallRun } from './serve.js';
import { decide, think } from './visit.js';

/** @param {import('../../contracts.js').DayInput} input */
export function createSim(input) {
  const world = worldOf(input.island);
  const ground = createGround(input, world);
  const lanes = createLanes();
  const heap = createHeap();
  const gates = world.gates.flatMap((tile) => [0, 1, 2, 3].map((q) => tile * 4 + q));
  const sim = {
    input, world, ground, lanes,
    walker: createWalker(lanes),
    fields: createFields(ground),
    rain: rainOf(input),
    around: createAround(input, world),
    rides: [], stalls: [], benches: [], visitors: [], friends: [], troubles: [], litter: [],
    now: 0,
    push(t, rank, n, run) {
      if (t < LAST) heap.push({ t: Math.max(t, sim.now), rank, n, run });
    },
    gate: (n) => gates[n % gates.length],
    homeField: (t) => sim.fields('home', gates, t),
    decide: (v, t) => decide(sim, v, t),
    think: (v, t) => think(sim, v, t),
  };
  const checks = createChecks(sim);
  sim.served = checks.served;
  sim.joined = checks.joined;
  sim.without = checks.without;

  const stays = [];
  input.rides.forEach((ride) => {
    const spec = RIDES[ride.kind];
    if (!spec) return;
    const run = createRide(sim, ride, spec, sim.rides.length);
    sim.rides.push(run);
    stays.push({ run, x: ride.x, y: ride.y, w: spec.w, h: spec.h, close: closeRide });
  });
  input.things.forEach((thing) => {
    const spec = THINGS[thing.kind];
    if (spec?.serves) {
      const run = createStallRun(sim, thing, spec, sim.stalls.length);
      sim.stalls.push(run);
      stays.push({ run, x: thing.tile % N, y: Math.floor(thing.tile / N), w: 1, h: 2, close: closeStall });
    } else if (thing.kind === 'bench') {
      sim.benches.push(createBenchRun(sim, thing, sim.benches.length));
    }
  });
  /** What goes is closed at its moment; what comes onto the same ground waits until that is empty. */
  stays.forEach((old, n) => {
    if (old.run.until >= T) return;
    sim.push(old.run.until, CHANGES, n, (t) => old.close(sim, old.run, t));
    for (const next of stays) {
      const over = next.x < old.x + old.w && old.x < next.x + next.w && next.y < old.y + old.h && old.y < next.y + next.h;
      if (next !== old && over && next.run.opens >= old.run.until) next.run.after.push(old.run);
    }
  });

  createCrowd(input).forEach((person) => person && sim.visitors.push(visitor(sim, checks, person)));
  gatherEarly(sim);

  sim.run = (most) => {
    for (let i = 0; i < most && heap.size; i++) {
      const event = heap.pop();
      sim.now = event.t;
      event.run(event.t);
    }
    return !heap.size;
  };
  return sim;
}

function visitor(sim, checks, person) {
  const v = {
    ...person,
    body: newBody(),
    moods: [],
    open: {},
    wish: {},
    missed: [],
    rode: new Set(),
    book: [],
    last: -1,
    sat: -1,
    seq: 0,
    place: null,
    goal: null,
    arrival: 0,
    undo: null,
    came: false,
    gone: false,
    gladFrom: (t) => v.moods.push([t, t + 8, 'glad']),
    enter(t) {
      v.came = true;
      v.from = Math.min(v.from, t);
      v.book = booklet(v, sim.rides.filter((run) => visible(run, t)), sim.input.day);
      checks.came(v);
    },
  };
  return v;
}

/**
 * Where the first ten stand before the park opens: beside the way in, never on it. Each spot is half a tile
 * from the quarter where they step onto the path.
 */
function waitingSpots(sim) {
  const { gates } = sim.world;
  const used = new Set();
  for (const stay of sim.input.things) used.add(stay.tile).add(stay.front ?? -1);
  for (const ride of sim.input.rides) {
    const spec = RIDES[ride.kind];
    for (let v = 0; v < (spec?.h ?? 0); v++) for (let u = 0; u < spec.w; u++) used.add((ride.y + v) * N + ride.x + u);
  }
  const spots = [];
  const sides = [[gates[0], -1, 3, 0], [gates[gates.length - 1], 1, 2, 1]];
  for (let row = 0; row < 8 && spots.length < EARLY; row++) {
    for (const [gate, away, north, south] of sides) {
      const path = gate - row * N;
      const beside = path + away;
      if (!sim.ground.open(path, 0) || sim.ground.open(beside, 0) || used.has(beside)) continue;
      for (const q of [south, north]) {
        const cell = path * 4 + q;
        if (spots.length < EARLY) spots.push({ cell, at: [xOf(cell) + away * 0.5, yOf(cell)] });
      }
    }
  }
  return spots;
}

/** The first ten stand beside the way in, before the park opens; the others come in through the gate. */
function gatherEarly(sim) {
  const spots = waitingSpots(sim);
  sim.visitors.forEach((v) => {
    const spot = spots[v.n];
    if (!spot) {
      sim.push(v.from, DECIDES, v.n, (t) => appear(sim, v, t, 0));
      return;
    }
    v.place = { cell: spot.cell, points: [spot.at, [xOf(spot.cell), yOf(spot.cell)]] };
    const leg = begin(v.body, 'wait', 0);
    key(leg, 0, spot.at[0], spot.at[1]);
    v.from = 0;
    sim.push(1, DECIDES, v.n, () => {
      v.enter(0);
      sim.push(2 + v.n * 3, DECIDES, v.n, (t) => think(sim, v, t));
    });
  });
}

/** Somebody comes in: from outside the gate, when there is something to do and a way to it. */
function appear(sim, v, t, tries) {
  if (t >= v.until - STROLL * 4 || t >= T) return;
  if (!sim.rides.some((run) => visible(run, t))) {
    sim.push(t + STROLL, DECIDES, v.n, (now) => appear(sim, v, now, tries));
    return;
  }
  if (!v.came) v.enter(t);
  v.place = { cell: sim.gate(v.n + tries), points: null, outside: true };
  if (!decide(sim, v, t)) {
    v.place = null;
    sim.push(t + 3, DECIDES, v.n, (now) => appear(sim, v, now, tries + 1));
  }
}
