/**
 * @file What goes during the day. It is closed at its moment for everybody who decides from then on. Who is
 * on the way to it, or over a path that goes, chooses again from where they are. Who cannot, walks on, and it
 * stays until they are gone: `stands` and `lies` of the plan say so, and the picture follows those.
 */
import { N } from '../../shared/iso.js';
import { CHANGES, T } from './constants.js';

/**
 * Everybody who is on the way and `must` turn chooses again: at once, or when they have stepped onto the path.
 * Who finds no other way at this tick tries again at the next, as long as they walk.
 */
function turnAll(sim, t, must) {
  for (const v of sim.visitors) turnOne(sim, v, t, must);
}

function turnOne(sim, v, t, must) {
  const leg = v.body.legs[v.body.legs.length - 1];
  if (!v.came || v.gone || v.place || leg.kind !== 'walk' || t >= leg.to || !must(v, leg, t)) return;
  const { seq } = v;
  const later = (when) => sim.push(when, CHANGES, v.n, (now) => {
    if (v.seq === seq) turnOne(sim, v, now, must);
  });
  if (t < leg.cellsAt) {
    later(leg.cellsAt);
    return;
  }
  /* The same goal by another way, unless that is what has gone. */
  const { run } = v.goal;
  sim.turn(v, t, run && t >= run.until ? null : v.goal);
  if (v.seq === seq) later(t + 1);
}

/**
 * A path that is put where something just went comes when that has left: nobody walks over a yard or a counter
 * that still empties. `old` is the stay with its tiles.
 */
export function keepOff(sim, old, n, t) {
  const tiles = [];
  for (let v = old.y; v < old.y + old.h; v++) {
    for (let u = old.x; u < old.x + old.w; u++) if (sim.ground.comes(v * N + u, t)) tiles.push(v * N + u);
  }
  if (!tiles.length) return;
  sim.ground.cover(tiles);
  const wait = (now) => {
    if (old.run.clearAt <= now) sim.ground.free(tiles, now);
    else sim.push(now + 1, CHANGES, n, wait);
  };
  wait(t);
}

/** A ride, stall or bench has gone at tick t. */
export function turnAway(sim, run, t) {
  turnAll(sim, t, (v) => v.goal.run === run);
}

/** A path tile goes at tick t: who still has to cross it looks for another way. */
export function reroute(sim, tile, t) {
  turnAll(sim, t, (v, leg, now) => leg.cells.subarray(Math.max(0, now - leg.from) + 1).some((cell) => cell >> 2 === tile));
}

/** When each ride and stall is really there, and each path tile that goes. */
export function reallyThere(sim) {
  const stands = new Map();
  for (const run of [sim.rides, sim.stalls, sim.benches, sim.bins, sim.props, sim.trains].flat()) {
    const from = Math.max(run.opens, ...run.after.map((old) => old.clearAt));
    const to = run.until < T ? Math.max(run.until, run.clearAt < T ? run.clearAt : T) : T;
    const before = stands.get(run.id);
    stands.set(run.id, before ? [Math.min(before[0], from), Math.max(before[1], to)] : [from, to]);
  }
  const lies = new Map(sim.ground.removals().map(([tile, until]) => [tile, until]));
  /* With no path taken away there is nothing to look for, and every step of everybody is a lot to look at. */
  for (const { body } of lies.size ? sim.visitors.concat(sim.friends, sim.pip) : []) {
    for (const leg of body.legs) {
      if (leg.kind !== 'walk') continue;
      for (let t = leg.cellsAt; t <= leg.to; t++) {
        const tile = leg.cells[t - leg.from] >> 2;
        if (lies.has(tile) && lies.get(tile) < t) lies.set(tile, t);
      }
    }
  }
  return { stands: [...stands], lies: [...lies], late: sim.ground.late() };
}
