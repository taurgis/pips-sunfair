/**
 * @file The friends of Pip who sit on the bench walk in the park with a broom (docs/behaviour.md section 7).
 * They go and look at something new, sweep up paper, or walk on their round. Paper that is swept up has still been
 * missed: they make the park tidy, and never do what the child can do. Like everybody, a friend holds a way that
 * ends off the path: the work, and on to the gate.
 */
import { THINGS } from '../../shared/catalog/index.js';
import { ANIMALS } from '../../shared/animals.js';
import { N } from '../../shared/iso.js';
import { FRIEND, FRIENDS, T } from './constants.js';
import { BROOM, RETRY } from './rules.js';
import { cellAt, xOf, yOf } from './cells.js';
import { FAR } from './fields.js';
import { findWay, setOff, turnWalk } from './move.js';
import { visible } from './rides.js';
import { rnd } from './rnd.js';
import { newBody } from './trail.js';

/** How often somebody looks whether the bench has more or fewer on it. */
const MUSTER = 60;
/** So late in the day nobody begins anything more: they walk home. */
const LATE = T - 80;
/** So long after it was built something is new. */
const NEWS = 60;
/** So far ahead of a friend, towards +y, is the brush of the broom as it is drawn (art/models/friends). */
const BRUSH = 0.25;

/** So many friends would walk at tick t. */
function onBench({ input }, t) {
  if (input.island === 'free') return BROOM.free;
  const there = (stay) => stay.opens <= t && t < (stay.until ?? T);
  const busy = input.things.filter((thing) => there(thing) && THINGS[thing.kind]?.friend && !thing.shut).length;
  return Math.min(BROOM.most, input.rides.filter(there).length * 2 - busy);
}

/**
 * Where a friend stands to sweep this paper, the best place first. The broom is drawn towards +y, so first the one
 * quarter behind the paper, from which the brush is at it, then the quarter the paper lies in. Where no way goes
 * there: any quarter of its own tile, or of the path beside it.
 */
function places(sim, one, t) {
  const behind = cellAt(one.x, one.y - BRUSH - 0.1);
  const centre = cellAt(one.x, one.y) >> 2;
  const tile = [centre, centre - 1, centre + 1, centre - N, centre + N].find((near) => sim.ground.open(near, t));
  const found = [behind, cellAt(one.x, one.y)].filter((c) => sim.ground.open(c >> 2, t)).map((c) => [c]);
  if (tile !== undefined) found.push([0, 1, 2, 3].map((q) => tile * 4 + q));
  return found;
}

/** Sets a friend on the way to a job and on to the gate. Gives the tick at which the job is done, or 0. */
function send(sim, w, t, stop, why) {
  const home = sim.homeField(t);
  if (w.place) {
    const found = findWay(sim, FRIEND + w.n, w.place, home, t + 1, 6, null, false, stop);
    if (!found) return 0;
    setOff(sim, w.body, w.place, found, { why });
    w.place = null;
  } else if (!turnWalk(sim, FRIEND + w.n, w.body, t, home, null, { why }, false, stop)) return 0;
  return w.body.legs[w.body.legs.length - 1].steps[0][0] + stop.ticks;
}

/** 1. Something was just built: one friend goes and looks, so that a child sees it is noticed. */
function news(sim, crew, w, t) {
  for (const run of [...sim.rides, ...sim.stalls]) {
    if (run.opens <= 0 || t >= run.opens + NEWS || !(t >= run.opens) || crew.seen.has(run.id) || (run.spec && !visible(run, t))) continue;
    const end = send(sim, w, t, { field: sim.fields(run.goal, t), ticks: BROOM.look, code: run.id }, 'new');
    if (!end) continue;
    crew.seen.add(run.id);
    return end;
  }
  return 0;
}

