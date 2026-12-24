/**
 * @file Pip's own day, on the same ways and lanes as everybody: beside the gate in the morning, round past
 * the bins, back to rest and to wave. He too never holds a way that ends on a path.
 */
import { N } from '../../shared/iso.js';
import { DECIDES, RETRY, T } from './constants.js';
import { xOf, yOf } from './cells.js';
import { goalOf } from './fields.js';
import { findWay, setOff } from './move.js';
import { begin, key, newBody, stepsAlong } from './trail.js';

/** The north-western quarter of the middle road, inside the grounds of the gate, where nothing is ever built. */
export const PIP_CELL = (60 * N + 31) * 4 + 3;
/** Beside that quarter. */
const HOME = [xOf(PIP_CELL) - 0.5, yOf(PIP_CELL)];
const SPOT = [xOf(PIP_CELL), yOf(PIP_CELL)];

/** When he first sets off, how long he sees to a bin, rests at home and waves. */
const FIRST = 24;
const TEND = 24;
const REST = 90;
const WAVE = 8;

export function createPip(sim) {
  const pip = { body: newBody(), moods: [], gone: false, animal: /** @type {const} */ ('mouse') };
  /** Walkers' numbers: after everybody else's. */
  const number = 100000;
  const gate = goalOf([PIP_CELL]);
  const done = new Set();
  let place = { cell: PIP_CELL, points: [HOME, SPOT] };
  let home = true;
  const later = (t, run) => sim.push(t, DECIDES, number, run);

  const rest = begin(pip.body, 'wait', 0);
  key(rest, 0, HOME[0], HOME[1]);

  /** Sets off from where he is. True when there is a way. */
  function go(t, goal, suits, more, arrive) {
    const found = findWay(sim, number, place, sim.fields(goal, t), t + 1, 12, suits, true);
    if (!found) return false;
    setOff(sim, pip.body, place, found, more);
    place = null;
    home = false;
    later(found.arrival, arrive);
    return true;
  }

  /** Off the path at home: he stands, rests, waves, and begins a new round. */
  function cameHome(t) {
    const way = stepsAlong([SPOT, HOME]);
    const leg = begin(pip.body, 'wait', t);
    way.forEach(([x, y], i) => key(leg, t + i + 1, x, y));
    home = true;
    place = { cell: PIP_CELL, points: [HOME, SPOT] };
    later(t + way.length + REST, wave);
  }

  function wave(t) {
    if (t + WAVE >= T) return;
    begin(pip.body, 'wave', t);
    later(t + WAVE, (now) => {
      begin(pip.body, 'wait', now);
      done.clear();
      think(now);
    });
  }

  function toBin(t, run) {
    const seat = run.seats[0];
    const vacate = () => {
      seat.holder = null;
      if (run.gone) run.clearAt = sim.now;
    };
    return go(t, seat.goal, (arrival) => !seat.holder && seat.freeAt < arrival, { why: 'bin', at: run.id }, (now) => {
      const way = stepsAlong(seat.enter);
      const leg = begin(pip.body, 'bin', now, { at: run.id });
      way.forEach(([x, y], i) => key(leg, now + i + 1, x, y));
      later(run.gone ? now + way.length : now + TEND, (up) => {
        place = {
          cell: seat.cell,
          points: seat.leave,
          go(dep, steps) {
            seat.freeAt = dep + steps;
            vacate();
            if (run.gone) run.clearAt = dep + steps;
          },
        };
        think(up);
      });
    }) && Boolean(seat.holder = pip);
  }

  /** The nearest bin he has not seen to this round, or home. */
  function think(t) {
    if (t >= T) return;
    const open = sim.bins.filter((run) => !done.has(run.id) && t >= run.opens && t < run.until && run.after.every((old) => old.clearAt <= t));
    const from = place.cell;
    open.sort((a, b) => sim.fields(a.seats[0].goal, t)[from] - sim.fields(b.seats[0].goal, t)[from] || a.index - b.index);
    for (const run of open.slice(0, 3)) {
      if (toBin(t, run)) {
        done.add(run.id);
        return;
      }
    }
    if (home) later(t + REST, wave);
    else if (!go(t, gate, null, { why: 'home' }, cameHome)) later(t + RETRY, think);
  }

  later(FIRST, think);
  return pip;
}
