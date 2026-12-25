/** @file A giant as a ride: asleep it lies there, awake it moves with its riders. From the first pixel park (docs/reference/park/bake/). */
import { group, seat, turns } from '../../kit/index.js';

const TAU = Math.PI * 2;
/** How far the sketch turned its giants towards the child, in radians. */
export const TURN = 0.55;

/**
 * A body scaled and turned, with its seats.
 * `how`: `scale`, `turn` in radians, `tick(animal, p, k)` for one moment of the ride, `seats(p, k)` in the body's own measures
 * as [x, height, y, yaw], `way` of sitting, `fine`: how much finer than a thing its shape for the ride is (9), `keep`: the triangles
 * that its shape keeps at least, however far off, when eyes or horns would be lost.
 * `forRide`: a body may be made otherwise for its shape for the ride, which is seen large and from below.
 */
function pose(make, how, p, k, forRide = false) {
  const animal = make(forRide);
  animal.tick(0, 0, 0.0001);
  how.tick?.(animal, p, k);
  const inner = group(animal.g);
  inner.scale.setScalar(how.scale);
  inner.rotation.y = how.turn ?? TURN;
  const riders = group();
  riders.rotation.y = how.turn ?? TURN;
  for (const [x, height, y, yaw = 0] of k ? how.seats(p, k) : []) {
    riders.add(seat(x * how.scale, height * how.scale, y * how.scale, yaw / TAU, how.way ?? 'sit'));
  }
  return group(inner, riders);
}

/** The two models of a giant: `<name>-asleep` and `<name>`, which is awake. */
export function giant(name, make, how) {
  const ride = { big: how.fine ?? 9, ...(how.keep ? { keep: how.keep } : {}) };
  const shapes = { e: () => pose(make, how, 0, 0, true) };
  return [
    { name: `${name}-asleep`, set: `${name}-asleep`, sketch: true, casts: true, ride, shapes, frames: { e: () => pose(make, how, 0, 0) } },
    {
      name,
      ride,
      shapes,
      set: `${name}-awake`,
      sketch: true,
      casts: true,
      frames: { e: () => pose(make, how, 0, 0), ...turns(4, (p) => pose(make, how, p, 1)) },
    },
  ];
}
