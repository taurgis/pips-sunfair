/**
 * @file What a line of a finger does, for paths, coasters and trains: lit while it is drawn and done when the finger
 * lets go. What takes long to work out is worked out in small steps (`Park.trying`), a little in each picture.
 */
import { trainsCome } from '../core/park/index.js';
import { tilesAlong } from '../input/line.js';
import { N } from '../shared/iso.js';
import { createCoasterLine } from './coaster-line.js';
import { createRails } from './rails.js';
import { createWaterLine } from './water-line.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Ask} Ask */
/** @typedef {(answer: import('../contracts.js').Answer) => void} Tell */

/** The time of each picture that goes to what a line would give, in ms. */
const SLICE = 4;
/** And once the finger let go: nothing follows it any more, and what it drew should be there soon. */
const LAST = 28;
/**
 * A child that has waited this long for it sees fewer pictures from then on, about 12 a second, and gets it sooner: the
 * longest wait for a coaster with signs is then about 4.5 s on an old iPad, and not 6. Both in ms.
 */
const PATIENCE = 500;
const LATE = 70;

/**
 * One question to the park at a time. While one is worked out, the newest one waits, so that there is always an answer
 * to show, also under a finger that goes on.
 * @param {Desk} desk
 * @param {{ frame?: (call: () => void) => void, now?: () => number }} [clock]
 */
export function createSteps(desk, {
  frame = (call) => window.requestAnimationFrame(call), now = () => performance.now(),
} = {}) {
  /**
   * @typedef {{ what: Ask, tell: Tell, rough?: (rough: any) => void, final: boolean, since?: number,
   *   work?: Iterator<any, any> }} Job `since`: when the finger let go, for what a child is waiting for
   */
  /** @type {Job|null} */
  let running = null;
  /** @type {Job|null} */
  let next = null;
  let waiting = false;

  function schedule() {
    if (waiting || !running) return;
    waiting = true;
    frame(slice);
  }

  /** Works at the running question for one slice, or with `all` to its end. */
  function step(all) {
    const job = running;
    job.work ??= desk.park.trying(job.what);
    let slice = SLICE;
    if (job.since !== undefined) slice = now() - job.since > PATIENCE ? LATE : LAST;
    const until = all ? Infinity : now() + slice;
    let got;
    do {
      got = job.work.next();
      if (!got.done && got.value?.rough) job.rough?.(got.value.rough);
    } while (!got.done && now() < until);
    if (!got.done) return;
    running = next;
    next = null;
    job.tell(got.value);
  }

  function slice() {
    waiting = false;
    if (!running) return;
    step(false);
    schedule();
  }

  function put(job) {
    if (!running) running = job;
    else next = job;
    schedule();
  }

  return {
    /**
     * The finger is still down: tell what this would give, once there is time for it. `rough`: told what is known on
     * the way. With `since`, when the finger let go, a child is waiting for it: then it gets the time of a line that was
     * let go, and can still be dropped.
     * @param {Ask} what @param {Tell} tell @param {(rough: any) => void} [rough] @param {number} [since]
     */
    want(what, tell, rough, since) {
      put({ what, tell, rough, final: false, since });
    },
    /**
     * The finger let go: this is worked out to the end, whatever was running, and then told.
     * @param {Ask} what @param {Tell} tell @param {(rough: any) => void} [rough]
     */
    finish(what, tell, rough) {
      // What was worked out for this line under the finger goes on, not from the start again.
      const line = JSON.stringify(what);
      const going = [running, next].find((job) => job && !job.final && JSON.stringify(job.what) === line);
      // Two strokes in a row: the one before is done first, at once.
      if (running?.final) step(true);
      running = null;
      next = null;
      put(Object.assign(going ?? { what }, { tell, rough, final: true, since: now() }));
    },
    /** Nothing under the finger any more. What was let go still comes, unless `all`. */
    stop(all = false) {
      if (next && (all || !next.final)) next = null;
      if (running && (all || !running.final)) {
        running = next;
        next = null;
      }
    },
  };
}

