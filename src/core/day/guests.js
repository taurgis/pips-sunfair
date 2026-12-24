/**
 * @file The regular guests in the day (docs/behaviour.md section 4). They are visitors like everybody, calm ones,
 * who stay until evening; on top of that they have rule 0, the wish of today: when its moment is there and the
 * place exists, that goes first. Like every rule it knows only what is there at tick t.
 */
import { N } from '../../shared/iso.js';
import { FIREWORKS, GUESTS, LAMPS_ON, NOON, PUDDLES, WITH_PIP, parseGuest } from '../wishes/index.js';
import { puddleTile } from '../wishes/puddles.js';
import { benchByRide, hasTreeAndPond, lampsAt, nearSea, openSky } from '../wishes/places.js';
import { DECIDES, MOST, T } from './constants.js';
import { DARE } from './rules.js';
import { FAR, goalOf } from './fields.js';
import { posAt } from './move.js';
import { rideGoal, visible } from './rides.js';
import { benchGoal, sells, stallGoal } from './serve.js';
import { begin } from './trail.js';

/** When a guest comes in the morning, how long it waves at the gate, and so far apart the three are. */
const COMES = 2;
const WAVES = 30;
const APART = 4;
/** The ticks a moment wish starts to count before its moment. */
const EARLY_FOR = 100;
/** How long somebody stands in a puddle, how far they go for one (tiles), and the step code of a jump. */
const JUMP = 8;
const DETOUR = 16;
export const JUMPS = -3;
/** A bench counts as shady when so many of these moments of the day are. */
const SAMPLES = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100];
const SHADY = 8;
/** From the gate of a ride to the last place in its line. */
const LAST_STEPS = 16;

/** The guests of today, as visitors are made (see who.js). Their numbers come after everybody else's. */
export const guestPeople = (input) => input.guests.map(parseGuest).filter(({ name }) => GUESTS[name]).map(({ name, id }, i) => ({
  n: MOST + i,
  animal: GUESTS[name].animal,
  look: 0,
  party: MOST + i,
  guest: name,
  dream: id,
  umbrella: false,
  from: COMES + i * APART,
  until: T,
  nerve: GUESTS[name].nerve,
}));

/** At the gate: a wave, and then the day begins. */
export function greet(sim, v, t) {
  begin(v.body, 'wave', t);
  sim.push(t + WAVES, DECIDES, v.n, (now) => {
    begin(v.body, 'wait', now);
    sim.think(v, now);
  });
}

const there = (run, t) => t >= run.opens && t < run.until && run.after.every((old) => old.clearAt <= t);
const thingOf = (sim, id) => sim.input.things.find((thing) => thing.id === id);
const ridesOfKind = (sim, t, kind) => sim.rides.filter((run) => run.ride.kind === kind && visible(run, t));
const rodeKind = (sim, v, kind) => sim.rides.some((run) => run.ride.kind === kind && v.rode.has(run.id));

/** Goals for the benches that fit, the nearest first. `stay`: asked every while, whether to sit on. */
function benches(sim, t, from, fits, stay) {
  const found = [];
  for (const run of sim.benches) {
    if (!there(run, t)) continue;
    const thing = thingOf(sim, run.id);
    if (!thing || !fits(thing, run)) continue;
    run.seats.forEach((seat, i) => {
      const cost = seat.holder ? FAR : sim.fields(seat.goal, t)[from];
      if (cost < FAR) found.push({ run, seat: i, cost });
    });
  }
  found.sort((a, b) => a.cost - b.cost || a.run.index - b.run.index || a.seat - b.seat);
  return found.slice(0, 2).map(({ run, seat }) => ({ ...benchGoal(sim, run, seat, stay), more: { why: 'wish', at: run.id }, tries: 30 }));
}

/** The tick at which somebody who sets off for a ride now would get on it, about: some leave before they are there. */
function boards(run, t, far) {
  const first = Math.ceil((t + LAST_STEPS + far) / run.cycle);
  const ahead = Math.max(0, run.line.count - run.spec.seats * (first - Math.ceil(t / run.cycle)));
  return run.cycle * (first + Math.floor(ahead / run.spec.seats));
}

/** Goals for the rides of a kind that fit. */
function rides(sim, v, t, from, kind, fits = () => true) {
  return ridesOfKind(sim, t, kind)
    .filter((run) => sim.fields(run.goal, t)[from] < FAR && run.line.count < run.line.length && fits(run, sim.fields(run.goal, t)[from]))
    /* Patient, as for the bench and the stall of a wish: a wild ride's line has few gaps to slip into. */
    .map((run) => ({ goal: { ...rideGoal(sim, run, 'wish'), tries: 30 }, far: sim.fields(run.goal, t)[from] }))
    .filter(({ goal, far }) => goal.inTime(t + 2 + far, v.until))
    .sort((a, b) => a.far - b.far)
    .map(({ goal }) => goal);
}

