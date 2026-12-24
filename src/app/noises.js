/**
 * @file Little sounds of the park while the sun runs: the bell of a ride that sets off near the middle of the picture,
 * and the word of those who get on.
 */
import { movingOf } from '../render/rides/form.js';
import { RIDES } from '../shared/catalog/index.js';

/** So many tiles from the middle of the picture a ride is heard. */
const NEAR = 9;

/** @typedef {import('./game.js').Desk} Desk */

/** @param {Desk} desk */
export function createNoises(desk) {
  let plan = null;
  /** The rides of the plan with their rounds, worked out once. */
  let rides = [];
  let last = 0;

  function take() {
    plan = desk.plan;
    rides = (plan?.input.rides ?? []).filter((ride) => RIDES[ride.kind]).map((ride) => ({
      x: ride.x + RIDES[ride.kind].cx, y: ride.y + RIDES[ride.kind].cy,
      rounds: plan.rounds(ride.id).map((round) => ({ from: round.from, sets: movingOf(round)[0] })),
    }));
  }

  return {
    /** On every frame: what happened near by since the last one, when the sun went on by itself. */
    step() {
      if (desk.plan !== plan) take();
      const from = last;
      const to = desk.t;
      last = to;
      // A sun that is dragged or turned back rings no bells.
      if (!desk.sun.running || to <= from || to - from > 2) return;
      const { x, y } = desk.camera.value;
      for (const ride of rides) {
        if (Math.abs(ride.x - x) > NEAR || Math.abs(ride.y - y) > NEAR) continue;
        for (const round of ride.rounds) {
          if (round.from > from && round.from <= to) desk.audio.sfx('aboard');
          if (round.sets > from && round.sets <= to) desk.audio.sfx('bell');
        }
      }
    },
  };
}
