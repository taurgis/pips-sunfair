/**
 * @file The trains of a day (docs/rides/park-train.md). The timetable is known before anybody walks over a
 * crossing, and its tiles are taken for the train like for somebody who stands there. Who takes the train has
 * their seat before they set off, stays seated until the way out is free, and nobody trades places in a door.
 */
import { N } from '../../shared/iso.js';
import { AFTER, BEFORE, SEATS } from '../train/constants.js';
import { boardTicks, boarding, createPlatforms, frameOf, leaving, LANE } from '../train/platform.js';
import { passes, readTrain, swingOf, tilesOf, timetable } from '../train/index.js';
import { ARRIVALS, CHANGES, DECIDES, LAST, LONG, SIGHT, T } from './constants.js';
import { xOf, yOf } from './cells.js';
import { turnAway } from './changes.js';
import { createLanes } from './lanes.js';
import { createFields, goalOf } from './fields.js';
import { rnd } from './rnd.js';
import { begin, key } from './trail.js';
import { posAt } from './move.js';

/** Who has to cross later than this after a train comes looks for another way, so that it does not wait long. */
const SOON = 60;
/** Who would think of food or a toilet more than so many ticks before they are off does not take a train. */
const PECKISH = 20;
/** So many ticks are a long ride, and a short one. */
const ROUND = 180;
const HALF = 90;
/** Nobody sets out to be on a train after this, so that there is time to get off. */
const LATEST = T - 120;
/** The share who take a train they have not taken: of the shy ones, and of the others. */
const SHY = 0.6;
const SOME = 0.25;

/** The quarter of a tile that is nearest to a point. */
function quarterAt(tile, [x, y]) {
  let best = 0;
  let far = Infinity;
  for (let q = 0; q < 4; q++) {
    const d = Math.abs(xOf(tile * 4 + q) - x) + Math.abs(yOf(tile * 4 + q) - y);
    if (d < far) {
      far = d;
      best = tile * 4 + q;
    }
  }
  return best;
}

/** Is somebody on one of these tiles? Who has left a ride is still some steps in its yard. */
function somebodyOn(sim, tiles, t) {
  const at = { x: 0, y: 0 };
  return tiles.size > 0 && [...sim.visitors, ...sim.friends].some(({ body }) => {
    if (!body.legs.length) return false;
    posAt(body, t, at);
    return tiles.has(Math.floor(at.y) * N + Math.floor(at.x));
  });
}

/** What goes is waited for, and what comes where a train was waits for the train. */
function waits(sim, run, stays) {
  const covered = new Set(Object.values(tilesOf(run.train)).flat());
  const meets = (stay) => {
    for (let v = stay.y; v < stay.y + stay.h; v++) for (let u = stay.x; u < stay.x + stay.w; u++) if (covered.has(v * N + u)) return true;
    return false;
  };
  for (const stay of stays) {
    if (!meets(stay)) continue;
    if (stay.run.until <= run.opens) {
      run.after.push(stay.run);
      for (let v = stay.y; v < stay.y + stay.h; v++) for (let u = stay.x; u < stay.x + stay.w; u++) if (covered.has(v * N + u)) run.left.add(v * N + u);
    }
    else if (run.until <= stay.run.opens) stay.run.after.push(run);
  }
  for (const old of sim.trains) {
    if (old.until <= run.opens && Object.values(tilesOf(old.train)).flat().some((tile) => covered.has(tile))) run.after.push(old);
  }
}

/** @param {any} sim @param {any[]} stays what stands on the ground, as sim.js keeps it */
export function createTrains(sim, stays) {
  sim.platforms = createPlatforms();
  const paths = new Set(sim.input.paths.map(([tile]) => tile));
  sim.pathTiles = { has: (tile) => paths.has(tile) || Boolean(sim.world.road[tile]) };
  const list = [...(sim.input.trains ?? [])].sort((a, b) => a.opens - b.opens || a.id - b.id);
  if (list.length) {
    sim.shut = createLanes();
    sim.walker.crossings(sim.shut.taken);
  }
  for (const train of list) {
    const run = {
      train, index: sim.trains.length, id: train.id, opens: train.opens, until: train.until ?? T,
      after: [],
      /** Tiles of the rails where something stood that goes first. */
      left: new Set(),
      clearAt: Infinity, day: null, rails: null, stops: [],
      /** Bits of the seats that are spoken for, from each visit to the next. */
      used: null,
      /** Everybody who has a seat, until they are off. */
      tickets: new Set(),
      /** The quarters and ticks that the crossings took, to give back. */
      taken: [], lastOut: 0,
      /** Tiles of this train on which a path comes while it is still there. */
      held: [],
    };
    waits(sim, run, stays);
    sim.trains.push(run);
    sim.push(run.opens, CHANGES, run.index, (t) => open(sim, run, t));
    if (run.until < T) {
      sim.push(run.until, CHANGES, run.index, (t) => {
        hold(sim, run, t);
        turnAway(sim, run, t);
        finish(sim, run, t);
      });
    }
  }
}

