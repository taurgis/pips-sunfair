/** @file Follow somebody: the picture walks along, and a card says who it is. */

/** @typedef {import('./game.js').Desk} Desk */

/** @param {Desk} desk */
export function createFollow(desk) {
  /** @type {number|null} */
  let who = null;

  /** @param {number|null} n */
  function follow(n) {
    who = n;
    desk.view.follow(n);
    desk.ui.guest(n === null ? null : { n, book: [], done: 0, now: { key: 'play.say.watching' } });
    desk.buttons();
  }

  return {
    get who() { return who; },
    follow,
    tap(sx, sy) {
      const hit = desk.view.hit(sx, sy);
      if (hit.kind === 'visitor') follow(hit.n);
      else if (who !== null) follow(null);
    },
    step() {
      if (who === null) return;
      const spot = desk.view.spotOf(who, desk.t);
      if (spot) desk.camera.centre(...spot);
    },
  };
}
