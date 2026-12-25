/**
 * @file A hill of a laid coaster under the finger: put it on the handle on its top (coaster-handles.js) and drag up or down. The rails that would come of
 * it are lit while the finger moves, and letting go lays them (core/coaster/pull.js). Whoever is riding finishes the
 * round on the old rails, and until then the new ones stay lit.
 */
/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Ask} Ask */

/** Heights are asked in these steps, and never further than this, in tiles. */
const GRAIN = 0.25;
const MOST = 4;

/**
 * @param {Desk} desk
 * @param {{ steps: ReturnType<typeof import('./building-lines.js').createSteps>,
 *   ask: (what: Ask) => boolean, pause: () => void, resume: () => void, dark: () => void,
 *   frame: (call: () => void) => void, handles: Pick<ReturnType<typeof import('./coaster-handles.js').createHandles>, 'under'|'hold'> }} hands
 */
export function createPull(desk, { steps, ask, pause, resume, dark, frame, handles }) {
  /**
   * What the finger holds since it came down: a hill, null for none, undefined while it is not down.
   * `y`: where on the screen it took hold. `per`: pixels of one tile of height. `by`: what was asked last.
   * @type {{ id: number, hill: number, y: number, per: number, by: number,
   *   top: NonNullable<ReturnType<typeof handles.under>> }|null|undefined}
   */
  let held;
  /** One more with every new hold: what was asked before is not lit or laid any more. */
  let holds = 0;
  /** New rails are lit while the old ones are still there. */
  let waiting = false;

  /**
   * The hill that the finger came down on, at this point of the ground as the screen shows it, or null.
   * @param {[number, number]} spot
   */
  function grab(spot) {
    const [sx, sy] = desk.painter.toScreen(...spot);
    const top = handles.under(sx, sy);
    if (!top) return null;
    const per = desk.painter.toScreen(top.x, top.y, 0)[1] - desk.painter.toScreen(top.x, top.y, 1)[1];
    return { id: top.id, hill: top.hill, y: sy, per, by: 0, top };
  }

  /** How far the finger wants the hill, from where it is now. @param {[number, number]} spot */
  const wanted = (spot) => {
    const tiles = (held.y - desk.painter.toScreen(...spot)[1]) / held.per;
    return Math.max(-MOST, Math.min(MOST, Math.round(tiles / GRAIN) * GRAIN));
  };

  /** Nothing that was asked or lit before counts any more. */
  function forget() {
    holds++;
    if (waiting) dark();
    waiting = false;
  }

  function drop() {
    held = undefined;
    handles.hold(null);
    forget();
  }

  /** Lays the pulled hill. While the coaster that was there is still ridden, the new rails stay lit. */
  function lay(what, track) {
    const last = () => Math.max(0, ...desk.park.state.rides.map((ride) => ride.id));
    const before = last();
    dark();
    const done = ask(what);
    resume();
    const id = last();
    if (!done || !track || id === before) return;
    const hold = holds;
    waiting = true;
    desk.view.ghost({ coaster: track });
    const look = () => {
      if (hold !== holds) return;
      // the day is worked out again: until it knows the new coaster, it says nothing of it
      const from = desk.plan?.input.rides.some((ride) => ride.id === id) ? desk.plan.stands?.(id)?.[0] : undefined;
      // undo takes it away again
      if (desk.park.state.rides.some((ride) => ride.id === id) && (from === undefined || desk.t < from)) frame(look);
      else forget();
    };
    frame(look);
  }

  return {
    /**
     * A line of a finger: true when it pulls a hill, and so draws nothing.
     * @param {[number, number][]} spots in tiles @param {boolean} done whether it let go
     */
    stroke(spots, done) {
      if (held === undefined) {
        held = grab(spots[0]);
        if (held) {
          forget();
          handles.hold(held.top);
        }
      }
      if (!held) {
        if (done) drop();
        return false;
      }
      const by = wanted(spots[spots.length - 1]);
      const { id, hill } = held;
      const what = /** @type {Ask} */ ({ do: 'hill', id, hill, by });
      const hold = holds;
      if (!done) {
        pause();
        if (by === held.by) return true;
        held.by = by;
        if (!by) {
          dark();
          handles.hold(held.top);
        } else {
          steps.want(what, (answer) => {
            if (hold !== holds || !held || !held.by || !answer.ok || !answer.coaster) return;
            desk.view.ghost({ coaster: answer.coaster });
            handles.hold(held.top, answer.coaster);
          });
        }
        return true;
      }
      drop();
      const now = holds;
      if (by) {
        steps.finish(what, (answer) => frame(() => {
          if (now === holds) lay(what, answer.ok ? answer.coaster : null);
        }));
      } else {
        dark();
        resume();
      }
      return true;
    },
    /**
     * A tap on a handle: another piece comes in the place of this hill or piece. `none`: called when none fits;
     * `missed`: when the tunnel was passed by for want of free grass.
     */
    turn(top, none, missed) {
      const what = /** @type {Ask} */ ({ do: 'hill', id: top.id, hill: top.hill, by: 0, next: true });
      drop();
      const now = holds;
      steps.finish(what, (answer) => {
        if (now !== holds) return;
        if (!answer.ok) return none();
        frame(() => lay(what, answer.coaster));
        if (answer.missed) missed();
      });
    },
    drop,
  };
}
