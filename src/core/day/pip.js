/**
 * @file Pip's own day, on the same ways and lanes as everybody: beside the gate in the morning, round past
 * the bins, back to rest and to wave. He too never holds a way that ends on a path.
 */
import { N, xyOf } from '../../shared/iso.js';
import { RIDES } from '../../shared/catalog/index.js';
import { lotOf } from '../park/stays.js';
import { PIP_HOME } from '../world/index.js';
import { DECIDES, T } from './constants.js';
import { RETRY } from './rules.js';
import { xOf, yOf } from './cells.js';
import { goalOf } from './fields.js';
import { findWay, setOff } from './move.js';
import { begin, key, newBody, stepsAlong } from './trail.js';

const [HX, HY] = xyOf(PIP_HOME);
/** The quarter of the road beside his own tile, and the one inside the grounds of the gate where he stood before. */
const HOME_CELL = (HY * N + HX + 1) * 4 + 3;
const OLD_CELL = (60 * N + 31) * 4 + 3;

/** Has a park that was saved before his tile was kept free something on it? */
function built({ rides, things, paths }) {
  const covers = (ride) => {
    const lot = RIDES[ride.kind] && lotOf(ride);
    const inLot = lot && lot.x <= HX && HX < lot.x + lot.w && lot.y <= HY && HY < lot.y + lot.h;
    return inLot || Boolean(ride.track?.low?.includes(PIP_HOME));
  };
  return rides.some(covers) || things.some((thing) => thing.tile === PIP_HOME || thing.front === PIP_HOME) || paths.some(([tile]) => tile === PIP_HOME);
}

/** The quarter of the road beside which he waits in this park. */
export const pipCell = (input) => (built(input) ? OLD_CELL : HOME_CELL);

/** When he first sets off, how long he sees to a bin, rests at home and waves. */
const FIRST = 24;
const TEND = 24;
const REST = 90;
const WAVE = 8;

export function createPip(sim) {
  const pip = { body: newBody(), moods: [], gone: false, animal: /** @type {const} */ ('mouse') };
  /** Walkers' numbers: after everybody else's. */
  const number = 100000;
  const cell = pipCell(sim.input);
  const spot = [xOf(cell), yOf(cell)];
  /** Where he stands: half a tile from the road, on his own tile. */
  const rests = [spot[0] - 0.5, spot[1]];
  const gate = goalOf([cell]);
  const done = new Set();
  const atHome = () => ({ cell, points: [rests, spot], long: true });
  let place = atHome();
  let home = true;
  const later = (t, run) => sim.push(t, DECIDES, number, run);

  const rest = begin(pip.body, 'wait', 0);
  key(rest, 0, rests[0], rests[1]);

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
    const way = stepsAlong([spot, rests]);
    const leg = begin(pip.body, 'wait', t);
    way.forEach(([x, y], i) => key(leg, t + i + 1, x, y));
    home = true;
    place = atHome();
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
          long: true,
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
