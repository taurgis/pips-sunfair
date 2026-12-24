/**
 * @file The day being worked out: everything that is there, and what is to be decided, in order of time.
 * `run(most)` takes that many decisions, so that it can be done in small steps.
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N } from '../../shared/iso.js';
import { PIP_HOME, worldOf } from '../world/index.js';
import { CHANGES, DECIDES, EARLY, LAST, MOST, T } from './constants.js';
import { STROLL } from './rules.js';
import { createAround, rainOf } from './around.js';
import { xOf, yOf } from './cells.js';
import { createChecks } from './checks.js';
import { createFields, goalOf } from './fields.js';
import { createGround } from './ground.js';
import { createHeap } from './heap.js';
import { createLanes, createSides } from './lanes.js';
import { createWalker } from './walk.js';
import { begin, key, newBody } from './trail.js';
import { booklet, createCrowd } from './who.js';
import { greet, guestPeople, keepsSeat } from './guests.js';
import { closeRide, createRide, visible } from './rides.js';
import { closeBench, closeStall, createBenchRun, createStallRun } from './serve.js';
import { keepOff, reroute, turnAway } from './changes.js';
import { createPip, pipCell } from './pip.js';
import { createTrains } from './trains.js';
import { createPassers } from './passers.js';
import { tilesOf } from '../train/way.js';
import { decide, detour, think, turn } from './visit.js';
import { createCalls } from './calls.js';
import { createSweepers } from './sweep.js';

/**
 * Sets a day up in a few pieces: it hands back control at each `yield`, so that no step is long on an old
 * tablet. Gives the day when it is done.
 * @param {import('../../contracts.js').DayInput} input
 */
export function* buildSim(input) {
  const world = worldOf(input.island);
  const ground = createGround(input, world);
  const lanes = createLanes();
  const heap = createHeap();
  const gates = world.gates.flatMap((tile) => [0, 1, 2, 3].map((q) => tile * 4 + q));
  const home = goalOf(gates);
  const sim = {
    input, world, ground, lanes,
    walker: createWalker(lanes, createSides()),
    fields: createFields(ground),
    rain: rainOf(input),
    around: createAround(input, world),
    rides: [], stalls: [], benches: [], bins: [], props: [], trains: [], visitors: [], friends: [], troubles: [], litter: [],
    now: 0,
    push(t, rank, n, run) {
      if (t < LAST) heap.push({ t: Math.max(t, sim.now), rank, n, run });
    },
    gate: (n) => gates[n % gates.length],
    homeField: (t) => sim.fields(home, t),
    decide: (v, t) => decide(sim, v, t),
    turn: (v, t, same) => turn(sim, v, t, same),
    detour: (v, t) => detour(sim, v, t),
    think: (v, t) => think(sim, v, t),
  };
  const checks = createChecks(sim);
  sim.served = checks.served;
  sim.joined = checks.joined;
  sim.without = checks.without;
  sim.idled = checks.idled;
  yield;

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
      const run = createBenchRun(sim, thing, sim.benches.length);
      sim.benches.push(run);
      stays.push({ run, x: thing.tile % N, y: Math.floor(thing.tile / N), w: 1, h: 1, close: closeBench });
    } else if (thing.kind === 'bin') {
      /* Only Pip stands at one, on the side of the path. */
      const run = createBenchRun(sim, thing, sim.bins.length);
      sim.bins.push(run);
      stays.push({ run, x: thing.tile % N, y: Math.floor(thing.tile / N), w: 1, h: 1, close: closeBench });
    } else if (spec) {
      /* Nobody is ever in it, so it is gone when it goes; but it too waits for what was there before. */
      const run = { id: thing.id, opens: thing.opens, until: thing.until ?? T, after: [], clearAt: thing.until ?? T };
      sim.props.push(run);
      stays.push({ run, x: thing.tile % N, y: Math.floor(thing.tile / N), w: 1, h: 1, close: () => {} });
    }
  });
  /** What goes is closed at its moment; what comes onto the same ground waits until that is empty. */
  stays.forEach((old, n) => {
    if (old.run.until >= T) return;
    sim.push(old.run.until, CHANGES, n, (t) => {
      old.close(sim, old.run, t);
      keepOff(sim, old, n, t);
      turnAway(sim, old.run, t);
    });
    for (const next of stays) {
      const over = next.x < old.x + old.w && old.x < next.x + next.w && next.y < old.y + old.h && old.y < next.y + next.h;
      if (next !== old && over && next.run.opens >= old.run.until) next.run.after.push(old.run);
    }
  });

  yield;
  createTrains(sim, stays);
  createPassers(sim);
  for (const [tile, until] of ground.removals()) sim.push(until, CHANGES, stays.length + tile, (t) => reroute(sim, tile, t));

  createCalls(sim);
  createSweepers(sim, checks.needs);
  createCrowd(input).forEach((person) => person && sim.visitors.push(visitor(sim, checks, person)));
  /* The guests stand first in the list: how many others come can change during the day, and their places may not. */
  sim.visitors.unshift(...guestPeople(input).map((person) => visitor(sim, checks, person)));
  sim.keeps = (v, run, now) => keepsSeat(sim, v, run, now);
  yield;
  gatherEarly(sim);
  yield;
  sim.pip = createPip(sim);

  /* The ways to everything, a few at a time: the first one who looks round would work them all out at once. */
  const goals = [...sim.rides, ...sim.stalls, ...[...sim.benches, ...sim.bins].flatMap((run) => run.seats)].map((run) => run.goal);
  /** True when all are there. */
  sim.warm = (most) => {
    for (let i = 0; i < most && goals.length; i++) sim.fields(goals.pop(), 0);
    return !goals.length;
  };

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
    idle: 0,
    seq: 0,
    place: null,
    goal: null,
    arrival: 0,
    undo: null,
    came: false,
    gone: false,
    gladFrom: (t) => v.moods.push([t, t + 8, 'glad']),
    /** What they have in mind for the day, from what is there when they come. */
    takeBook(t) {
      v.from = Math.min(v.from, t);
      v.book = booklet(v, sim.rides.filter((run) => visible(run, t)));
    },
    /** They are in the park. */
    enter() {
      v.came = true;
      checks.came(v);
    },
  };
  return v;
}