/**
 * A train that is taken away still drives, with people on its platforms. A path that is laid from now on over its
 * rails or platforms is none until it has gone.
 */
function hold(sim, run, t) {
  const tiles = Object.values(tilesOf(run.train)).flat();
  run.held = [...new Set(tiles)].filter((tile) => !sim.ground.open(tile, t - 1) && sim.ground.comes(tile, t));
  sim.ground.cover(run.held);
}

/* ---------------------------------------------------------------- the crossings */

/** Takes the free ticks of these quarters from `a` to `b` and notes them in `list`. */
function close(sim, cells, a, b, list) {
  for (const c of cells) {
    for (let t = Math.max(0, a); t <= Math.min(LAST - 1, b); t++) {
      if (sim.lanes.taken(c, t)) continue;
      sim.lanes.set(c, t);
      sim.shut.set(c, t);
      list.push(c, t);
    }
  }
}

const reopen = (sim, list, from) => {
  for (let i = 0; i < list.length; i += 2) {
    if (list[i + 1] < from) continue;
    sim.lanes.clear(list[i], list[i + 1]);
    sim.shut.clear(list[i], list[i + 1]);
  }
};

/** The last tick from `t` on at which somebody has one of these quarters, or `t`. */
function lastOn(sim, cells, t) {
  let last = t;
  for (const c of cells) {
    for (let u = LAST - 1; u > last; u--) {
      if (sim.lanes.taken(c, u)) last = u;
    }
  }
  return last;
}

/** Who would cross much later chooses another way to the same goal, round the crossings, when there is one. */
function detour(sim, cells, t) {
  const tiles = new Set(cells.map((c) => c >> 2));
  const round = createFields({ era: sim.ground.era, open: (tile, u) => !tiles.has(tile) && sim.ground.open(tile, u) });
  /* A goal keeps its last field, so the way round has goals of its own. */
  const goals = new Map();
  const { fields } = sim;
  sim.fields = (goal, u) => {
    if (!goals.has(goal)) goals.set(goal, goalOf(goal.cells));
    return round(goals.get(goal), u);
  };
  for (const v of sim.visitors) {
    const leg = v.body.legs[v.body.legs.length - 1];
    if (!v.came || v.gone || v.place || leg.kind !== 'walk' || t >= leg.to) continue;
    // Who still steps onto the path chooses from there.
    if (leg.cells.subarray(Math.max(0, t + SOON - leg.from)).some((c) => tiles.has(c >> 2))) sim.detour(v, Math.max(t, leg.cellsAt));
  }
  sim.fields = fields;
}