/** Has somebody sat by a carousel today, after tick `since`? */
const watched = (sim, v, since = 0) => v.body.legs.some((leg) => leg.kind === 'sit' && leg.from >= since
  && sim.input.rides.some((ride) => ride.kind === 'carousel' && benchByRide(thingOf(sim, leg.at), ride)));

/** A bench from which a carousel is seen that is there. */
const byCarousel = (sim, t) => (bench) => ridesOfKind(sim, t, 'carousel').some((run) => benchByRide(bench, run.ride));

/** Pip stands near the station of this coaster. */
function pipNear(sim, t, ride) {
  if (!sim.pip?.body.legs.length) return false;
  const at = posAt(sim.pip.body, t);
  return Math.abs(at.x - ride.x - 2) <= WITH_PIP && Math.abs(at.y - ride.y - 1) <= WITH_PIP;
}

/**
 * For each wish. `goals`: what goes first now. `leaves`: the kind of ride it keeps away from until then. `later`:
 * food, drink and a toilet go before it, not after. `free`: by this tick it must have nothing else on hand.
 * @type {Record<string, { later?: true, free?: number, leaves?(sim: any, v: any, t: number): string|null,
 *   goals?(sim: any, v: any, t: number, from: number): any[] }>}
 */
const WISHES = {
  watch: {
    /* Shy: first only looks, from a bench. */
    leaves: (sim, v) => (watched(sim, v) ? null : 'carousel'),
    goals(sim, v, t, from) {
      if (rodeKind(sim, v, 'carousel')) return [];
      return watched(sim, v) ? rides(sim, v, t, from, 'carousel') : benches(sim, t, from, byCarousel(sim, t));
    },
  },
  icecream: {
    goals(sim, v, t, from) {
      const had = v.body.legs.filter((leg) => leg.kind === 'stall' && thingOf(sim, leg.at)?.kind === 'icecream').pop();
      if (had && watched(sim, v, had.from)) return [];
      if (!benches(sim, t, from, byCarousel(sim, t)).length) return [];
      if (had && t < had.to + 60) return benches(sim, t, from, byCarousel(sim, t));
      return sim.stalls.filter((run) => sells(run, t) && thingOf(sim, run.id)?.kind === 'icecream' && sim.fields(run.goal, t)[from] < FAR)
        .sort((a, b) => sim.fields(a.goal, t)[from] - sim.fields(b.goal, t)[from] || a.index - b.index)
        .slice(0, 2)
        .map((run) => ({ ...stallGoal(sim, run, 'wish', undefined), tries: 30 }));
    },
  },
  pip: {
    leaves: (sim, v, t) => (ridesOfKind(sim, t, 'coaster').some((run) => pipNear(sim, t, run.ride)) ? null : 'coaster'),
    goals(sim, v, t, from) {
      return rodeKind(sim, v, 'coaster') ? [] : rides(sim, v, t, from, 'coaster', (run) => pipNear(sim, t, run.ride));
    },
  },
  sea: {
    goals(sim, v, t, from) {
      return rodeKind(sim, v, 'sunflower-wheel') ? [] : rides(sim, v, t, from, 'sunflower-wheel', (run) => nearSea(sim.world, run.ride));
    },
  },
  puddles: {},
  lamps: {
    /* From the late afternoon it rides the wheel with the lamps again and again, until it was up when they were on. */
    goals(sim, v, t, from) {
      const seen = v.body.legs.some((leg) => leg.kind === 'ride' && leg.to >= LAMPS_ON[0] + 4);
      if (seen || t < LAMPS_ON[0] - 340) return [];
      return rides(sim, v, t, from, 'sunflower-wheel', (run) => lampsAt(sim.input, run.ride, t) >= 2);
    },
  },
  shade: {
    later: true,
    goals(sim, v, t, from) {
      const shady = (bench) => {
        const x = (bench.tile % N) + 0.5;
        const y = Math.floor(bench.tile / N) + 0.5;
        return SAMPLES.filter((at) => sim.around.shaded(x, y, at)).length >= SHADY;
      };
      /* Stays as long as nothing else calls. */
      return benches(sim, t, from, shady, (one, now) => now < one.until && !Object.values(one.wish).some((due) => due <= now));
    },
  },
  pond: {
    free: NOON - 100,
    goals(sim, v, t, from) {
      if (t < NOON - 1.5 * EARLY_FOR || t >= NOON + 20) return [];
      return benches(sim, t, from, (bench) => hasTreeAndPond(sim.input, bench, t), (one, now) => now < NOON + 40);
    },
  },
  fireworks: {
    free: FIREWORKS - 150,
    goals(sim, v, t, from) {
      /* The old mole likes to be early: he takes his seat and waits. */
      if (t < FIREWORKS - 1.5 * EARLY_FOR) return [];
      return benches(sim, t, from, (bench) => openSky(sim.around, bench), (one, now) => now < one.until);
    },
  },
};

