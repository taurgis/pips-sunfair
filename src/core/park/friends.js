/**
 * @file The bench: each ride brings two friends of Pip, and a stall is open while one stands in it. A stall whose
 * friend left stands there shut.
 */
import { THINGS } from '../../shared/catalog/index.js';
import { liveRides, liveThings, nextId } from './stays.js';

/** @typedef {import('../../contracts.js').ParkState} ParkState */

const staffed = (thing) => Boolean(THINGS[thing.kind].friend);

export function benchOf(state) {
  const all = liveRides(state).length * 2;
  const busy = liveThings(state).filter((thing) => staffed(thing) && !thing.shut).length;
  return { all, free: Math.max(0, all - busy) };
}

/**
 * Sends the friend of a stall away (`shut`) or lets one back in, from tick `at`. A stall that stood before keeps
 * its stretch of the day, and goes on as a new stay.
 * @param {ParkState} draft
 */
export function setShut(draft, thing, shut, at) {
  const changed = { ...thing };
  if (shut) changed.shut = true;
  else delete changed.shut;
  const i = draft.things.indexOf(thing);
  if (thing.opens >= at) {
    draft.things[i] = changed;
    return;
  }
  const id = nextId(draft);
  draft.things[i] = { ...thing, until: at };
  draft.things.push({ ...changed, id, was: thing.id, opens: at });
}

/** After rides or stalls came or went: the newest stalls shut when friends are missing, the oldest open again. */
export function balance(draft, at) {
  if (draft.island !== 'home') return;
  const stalls = () => liveThings(draft).filter(staffed).sort((a, b) => a.id - b.id);
  const all = liveRides(draft).length * 2;
  for (;;) {
    const open = stalls().filter((thing) => !thing.shut);
    const shut = stalls().filter((thing) => thing.shut);
    if (open.length > all) setShut(draft, open[open.length - 1], true, at);
    else if (open.length < all && shut.length) setShut(draft, shut[0], false, at);
    else return;
  }
}
