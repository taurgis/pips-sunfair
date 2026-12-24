/** @file Balloons, and help in three steps: one for each tap on Pip (design.md section 9). */
import { THINGS } from '../shared/catalog/index.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Balloon} Balloon */

/** So far from the balloon Pip looks for a place for the stall, in tiles. */
const REACH = 6;

/** @param {Desk} desk */
export function createHelp(desk) {
  let step = 0;

  /** The balloon of the largest group among what has happened. */
  const largest = () => (desk.plan?.balloons(3) ?? []).filter((balloon) => balloon.first <= desk.seen)
    .sort((a, b) => b.count - a.count)[0] ?? null;

  /** @param {Balloon} balloon Pip puts down what helps, where it fits. */
  function putDown(balloon) {
    const spec = Object.values(THINGS).find((thing) => thing.serves === balloon.need);
    if (!spec) return;
    for (let far = 1; far <= REACH; far++) {
      for (const [dx, dy] of [[-far, 0], [far, 0], [0, -far], [0, far], [-far, -far], [far, far]]) {
        const ask = { do: /** @type {const} */ ('thing'), kind: spec.kind, x: Math.floor(balloon.x) + dx, y: Math.floor(balloon.y) + dy };
        if (desk.park.can(ask).ok && desk.building.ask(ask)) return;
      }
    }
  }

  return {
    reset() {
      step = 0;
    },
    /** A tap on a balloon turns the sun back to just before it. @param {Balloon} balloon */
    balloon(balloon) {
      desk.audio.sfx('balloon');
      desk.camera.centre(balloon.x, balloon.y);
      desk.sun.turn(balloon.lead);
    },
    tap() {
      const balloon = largest();
      if (!balloon) {
        step = 0;
        desk.say('nice');
        return;
      }
      step = (step % 3) + 1;
      desk.camera.centre(balloon.x, balloon.y);
      if (step === 1) desk.say('balloon');
      else if (step === 2) {
        desk.building.tab('stalls');
        desk.say('point');
      } else {
        desk.sun.turn(balloon.lead);
        putDown(balloon);
      }
    },
  };
}