/** The puddles that somebody has not jumped in yet, as stops on their way: the nearest, then the nearest to that. */
function puddleStops(sim, v, t) {
  const seen = new Set();
  for (const leg of v.body.legs) {
    for (const [tick, code] of leg.steps ?? []) {
      if (code !== JUMPS || tick > t) continue;
      const spot = posAt(v.body, tick + 1);
      seen.add(Math.floor(spot.y) * N + Math.floor(spot.x));
    }
  }
  const stops = [];
  const here = posAt(v.body, t);
  let at = [here.x, here.y];
  while (seen.size < PUDDLES) {
    let best = -1;
    let near = DETOUR + 1;
    for (const [tile, from, to] of sim.input.paths) {
      const x = tile % N;
      const y = Math.floor(tile / N);
      const far = Math.abs(x + 0.5 - at[0]) + Math.abs(y + 0.5 - at[1]);
      if (far < near && t >= from && t < to && !seen.has(tile) && puddleTile(x, y) && sim.ground.open(tile, t)) {
        best = tile;
        near = far;
      }
    }
    if (best < 0) break;
    seen.add(best);
    at = [(best % N) + 0.5, Math.floor(best / N) + 0.5];
    sim.puddles ??= new Map();
    if (!sim.puddles.has(best)) sim.puddles.set(best, goalOf([0, 1, 2, 3].map((q) => best * 4 + q)));
    stops.push({ field: sim.fields(sim.puddles.get(best), t), ticks: JUMP, code: JUMPS });
  }
  return stops.length ? stops : null;
}

/** In the shower the mouse goes wherever it goes by way of a puddle. */
function splashing(sim, v, goals) {
  const { rain } = sim;
  if (!rain) return goals;
  return goals.map((goal) => ({
    ...goal,
    /* The puddles fill a little after the rain begins, and stay a while after it. */
    via: (t) => (t >= rain[0] + 20 && t < rain[1] + 150 && puddleStops(sim, v, t)) || goal.via?.(t) || null,
  }));
}

/** Is the bench somebody sits on already the one their wish is about? Then they do not get up. */
export function keepsSeat(sim, v, run, now) {
  return v.dream === 'fireworks' && now >= FIREWORKS - 1.5 * EARLY_FOR && openSky(sim.around, thingOf(sim, run.id));
}

/** A ride that a guest keeps away from just now. */
export function leftAlone(sim, v, t, run) {
  return Boolean(v.dream) && WISHES[v.dream].leaves?.(sim, v, t) === run.ride.kind;
}

/**
 * Rule 0: the goals of somebody, with their wish in front.
 * @param {any[]} needs what they want for food, drink and a toilet @param {any[]} others everything else
 */
export function wished(sim, v, t, from, needs, others) {
  if (!v.guest) return needs.concat(others);
  if (!v.dream) return staying(sim, v, t, from, needs.concat(others));
  const wish = WISHES[v.dream];
  const first = wish.goals?.(sim, v, t, from) ?? [];
  /* Before a moment it starts nothing that would still hold it then: it waits on a bench. With no bench it goes on as
   * it likes, for with nothing to do at all it would stroll home. */
  const early = wish.free && t >= wish.free - 200 && t < wish.free + 100;
  const short = early ? others.filter((goal) => !goal.run?.spec
    || boards(goal.run, t, sim.fields(goal.run.goal, t)[from]) + goal.run.length + goal.run.spec.seats <= wish.free) : others;
  let free = short;
  if (early && !short.length && !first.length && !needs.length) free = benches(sim, t, from, () => true);
  if (early && !free.length && !first.length && !needs.length) free = others;
  const goals = wish.later ? [...needs, ...first, ...free] : [...first, ...needs, ...free];
  return v.dream === 'puddles' ? splashing(sim, v, staying(sim, v, t, from, goals)) : staying(sim, v, t, from, goals);
}

/** A guest stays until evening: with nothing else to do it joins a line, however long, or sits, rather than stroll home. */
function staying(sim, v, t, from, goals) {
  if (goals.length || !v.came || t >= v.until) return goals;
  const lines = sim.rides.filter((run) => visible(run, t) && run.wild <= v.nerve + DARE && !leftAlone(sim, v, t, run)
    && run.line.count < run.line.length && sim.fields(run.goal, t)[from] < FAR)
    .sort((a, b) => a.line.count - b.line.count || a.index - b.index)
    .slice(0, 2)
    .map((run) => rideGoal(sim, run, 'again'))
    .filter((goal) => goal.inTime(t + 2 + sim.fields(goal.run.goal, t)[from], v.until));
  /* With nothing to ride it takes a seat, wherever one is free, and looks on. */
  return lines.length ? lines : benches(sim, t, from, () => true);
}
