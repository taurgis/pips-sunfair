/**
 * @file The coaster under the finger (docs/rides/coaster.md), drawn and shown as the little train is (rails.js): while
 * a line is drawn, the rails that would come of it lie there at their height; letting go lays them, the view steps back
 * and the train does its first round. A line that finds no room is tried a little aside and smaller, and what does fit
 * is offered.
 */
import { readTrack } from '../core/coaster/index.js';
import { thinned } from '../input/line.js';
import { createHonour } from './rails-honour.js';
import { createOffer } from './rails-offer.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Ask} Ask */
/** @typedef {[number, number][]} Line */

/** So near that a finger means the rails that are offered, in tiles. */
const ON_RAILS = 1.5;
/** Where else a line is tried, in tiles, and how small. */
const ASIDE = [[5, 0], [0, 5], [-5, 0], [0, -5], [9, 0], [0, 9]];
const SMALLER = 0.7;

/** @param {Line} spots @returns {[number, number]} */
const middleOf = (spots) => [
  spots.reduce((sum, [x]) => sum + x, 0) / spots.length,
  spots.reduce((sum, [, y]) => sum + y, 0) / spots.length,
];

/** The same line a little further along, and last of all smaller. @param {Line} line @returns {Line[]} */
export function others(line) {
  const [cx, cy] = middleOf(line);
  return [
    ...ASIDE.map(([a, b]) => /** @type {Line} */ (line.map(([x, y]) => [x + a, y + b]))),
    /** @type {Line} */ (line.map(([x, y]) => [cx + (x - cx) * SMALLER, cy + (y - cy) * SMALLER])),
  ];
}

/**
 * @param {Desk} desk
 * @param {{ steps: ReturnType<typeof import('./building-lines.js').createSteps>,
 *   ask: (what: Ask) => boolean, pause: () => void, resume: () => void, dark: () => void,
 *   close: () => void, frame?: (call: () => void) => void }} hands `close`: puts the strip away
 */
export function createCoasterLine(desk, {
  steps, ask, pause, resume, dark, close, frame = (call) => window.requestAnimationFrame(call),
}) {
  /** The rails under the finger, and the line that it has drawn so far. */
  let ghost = null;
  let drawn = /** @type {Line|null} */ (null);

  /** What the finger has drawn, and the rails that would come of it. */
  function show() {
    if (ghost) desk.view.ghost(drawn ? { line: drawn, coaster: ghost } : { coaster: ghost });
    else if (drawn) desk.view.ghost({ line: drawn });
    else dark();
  }

  function clear() {
    ghost = null;
    drawn = null;
    dark();
  }

  const honour = createHonour(desk, { close, busy: () => drawn !== null });
  const coasters = () => desk.park.state.rides.filter((ride) => ride.track && ride.until === undefined);

  /** Lays this coaster, and what was made is shown off. */
  function put(what) {
    const before = coasters().map((ride) => ride.id);
    const done = ask(what);
    resume();
    const made = done && coasters().find((ride) => !before.includes(ride.id));
    // Showing it off closes the strip: in the next picture, so that laying it and that are two short steps, not one.
    if (made) frame(() => honour.show(made, { rails: { line: readTrack(made.track.points) }, sound: null }));
  }

  const offer = createOffer(desk, {
    steps,
    see: honour.see,
    what: (line) => ({ do: 'track', line }),
    found: (answer) => answer.ok && answer.coaster,
    read: (track) => ({ line: track }),
    light(track) {
      ghost = track;
      drawn = null;
      show();
    },
    lay(line) {
      put({ do: 'track', line });
    },
  });

  const lightUp = (answer) => {
    ghost = answer.ok ? answer.coaster ?? null : null;
    show();
  };

  return {
    /** A line of a finger. @param {Line} spots in tiles @param {boolean} done whether it let go */
    stroke(spots, done) {
      const line = thinned(spots);
      /** @type {Ask} */
      const what = { do: 'track', line };
      offer.drop();
      drawn = line;
      show();
      if (!done) {
        pause();
        steps.want(what, lightUp);
        return;
      }
      steps.finish(what, (answer) => {
        clear();
        if (answer.ok === false && answer.why === 'no-room') {
          resume();
          const [first, ...more] = others(line);
          // Pip speaks of what is offered; only when nothing can be, of what was in the way.
          offer.make(first, middleOf(line), (shown) => (shown ? desk.say('refused', 'train-offer') : put(what)), more);
          return;
        }
        // The last of the search and the laying are two steps, each in a picture of its own.
        frame(() => put(what));
      });
    },
    /** A tap on the rails that are offered is a yes. @returns {boolean} */
    tap(sx, sy) {
      const [x, y] = desk.painter.toTile(sx, sy);
      return offer.tap(({ line }) => line.x.some((u, k) => Math.hypot(u - x, line.y[k] - y) < ON_RAILS));
    },
    /** Nothing is offered any more: the finger is busy with something else. */
    drop: offer.drop,
    /** Another park, or none. */
    reset() {
      offer.drop();
      honour.reset();
      clear();
    },
  };
}