/** 2. The broom: the nearest paper. */
function paper(sim, crew, w, t, from) {
  const near = [];
  for (const one of sim.litter) {
    if (one.tick > t || one.gone !== undefined || crew.beyond.has(one)) continue;
    const far = Math.abs(one.x - xOf(from)) + Math.abs(one.y - yOf(from));
    if (far <= BROOM.see) near.push({ one, far });
  }
  near.sort((a, b) => a.far - b.far || a.one.tick - b.one.tick);
  for (const { one } of near.slice(0, 3)) {
    const where = places(sim, one, t);
    if (!where.length) {
      crew.beyond.add(one);
      continue;
    }
    let end = 0;
    for (const cells of where) end ||= send(sim, w, t, { field: sim.fields.near(cells, t, from), ticks: BROOM.sweep, code: -2 }, 'bin');
    if (!end) continue;
    one.gone = end - BROOM.sweep + BROOM.touch;
    w.paper = one;
    return end;
  }
  return 0;
}

/** 3. On their round to a place with a view. */
function round(sim, w, t) {
  const sights = sim.rides.filter((run) => visible(run, t));
  const run = sights[Math.floor(rnd(w.n, t, 43) * sights.length)];
  return run ? send(sim, w, t, { field: sim.fields(run.goal, t), ticks: 1, code: -1 }, 'look') : 0;
}

/** What a friend does next, and when they think again. */
function think(sim, crew, w, t) {
  if (w.leaving || t >= LATE) return;
  /* Sent round a new train, they are later with their job than was thought: they finish it first. */
  if (w.until > t + 1) {
    sim.push(w.until - 1, FRIENDS, FRIEND + w.n, (now) => think(sim, crew, w, now));
    return;
  }
  let from;
  if (w.place) from = w.place.cell;
  else {
    const leg = w.body.legs[w.body.legs.length - 1];
    /* At the gate: they are gone. */
    if (t >= leg.to) {
      crew.walking.splice(crew.walking.indexOf(w), 1);
      return;
    }
    from = leg.cells[t - leg.from];
  }
  const end = news(sim, crew, w, t) || paper(sim, crew, w, t, from) || round(sim, w, t);
  sim.push(end ? Math.max(t + 1, end - 1) : t + RETRY, FRIENDS, FRIEND + w.n, (now) => think(sim, crew, w, now));
}

/** One more friend comes in at the gate, when there is a way for them. */
function come(sim, crew, t) {
  const n = sim.friends.length;
  /* Every way of theirs ends at the gate, where their day is over: so the packed day ends their last leg there. */
  const w = { n, animal: ANIMALS[(n * 5 + 3) % ANIMALS.length], body: newBody(), place: { cell: sim.gate(n), points: null }, gone: true, leaving: false };
  /* First to the ride nearest the gate, however far that is. */
  const far = (run) => sim.fields(run.goal, t)[w.place.cell];
  const [sight] = sim.rides.filter((run) => visible(run, t) && far(run) < FAR).sort((a, b) => far(a) - far(b) || a.id - b.id);
  if (!sight || !send(sim, w, t, { field: sim.fields(sight.goal, t), ticks: 1, code: -1 }, 'look')) return;
  sim.friends.push(w);
  crew.walking.push(w);
  sim.push(w.body.legs[0].cellsAt + 1, FRIENDS, FRIEND + n, (now) => think(sim, crew, w, now));
}

/** @param {any} sim @param {Set<string>} needs what can be missed today: without paper there is nothing to sweep */
export function createSweepers(sim, needs) {
  if (!needs.has('paper')) return;
  const crew = { walking: [], seen: new Set(), beyond: new Set() };
  const muster = (t) => {
    if (t >= LATE) return;
    sim.push(t + MUSTER, FRIENDS, FRIEND, muster);
    const staying = crew.walking.filter((w) => !w.leaving);
    const wanted = onBench(sim, t);
    if (staying.length < wanted) come(sim, crew, t);
    else if (staying.length > wanted && staying.length) staying[staying.length - 1].leaving = true;
  };
  sim.push(6, FRIENDS, FRIEND, muster);
}
