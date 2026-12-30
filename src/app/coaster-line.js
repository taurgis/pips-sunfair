/**
 * @file The coaster under the finger (docs/rides/coaster.md), drawn and shown as the little train is (rails.js): while
 * a line is drawn, the rails that would come of it lie there at their height; letting go lays them, the view steps back
 * and the train does its first round. A line that finds no room is tried a little aside and smaller, and what does fit
 * is offered. A finger that comes down on the handle of a hill pulls that hill instead (coaster-handles.js, coaster-pull.js).
 */
import { plainWay, readTrack, standing } from '../core/coaster/index.js';
import { thinned } from '../input/line.js';
import { createHandles } from './coaster-handles.js';
import { createPull } from './coaster-pull.js';
import { showSmallPond } from './coaster-pond.js';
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
/** Rails that are shown under the finger lie so near its line, in tiles, and so much of both do: else only the line. */
const NEAR = 2;
const ALIKE = 0.85;
/** A round with pieces is laid so that they come where they were drawn, and its station a little further from the line. */
const ALIKE_PIECES = 0.75;
/** A line that found no room only after this long, in ms, is said so at once: what fits elsewhere may take as long. */
const SLOW = 300;

/** @param {Line} spots @returns {[number, number]} */
const middleOf = (spots) => [
  spots.reduce((sum, [x]) => sum + x, 0) / spots.length,
  spots.reduce((sum, [, y]) => sum + y, 0) / spots.length,
];

/** How far a point lies from a line. @param {number} x @param {number} y @param {Line} line */
function far(x, y, line) {
  let least = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [dx, dy] = [line[i][0] - ax, line[i][1] - ay];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    least = Math.min(least, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return least;
}

/**
 * Whether rails look like the line of the finger: nearly all of them lie along it, and nearly all of it has rails. A
 * line that is half drawn gives a round of its own, which only confuses.
 * @param {Line} line @param {import('../contracts.js').Track} track
 */
export function alike(line, track) {
  const rails = /** @type {Line} */ ([]);
  // a looping in the line stands up on the rails: only the way under it is held against them
  const { n, x, y } = track.base ?? track;
  if (track.base) line = /** @type {Line} */ (plainWay(line));
  for (let i = 0; i <= n; i += 4) rails.push([x[i % n], y[i % n]]);
  const share = (points, other) => points.filter(([x, y]) => far(x, y, other) <= NEAR).length / points.length;
  const least = track.base ? ALIKE_PIECES : ALIKE;
  return line.length > 1 && share(rails, line) >= least && share(line, rails) >= least;
}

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
 *   close: () => void, on: () => boolean, sort?: () => 'ferry'|undefined, frame?: (call: () => void) => void }} hands
 *   `close`: puts the strip away; `on`: the coaster tool is chosen; `sort`: of the track that a new line becomes
 */
export function createCoasterLine(desk, {
  steps, ask, pause, resume, dark, close, on, sort = () => undefined, frame = (call) => window.requestAnimationFrame(call),
}) {
  /** The rails under the finger, and the line that it has drawn so far. */
  let ghost = null;
  let drawn = /** @type {Line|null} */ (null);
  /** The finger let go and what comes of the line is being made: the line glows until the station stands. */
  let busy = false;
  /** One more with every park: what was asked of the one before is not laid in the next. */
  let parks = 0;

  /** What the finger has drawn, and the rails that would come of it. */
  function show() {
    if (ghost) desk.view.ghost(drawn ? { line: drawn, coaster: ghost, busy } : { coaster: ghost });
    else if (drawn) desk.view.ghost({ line: drawn, busy, coaster: standing(drawn) });
    else dark();
  }

  function clear() {
    ghost = null;
    drawn = null;
    busy = false;
    dark();
  }

  const honour = createHonour(desk, { close, busy: () => drawn !== null });
  const coasters = () => desk.park.state.rides.filter((ride) => ride.track && ride.until === undefined);

  /** Lays this coaster, and what was made is shown off. */
  function put(what) {
    const before = coasters().map((ride) => ride.id);
    clear();
    const done = ask(what);
    resume();
    const made = done && coasters().find((ride) => !before.includes(ride.id));
    // Showing it off closes the strip: in the next picture, so that laying it and that are two short steps, not one.
    if (!made) return;
    frame(() => {
      const line = readTrack(made.track);
      honour.show(made, { rails: { line }, sound: null });
      showSmallPond(desk, line, frame);
    });
  }

  /** What a line asks for: the coaster, or the ferry that runs on the same rails. @returns {Ask} */
  const asked = (line) => ({ do: 'track', line, ...(sort() ? { sort: sort() } : {}) });

  const offer = createOffer(desk, {
    steps,
    see: honour.see,
    what: asked,
    found: (answer) => answer.ok && answer.coaster,
    read: (track) => ({ line: track }),
    light(track) {
      ghost = track;
      drawn = null;
      show();
    },
    lay(line) {
      put(asked(line));
    },
  });

  const handles = createHandles(desk, { shows: on, busy: () => drawn !== null, frame });
  const pull = createPull(desk, { steps, ask, pause, resume, dark, frame, handles });

  const lightUp = (answer) => {
    ghost = answer.ok && answer.coaster && drawn && alike(drawn, answer.coaster) ? answer.coaster : null;
    show();
  };

  return {
    /** A line of a finger. @param {Line} spots in tiles @param {boolean} done whether it let go */
    stroke(spots, done) {
      offer.drop();
      if (pull.stroke(spots, done)) return;
      const line = thinned(spots);
      const what = asked(line);
      drawn = line;
      busy = done;
      if (ghost && !alike(line, ghost)) ghost = null;
      show();
      if (!done) {
        pause();
        steps.want(what, lightUp);
        return;
      }
      const park = parks;
      const since = performance.now();
      steps.finish(what, (answer) => {
        if (park !== parks) return;
        if (answer.ok === false && answer.why === 'no-room') {
          resume();
          const [first, ...more] = others(line);
          // Pip speaks of what is offered, and when nothing can be, of what was in the way. A child who has waited for
          // this hears that first. The other places get as much of each picture as the line itself got.
          if (performance.now() - since > SLOW) desk.say('refused', answer.why);
          offer.make(first, middleOf(line), (shown) => (shown ? desk.say('refused', 'train-offer') : put(what)), more, since);
          return;
        }
        // The last of the search and the laying are two steps, each in a picture of its own.
        frame(() => {
          if (park === parks) put(what);
        });
      });
    },
    /** A tap on the rails that are offered is a yes. @returns {boolean} */
    tap(sx, sy) {
      const top = handles.under(sx, sy);
      if (top && on()) {
        pull.turn(top, () => handles.nudge(top), () => handles.missed(top));
        return true;
      }
      const [x, y] = desk.painter.toTile(sx, sy);
      return offer.tap(({ line }) => line.x.some((u, k) => Math.hypot(u - x, line.y[k] - y) < ON_RAILS));
    },
    /** The handles on the hills, while the coaster tool is chosen. */
    show: handles.show,
    /** Whether a handle lies here: what stands under it is not picked up by a long press. */
    holds: (sx, sy) => on() && Boolean(handles.under(sx, sy)),
    /** Nothing is offered or held any more: the finger is busy with something else. */
    drop() {
      pull.drop();
      offer.drop();
    },
    /** Another park, or none. */
    reset() {
      parks++;
      pull.drop();
      offer.drop();
      honour.reset();
      clear();
    },
  };
}
