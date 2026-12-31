/**
 * @file The ride made ready before it is asked for. While the child walks along with somebody, or has the card of a
 * ride with a seat open, what does not hang on the ride is built (`prepare` of render/along/), so that getting on then
 * waits for nothing. And Pip's way into the front car, which he goes while the rest is made.
 */
import { aboard } from './along-where.js';

/** Kept so long after the walking along has ended, in seconds: after that the graphics chip has it back. */
const KEEP = 20;
/** So long Pip walks along the platform and hops in, in seconds. */
const WALK = 1.1;
const HOP = 0.45;

/**
 * Pip's way for `view.pipGo`: along the platform, and with a hop into his seat when the car is there.
 * @param {{ home: boolean, seat: any, beside: any, behind: any }} car where it is (`boarding` of render/along/)
 */
export function pipWay({ home, seat, beside, behind }) {
  const at = (place) => [place.x, place.h, place.y];
  const walk = { from: at(behind), to: at(beside), secs: WALK, arc: 0 };
  return { legs: home ? [walk, { from: at(beside), to: at(seat), secs: HOP, arc: 0.5 }] : [walk] };
}

/** @param {import('./game.js').Desk} desk */
export function createAhead(desk) {
  let early = /** @type {{ park: any, plan: any, along: any, left: number }|null} */ (null);
  const of = () => ({ park: desk.park, plan: desk.plan, t: desk.t, at: { ...desk.camera.value, side: desk.painter.side ?? 0 } });
  const fits = (mine) => mine.park === desk.park && mine.plan === desk.plan;
  /** The day for which it could not be done: not tried again every frame. A tap on the button still tries. */
  let failed = /** @type {any} */ (null);

  function drop() {
    early?.along?.dispose();
    early = null;
  }

  async function begin() {
    const mine = { park: desk.park, plan: desk.plan, along: /** @type {any} */ (null), left: KEEP };
    early = mine;
    const { createAlong } = await import('../render/along/index.js');
    if (early !== mine) return;
    mine.along = createAlong(desk.painter);
    await mine.along.prepare(of());
  }

  function start() {
    const { plan } = desk;
    if (plan === failed) return;
    begin().catch((error) => {
      console.warn('The ride could not be made ready', error);
      failed = plan;
      drop();
    });
  }

  return {
    /** What `ready` of the ride is told about the park. */
    of,
    drop,
    /** A ride with a seat was chosen: its card is open, and the button to ride along is on it. */
    soon() {
      if (early && !fits(early)) drop();
      if (early) early.left = KEEP;
      else if (desk.plan) start();
    },
    /** On every frame of the park. @param {boolean} following @param {number} dt seconds */
    step(following, dt) {
      if (following && desk.plan && aboard(desk).length) {
        if (early && !fits(early)) drop();
        if (early) early.left = KEEP;
        else start();
      } else if (early && (early.left -= dt) <= 0) drop();
    },
    /** What was made ready for this park and day, which is the caller's from now on; else null. */
    take() {
      const mine = early;
      early = null;
      if (mine?.along && fits(mine)) return mine.along;
      mine?.along?.dispose();
      return null;
    },
  };
}