/**
 * The line of a finger in the tabs of paths and of the rails: which of the two kinds of rails it draws, and whether it
 * draws a path, water or grass.
 * @param {Desk} desk
 * @param {{ find: ReturnType<typeof import('./building-find.js').createFind>,
 *   marks: ReturnType<typeof import('../input/marks.js').createMarks>,
 *   ask: (what: Ask, sound?: any, heard?: object) => boolean, pause: () => void, resume: () => void, dark: () => void,
 *   tab: () => import('../contracts.js').Tab|null, close: () => void, carried: () => void }} hands `close`: puts the strip
 *   away; `carried`: a coaster that found no room came into the hand, or left it
 */
export function createLines(desk, { find, marks, ask, pause, resume, dark, tab, close, carried }) {
  const steps = createSteps(desk);
  const trains = createRails(desk, { steps, marks, ask, pause, resume, dark, close });
  /** What a line draws among the rails: a coaster, a ferry once it is known, or a train once that has come. */
  let rail = 'coaster';
  /** What a line draws on the ground: a path, water, or grass where there was water. @type {'path'|'water'|'dry'} */
  let ground = 'path';
  const water = createWaterLine(desk, { steps, marks, ask, pause, resume, dark });
  const coaster = createCoasterLine(desk, {
    steps, marks, ask, pause, resume, dark, close, carried, on: () => tab() === 'track' && rail !== 'train',
    sort: () => (rail === 'moon-ferry' ? 'ferry' : undefined),
  });
  // One tap goes to whichever offer is there, then to the trains.
  const { tap, drop } = trains;
  Object.assign(trains, { tap: (sx, sy) => coaster.tap(sx, sy) || tap(sx, sy), drop: () => { coaster.drop(); drop(); } });

  /** @param {[number, number][]} spots in tiles @param {boolean} done whether the finger let go */
  function lay(spots, done) {
    const path = tab() === 'path';
    if (!path && rail === 'train' && trainsCome(desk.park.state)) {
      trains.stroke(spots, done);
      return;
    }
    if (!path) {
      coaster.stroke(spots, done);
      return;
    }
    if (ground !== 'path') {
      water.stroke(spots, done, ground);
      return;
    }
    // What stands there is not dug up, so the light leaves it out as letting go does.
    const tiles = tilesAlong(spots).filter((tile) => desk.park.world.ground[tile]
      && !find.taken((tile % N) + 0.5, Math.floor(tile / N) + 0.5));
    const line = /** @type {[number, number][]} */ (tiles.map((tile) => [(tile % N) + 0.5, Math.floor(tile / N) + 0.5]));
    if (!done) {
      pause();
      desk.view.ghost({ line });
      return;
    }
    dark();
    if (tiles.length && ask({ do: 'path', tiles }, 'path', { count: tiles.length })) water.bridged(tiles);
    resume();
  }

  return {
    lay,
    trains,
    /** A coaster that is carried to where it fits. */
    hand: coaster.carry,
    get rail() { return rail; },
    /** The strip of paths or rails is drawn: the handles on the hills come with the coaster tool. Gives what a line draws. */
    show() {
      coaster.show();
      return tab() === 'path' ? ground : rail;
    },
    holds: coaster.holds,
    /** A card among the rails or of the ground was tapped. @param {string} kind */
    choose(kind) {
      const next = tab() === 'path' ? /** @type {'path'|'water'|'dry'} */ (kind) : null;
      if (next ? ground !== next : rail !== kind) desk.audio.sfx('pick');
      if (next) ground = next;
      else rail = kind;
    },
    stop(all = false) {
      trains.drop();
      water.forget();
      steps.stop(all);
    },
    /** Another park, or none: nothing is left over. */
    reset() {
      rail = 'coaster';
      ground = 'path';
      water.forget();
      trains.reset();
      coaster.reset();
      steps.stop(true);
    },
  };
}