/** The train is there from tick t: its timetable, its crossings and its visits. */
function open(sim, run, t) {
  if (t >= run.until) return;
  if (!run.after.every((old) => old.clearAt <= t) || somebodyOn(sim, run.left, t)) {
    sim.push(t + 1, CHANGES, run.index, (now) => open(sim, run, now));
    return;
  }
  const rails = readTrain(run.train, sim.pathTiles);
  /* Each tile on its own: so a path that is laid beside a crossing later changes nothing about this one before. */
  const crossings = rails.crossings.flatMap((each) => each.tiles.map((tile, k) => ({
    crossing: { ...each, from: each.from + k, to: each.from + k + 1, tiles: [tile] },
    cells: [0, 1, 2, 3].map((q) => tile * 4 + q),
  })));
  if (t > 0) detour(sim, crossings.flatMap((each) => each.cells), t);
  /* Beside a bend the cars reach a quarter here and there: those close too, but nobody has to go round them. */
  crossings.push(...swingOf(rails).map(({ cell, from, to }) => ({ crossing: { from, to, tiles: [cell >> 2], dir: 0 }, cells: [cell] })));
  const cells = crossings.flatMap((each) => each.cells);
  const ready = t > 0 ? lastOn(sim, cells, t) + 1 + BEFORE : t;
  run.rails = rails;
  run.day = timetable(rails, t, T, ready);
  run.used = new Uint16Array(run.day.visits.length);
  run.stops = rails.stops.map((stop) => {
    const frame = frameOf(stop);
    const enter = quarterAt(stop.gate, frame.at(frame.edge, 1));
    const leave = quarterAt(stop.gate, frame.at(frame.edge, LANE));
    return { frame, gate: stop.gate, enter, leave, goal: goalOf([enter]) };
  });
  for (const { crossing, cells: own } of crossings) {
    for (const [a, b] of passes(rails, run.day, crossing)) close(sim, own, Math.max(t, Math.floor(a - BEFORE)), Math.ceil(b + AFTER), run.taken);
  }
  run.day.visits.forEach((visit, j) => {
    if (j) sim.push(visit.from, ARRIVALS, run.index, () => arriving(sim, run, j));
  });
}

/** A train that was taken away goes when the last one is off; what its crossings took comes free. */
function finish(sim, run, t) {
  if (run.until >= T || t < run.until || run.tickets.size || run.clearAt < Infinity) return;
  const to = Math.max(t, run.lastOut);
  run.clearAt = to;
  sim.ground.free(run.held, Math.ceil(to + AFTER));
  if (!run.day) return;
  run.day.to = to;
  reopen(sim, run.taken, Math.ceil(to + AFTER));
}

/* ---------------------------------------------------------------- getting on */

/**
 * A seat and the way to it for somebody who gets to the gate of stop `a` at tick `arrival` and goes to stop `b`,
 * or null. The seat is theirs one stop further than they go, in case they can not get off.
 */
function seatFor(sim, run, v, a, b, arrival) {
  const { visits } = run.day;
  const stop = run.stops[a];
  const from = /** @type {[number, number]} */ ([xOf(stop.enter), yOf(stop.enter)]);
  let j = 0;
  for (let i = 0; i < visits.length; i++) {
    const visit = visits[i];
    if (visit.stop !== a || visit.from < arrival) continue;
    if (visit.from - arrival > LONG) return null;
    for (j = i + 1; j < visits.length && visits[j].stop !== b;) j++;
    if (j + 1 >= visits.length || visits[j + 1].from > LATEST || visits[j].from > v.until + 40) return null;
    if (Object.values(v.wish).some((due) => due + PECKISH < visits[j].from)) return null;
    let used = 0;
    // Also not a seat that somebody leaves here, or takes where this one may get off.
    for (let k = Math.max(0, i - 1); k <= j + 1 && k < visits.length; k++) used |= run.used[k];
    for (let n = 0; n < SEATS; n++) {
      const seat = (n * 5) % SEATS;
      if ((used >> seat) & 1) continue;
      const way = stepIn(sim, stop, seat, from, arrival, visit);
      if (way) return { a, b, i, j, seat, way, arrival, off: null };
    }
  }
  return null;
}

/** The latest moment to step in that keeps clear of everybody: then those who get off have the platform. */
function stepIn(sim, stop, seat, from, arrival, visit) {
  for (let s = visit.to - boardTicks(stop.frame, seat); s > visit.from; s--) {
    const way = boarding(stop.frame, seat, from, arrival, s);
    if (!way) return null;
    if (sim.platforms.fits(way)) return way;
  }
  return null;
}

/** The way to a stop of a train, to ride to another. */
function trainGoal(sim, run, v, a, b) {
  const stop = run.stops[a];
  /* The seat that this goal holds, from setting out until they are aboard. */
  let held = null;
  return {
    run,
    off: true,
    more: { why: 'train', at: run.id },
    field: (t) => sim.fields(stop.goal, t),
    suits: (arrival) => Boolean(seatFor(sim, run, v, a, b, arrival)),
    commit(who, arrival) {
      /* A way round that did not work: they keep the seat they had, whatever would be picked for them now. */
      const ticket = held?.arrival === arrival ? held : seatFor(sim, run, who, a, b, arrival);
      for (let k = ticket.i; k <= ticket.j; k++) run.used[k] |= 1 << ticket.seat;
      ticket.off = sim.platforms.add(ticket.way);
      run.tickets.add(ticket);
      held = ticket;
      return () => {
        for (let k = ticket.i; k <= ticket.j; k++) run.used[k] &= ~(1 << ticket.seat);
        ticket.off();
        run.tickets.delete(ticket);
      };
    },
    arrive: (who, t) => board(run, who, held, t),
  };
}

