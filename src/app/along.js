/** @file Riding along on a coaster. The 3D code is loaded only when somebody gets on (package CR). */

/** @typedef {import('./game.js').Desk} Desk */

/** @param {Desk} desk */
export function createAlongRide(desk) {
  /** The ride that can be ridden along on: a coaster that stands there now. */
  const ride = () => desk.park?.state.rides.find((other) => other.track && other.opens <= desk.t) ?? null;

  return {
    get possible() { return Boolean(ride()); },
    async start() {
      const found = ride();
      if (!found) return;
      desk.sun.run(false);
      const { createAlong } = await import('../render/along/index.js');
      const along = createAlong(desk.painter);
      if (!(await along.ready(found.id))) along.dispose();
    },
  };
}
