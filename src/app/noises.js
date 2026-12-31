/**
 * @file Little sounds of the park while the sun runs: the bell of a ride that sets off near the middle of the picture,
 * the word of those who get on, and a clock that strikes.
 */
import { NOISES } from '../audio/noises/index.js';
import { movingOf } from '../render/rides/form.js';
import { RIDES, specOf } from '../shared/catalog/index.js';
import { TICKS_PER_HOUR, TICKS_PER_SECOND } from '../shared/clock.js';

/** So many tiles from the middle of the picture a ride is heard. */
const NEAR = 9;

/** @typedef {import('./game.js').Desk} Desk */

/** @param {Desk} desk */
export function createNoises(desk) {
  let plan = null;
  /** The rides of the plan with their rounds, worked out once. */
  let rides = [];
  let last = 0;
  /** When each sound was last heard, in ticks. */
  const heard = new Map();

  /** In a day that goes faster each sound comes once a second at most, so that they do not pile up. */
  function ring(name, how) {
    const apart = desk.sun.pace > 1 ? desk.sun.pace * TICKS_PER_SECOND : 0;
    if (Math.abs(desk.t - (heard.get(name) ?? -Infinity)) < apart) return;
    heard.set(name, desk.t);
    desk.audio.sfx(name, how);
  }

  function take() {
    plan = desk.plan;
    rides = (plan?.input.rides ?? []).filter((ride) => RIDES[ride.kind]).map((ride) => ({
      x: ride.x + specOf(ride).cx, y: ride.y + specOf(ride).cy,
      strikes: NOISES[ride.kind]?.strikes,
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
      // The half hour that has just begun, if one has: an even one is a full hour.
      const halves = Math.floor((2 * to) / TICKS_PER_HOUR);
      const struck = halves > Math.floor((2 * from) / TICKS_PER_HOUR) ? halves : 0;
      for (const ride of rides) {
        if (Math.abs(ride.x - x) > NEAR || Math.abs(ride.y - y) > NEAR) continue;
        if (struck && ride.strikes) ring(ride.strikes, { half: struck % 2 === 1 });
        for (const round of ride.rounds) {
          if (round.from > from && round.from <= to) ring('aboard');
          if (round.sets > from && round.sets <= to) ring('bell');
        }
      }
    },
  };
}
