/**
 * @file What a finger or a key on the park does: each call goes to the part that it is meant for. `game.js` hands
 * these to input/.
 */
import { guard } from 'pips-engine/app/guard.js';
import { createSplash } from './splash.js';

/** @typedef {import('./game.js').Desk} Desk */

/** Every finger call is guarded: one that fails leaves the game going. */
const guarded = (calls) => Object.fromEntries(Object.entries(calls)
  .map(([name, call]) => [name, (...args) => guard(() => call(...args))]));

/**
 * @param {Desk} desk
 * @param {{
 *   follow: ReturnType<typeof import('./follow.js').createFollow>, dressing: ReturnType<typeof import('./dressing.js').createDressing>,
 *   past: ReturnType<typeof import('./past.js').createPast>,
 * }} parts
 * @returns {any}
 */
export function parkFingers(desk, { follow, dressing, past }) {
  const { camera, round, audio } = desk;
  const splash = createSplash(desk);
  return guarded(past.fingers({
    onTap: (sx, sy) => {
      const took = follow.who === null && (dressing.open ? dressing : desk.building).tap(sx, sy);
      if (!took) {
        const before = follow.who;
        follow.tap(sx, sy);
        // Who is tapped says hello in their own voice.
        if (follow.who !== null && follow.who !== before && desk.plan) audio.sfx('animal', { animal: desk.plan.visitor(follow.who).animal });
      }
      // On water, rings; but not after a tap that chose someone, or that dressed a part of the park.
      if (follow.who === null && !(took && dressing.open)) splash(sx, sy);
    },
    onHover: (sx, sy, dragged) => desk.building.hover(sx, sy, dragged),
    onPlace: (sx, sy, dragged) => desk.building.place(sx, sy, dragged),
    onHold: (sx, sy) => {
      if (follow.who !== null) follow.follow(null);
      // With the party strip open a long press is a slow tap, not the bin.
      if (dressing.open) dressing.tap(sx, sy);
      else desk.building.hold(sx, sy);
    },
    onGrab: (sx, sy) => !dressing.open && desk.building.grab(sx, sy),
    onCarry: () => desk.building.carry(),
    onKey: (name) => round.key(name) || desk.building.key(name),
    onPan: (dx, dy) => {
      if (follow.who !== null) follow.follow(null);
      desk.building.tidy();
      return camera.pan(dx, dy);
    },
    onZoom: (factor, sx, sy) => camera.zoom(factor, sx - window.innerWidth / 2, sy - window.innerHeight / 2),
    onTwist: (angle, sx, sy, seen) => round.twist(angle, sx - window.innerWidth / 2, sy - window.innerHeight / 2, seen),
    onGlide: () => {},
    onLine: (points, done) => desk.building.line(points, done),
    onCancel: () => desk.building.cancel(),
  }));
}