/**
 * Where the first ten stand before the park opens: beside the way in, never on it. Each spot is half a tile
 * from the quarter where they step onto the path.
 */
function waitingSpots(sim, wanted) {
  const { gates } = sim.world;
  const used = new Set();
  /* Only what stands in the morning: what comes later may not move anybody who waited before. */
  const early = (stay) => stay.opens === 0;
  for (const stay of sim.input.things.filter(early)) used.add(stay.tile).add(stay.front ?? -1);
  for (const train of (sim.input.trains ?? []).filter(early)) for (const tile of Object.values(tilesOf(train)).flat()) used.add(tile);
  for (const ride of sim.input.rides.filter(early)) {
    const spec = RIDES[ride.kind];
    for (let v = 0; v < (spec?.h ?? 0); v++) for (let u = 0; u < spec.w; u++) used.add((ride.y + v) * N + ride.x + u);
  }
  const spots = [];
  const pips = pipCell(sim.input);
  const sides = [[gates[0], -1, 3, 0], [gates[gates.length - 1], 1, 2, 1]];
  for (let row = 0; row < 8 && spots.length < wanted; row++) {
    for (const [gate, away, north, south] of sides) {
      const path = gate - row * N;
      const beside = path + away;
      if (!sim.ground.open(path, 0) || sim.ground.open(beside, 0) || used.has(beside) || beside === PIP_HOME) continue;
      for (const q of [south, north]) {
        const cell = path * 4 + q;
        const at = [xOf(cell) + away * 0.5, yOf(cell)];
        if (spots.length < wanted && cell !== pips && sim.around.clear(at[0], at[1])) spots.push({ cell, at });
      }
    }
  }
  return spots;
}

/** The first ten and the regular guests stand beside the way in before the park opens; the others come in through the gate. */
function gatherEarly(sim) {
  const spots = waitingSpots(sim, sim.input.guests.length ? EARLY * 3 : EARLY);
  /* The guests wait after the first ten, on the side of the way in where the arch does not hide them. */
  const east = spots.slice(EARLY).filter((one) => one.at[0] > (sim.world.gates[0] % N) + 1);
  sim.visitors.forEach((v) => {
    const spot = v.guest ? east[v.n - MOST] : v.n < EARLY ? spots[v.n] : null;
    if (!spot) {
      sim.push(v.from, DECIDES, v.n, (t) => appear(sim, v, t, 0));
      return;
    }
    v.place = { cell: spot.cell, points: [spot.at, [xOf(spot.cell), yOf(spot.cell)]] };
    const leg = begin(v.body, 'wait', 0);
    key(leg, 0, spot.at[0], spot.at[1]);
    v.from = 0;
    sim.push(1, DECIDES, v.n, () => {
      v.takeBook(0);
      v.enter();
      if (v.guest) sim.push(v.n - MOST + 4, DECIDES, v.n, (t) => greet(sim, v, t));
      else sim.push(2 + v.n * 3, DECIDES, v.n, (t) => think(sim, v, t));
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
  v.takeBook(t);
  v.place = { cell: sim.gate(v.n + tries), points: null, outside: true };
  if (decide(sim, v, t)) v.enter();
  else {
    v.place = null;
    sim.push(t + 3, DECIDES, v.n, (now) => appear(sim, v, now, tries + 1));
  }
}
