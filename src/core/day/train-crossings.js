/**
 * @file What a train of the day shuts: the quarters of its crossings and beside its bends, the paths that wait for
 * it, and the way round for who would stand before them.
 */
import { tilesOf } from '../train/index.js';
import { FRIEND, LAST } from './constants.js';
import { createFields, goalOf } from './fields.js';
import { turnWalk } from './move.js';
import { BROOM } from './rules.js';

/** Who would cross later than this after a train comes looks for another way, so that it does not wait long. */
const SOON = 40;

/**
 * A train that is taken away still drives, with people on its platforms. A path that is laid from now on over its
 * rails or platforms is none until it has gone.
 */
export function hold(sim, run, t) {
  const tiles = Object.values(tilesOf(run.train)).flat();
  run.held = [...new Set(tiles)].filter((tile) => !sim.ground.open(tile, t - 1) && sim.ground.comes(tile, t));
  sim.ground.cover(run.held);
}

/** Takes these quarters from `a` to `b` where nobody has them, or only another train, and notes them in `list`. */
export function close(sim, cells, a, b, list) {
  for (const c of cells) {
    for (let t = Math.max(0, a); t <= Math.min(LAST - 1, b); t++) {
      if (sim.lanes.taken(c, t) && !sim.shut.taken(c, t)) continue;
      sim.lanes.set(c, t);
      sim.shut.set(c, t);
      list.push(c, t);
    }
  }
}

/** Gives back what a train took from tick `from` on; what another train takes there too stays shut. */
export function reopen(sim, run, from) {
  const gone = run.taken;
  const kept = [];
  for (let i = 0; i < gone.length; i += 2) {
    if (gone[i + 1] < from) {
      kept.push(gone[i], gone[i + 1]);
      continue;
    }
    sim.lanes.clear(gone[i], gone[i + 1]);
    sim.shut.clear(gone[i], gone[i + 1]);
  }
  run.taken = kept;
  for (const { taken } of sim.trains) {
    for (let i = 0; i < taken.length; i += 2) {
      if (taken[i + 1] < from) continue;
      sim.lanes.set(taken[i], taken[i + 1]);
      sim.shut.set(taken[i], taken[i + 1]);
    }
  }
}

/** The last tick from `t` on at which somebody has one of these quarters, or `t`. */
export function lastOn(sim, cells, t) {
  let last = t;
  for (const c of cells) {
    for (let u = LAST - 1; u > last; u--) {
      if (sim.lanes.taken(c, u)) last = u;
    }
  }
  return last;
}

/**
 * A friend goes another way to what they set off for, and on to the gate. What they came for is done later then:
 * `until` tells their next thought, and the paper stays until the broom is at it.
 */
function turnFriend(sim, w, leg, t) {
  const at = Math.max(t, leg.cellsAt);
  const [start, end] = leg.steps ?? [];
  if (start && start[0] <= at && (!end || end[0] > at)) return;
  const stop = start && start[0] > at
    ? { field: sim.fields(goalOf([leg.cells[start[0] - leg.from]]), at), ticks: end[0] - start[0], code: start[1] } : undefined;
  if (!turnWalk(sim, FRIEND + w.n, w.body, at, sim.homeField(at), null, { why: leg.why }, false, stop) || !stop) return;
  const [from, to] = w.body.legs[w.body.legs.length - 1].steps;
  w.until = to[0];
  if (leg.why === 'bin') w.paper.gone = from[0] + BROOM.touch;
}

/** Who would cross much later chooses another way to the same goal, round the crossings, when there is one. */
export function detour(sim, cells, t) {
  const tiles = new Set(cells.map((c) => c >> 2));
  const round = createFields({ era: sim.ground.era, open: (tile, u) => !tiles.has(tile) && sim.ground.open(tile, u) });
  /* A goal keeps its last field, so the way round has goals of its own. */
  const goals = new Map();
  const { fields } = sim;
  sim.fields = (goal, u) => {
    if (!goals.has(goal)) goals.set(goal, goalOf(goal.cells));
    return round(goals.get(goal), u);
  };
  /* Who still steps onto the path chooses from there. */
  const crosses = (leg) => leg.kind === 'walk' && t < leg.to
    && leg.cells.subarray(Math.max(0, t + SOON - leg.from)).some((c) => tiles.has(c >> 2));
  for (const v of sim.visitors) {
    const leg = v.body.legs[v.body.legs.length - 1];
    if (v.came && !v.gone && !v.place && crosses(leg)) sim.detour(v, Math.max(t, leg.cellsAt));
  }
  for (const w of sim.friends) {
    const leg = w.body.legs[w.body.legs.length - 1];
    if (!w.place && crosses(leg)) turnFriend(sim, w, leg, t);
  }
  sim.fields = fields;
}