/** From the gate onto the platform and into the seat. */
function board(run, v, ticket, t) {
  const walk = begin(v.body, 'platform', t, { at: run.id });
  for (const [tick, x, y] of ticket.way) if (tick > t) key(walk, tick, x, y);
  const sit = ticket.way[ticket.way.length - 1][0];
  begin(v.body, 'train', sit, { at: run.id, place: ticket.seat });
  ticket.v = v;
  v.rode.add(run.id);
  v.last = run.id;
  v.place = null;
}

/** How far along it goes: the last stop before so many ticks are over, and at least the next one. */
function farthest(run, a, most) {
  const { visits } = run.day;
  const i = visits.findIndex((visit) => visit.stop === a);
  if (i < 0 || !visits[i + 1]) return a;
  let b = visits[i + 1].stop;
  for (let k = i + 2; k < visits.length && visits[k].from - visits[i].to <= most; k++) if (visits[k].stop !== a) b = visits[k].stop;
  return b;
}

/** The ways to a ride on a train, for who has nothing that will soon press them: from a stop near them. */
export function trainGoals(sim, v, t, from) {
  const goals = [];
  for (const run of sim.trains) {
    if (!run.day || t >= run.until || v.rode.has(run.id) || rnd(v.n, run.id, 31) >= (v.nerve < 1 ? SHY : SOME)) continue;
    const near = run.stops.map((stop, k) => ({ k, cost: sim.fields(stop.goal, t)[from] }))
      .filter(({ k, cost }) => cost <= SIGHT && sim.ground.open(run.stops[k].gate, t))
      .sort((p, q) => p.cost - q.cost || p.k - q.k);
    // The shy ones like to see it all.
    for (const { k } of near.slice(0, 2)) {
      const b = farthest(run, k, v.nerve < 1 ? ROUND : HALF);
      if (b !== k) goals.push(trainGoal(sim, run, v, k, b));
    }
  }
  return goals;
}

/* ---------------------------------------------------------------- getting off */

/** The train stands: who has got where they wanted to stands up when the way out is free. */
function arriving(sim, run, j) {
  for (const ticket of run.tickets) {
    if (!ticket.v || ticket.j > j) continue;
    sim.push(run.day.visits[j].from, DECIDES, ticket.v.n, (t) => getOff(sim, run, ticket, j, t));
  }
}

function getOff(sim, run, ticket, j, t) {
  const { v } = ticket;
  const visit = run.day.visits[j];
  const stop = run.stops[visit.stop];
  const to = /** @type {[number, number]} */ ([xOf(stop.leave), yOf(stop.leave)]);
  const { edge: takes, clear } = leaving(stop.frame, ticket.seat, to, 0);
  v.place = {
    cell: stop.leave,
    points: [stop.frame.at(stop.frame.edge, LANE), to],
    /* The walk on begins beyond the platform: they stand up now or later, never at a tick that is over. */
    earliest: t + takes,
    ready: (dep) => {
      const up = dep - takes;
      return up >= t && up + clear <= visit.to && sim.ground.open(stop.gate, dep) && sim.platforms.fits(leaving(stop.frame, ticket.seat, to, up).way);
    },
    go: (dep) => {
      const out = leaving(stop.frame, ticket.seat, to, dep - takes);
      sim.platforms.add(out.way);
      const walk = begin(v.body, 'platform', dep - takes, { at: run.id });
      for (const [tick, x, y] of out.way) if (tick <= dep) key(walk, tick, x, y);
      run.tickets.delete(ticket);
      run.lastOut = Math.max(run.lastOut, dep);
      v.gladFrom(dep);
      finish(sim, run, t);
    },
  };
  if (sim.decide(v, t)) return;
  v.place = null;
  // Once more a tick later, as long as the train stands; else they ride on, and the seat stays theirs.
  if (t + 1 <= visit.to - clear) sim.push(t + 1, DECIDES, v.n, (now) => getOff(sim, run, ticket, j, now));
  else run.used[j] |= 1 << ticket.seat;
}
