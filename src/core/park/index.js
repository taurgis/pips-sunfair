/**
 * @file The park as an object with rules (contracts.js, `Park`). Only `ask` changes what stands there, and each
 * of its changes can be undone until the next morning, and then put forward again. `can` answers the same and
 * changes nothing.
 */
import { worldOf } from '../world/index.js';
import * as build from './build.js';
import * as edit from './edit.js';
import { boatsAnew, settle } from './afloat.js';
import { gridOf } from './grid.js';
import { quayElsewhere } from './place.js';
import { benchOf } from './friends.js';
import { newState } from './state.js';
import { areaOf, draftOf } from './stays.js';
import { carryAll, evening, morning } from './time.js';
import * as rails from './train.js';
import * as waters from './pour.js';
import { waterFrom } from './water.js';

export { MOST_RIDES } from './build.js';
export { hillWays } from './edit.js';
export { packPark, readPark } from './pack.js';
export { trainsCome } from './train.js';
export { everything, newState } from './state.js';
export { standingWild } from './wild.js';

/** @typedef {import('../../contracts.js').Answer} Answer */
/** @typedef {import('../../contracts.js').Ask} Ask */

const HOW = {
  ride: build.ride, thing: build.thing, move: edit.move, remove: edit.remove,
  path: edit.path, unpath: edit.unpath, water: waters.water, dry: waters.dry, paint: edit.paint, theme: edit.theme, tale: edit.tale, open: edit.open,
};

/** So many steps back are kept. Far more than a day of building takes: it only bounds what going back and forth piles up. */
const MOST_STEPS = 400;

/** These change nothing that boats or bridges mind. */
const LOOKS = new Set(['paint', 'theme', 'tale']);

/** What takes long is worked out in small steps (`Park.trying`). */
const STEPPED = { train: rails.draw, stop: rails.pull, track: build.drawTrack, hill: edit.pull };

function atOnce(steps) {
  for (;;) {
    const next = steps.next();
    if (next.done) return next.value;
  }
}

/** An answer without what only the park needs to know. */
function told(answer) {
  if (!answer.ok) return answer;
  const { same: _same, ...said } = /** @type {any} */ (answer);
  return said;
}

/** What a child changed, and so what undo and redo give back. Hearts, days and open areas never go back. */
const stepOf = (state) => ({
  rides: [...state.rides], things: [...state.things], paths: new Map(state.paths), cart: state.cart, theme: state.theme,
  themes: state.themes, trains: state.trains && [...state.trains], water: state.water && new Map(state.water),
});

/** What a day depends on of one ride or thing: nothing that is only there to look at. */
function forDay(stay) {
  const { paint: _paint, theme: _theme, tale: _tale, since: _since, was: _was, grew: _grew, kept: _kept, ...rest } = stay;
  return rest;
}

const byId = (a, b) => a.id - b.id;

/**
 * How a ride or thing is dressed up: by its own choice, else that of its area, else that of the park.
 * @returns {string|null} null for not at all
 */
export function themeOf(world, state, stay) {
  const name = stay.theme ?? state.themes?.[areaOf(world, stay)] ?? state.theme;
  return name === undefined || name === 'plain' ? null : name;
}

/**
 * @param {import('../../contracts.js').ParkState} [start]
 * @returns {import('../../contracts.js').Park}
 */
export function createPark(start) {
  let state = draftOf(start ?? newState());
  const world = worldOf(state.island);
  let history = [];
  /** What undo took back and redo can put there again: the next one forward is last. */
  let ahead = [];

  /**
   * Before a change. After some undos there is nothing forward any more, so what was there goes into the steps back:
   * one undo takes the change away, and the next one gives back the park as it was before the first undo. So a slip
   * of the finger after undoing too much loses nothing.
   */
  function remember() {
    if (ahead.length) history.push(stepOf(state), ...ahead.splice(0).reverse());
    history.push(stepOf(state));
    history.splice(0, history.length - MOST_STEPS);
  }

  /** Puts a step on the screen and the park as it was on the other pile. */
  function move(from, to) {
    const step = from.pop();
    if (!step) return false;
    to.push(stepOf(state));
    state = { ...state, ...step, paths: new Map(step.paths), rides: [...step.rides], things: [...step.things] };
    if (step.theme === undefined) delete state.theme;
    if (step.themes === undefined) delete state.themes;
    if (step.trains === undefined) delete state.trains;
    else state.trains = [...step.trains];
    if (step.water === undefined) delete state.water;
    else state.water = new Map(step.water);
    return true;
  }

  /** An answer of the rules, as the boats and the bridges over them leave it. */
  function afloat(draft, what, answer, at) {
    if (!answer.ok || answer.same || LOOKS.has(what.do)) return answer;
    // Clouds that blow away are never refused: if the boats cannot look again, they stay as they are.
    const said = what.do === 'open' ? boatsAnew(draft, world, at) : settle(draft, world, at);
    if ('why' in said) return said;
    const made = 'made' in said ? said.made.filter((id) => !answer.made.includes(id)) : [];
    return made.length ? { ...answer, made: [...answer.made, ...made] } : answer;
  }

  /** Works out an answer on a copy of the state. */
  function tried(what, at) {
    const draft = draftOf(state);
    const how = STEPPED[what.do] ? (...args) => atOnce(STEPPED[what.do](...args)) : HOW[what.do];
    const answer = how ? how({ draft, world, park }, what, at) : build.no('no-room');
    return { draft, answer: afloat(draft, what, answer, at) };
  }

  function turnedTo(at) {
    // The sun stands between two ticks while it runs. The park keeps whole ones only, or it cannot be read back.
    const t = Math.floor(at);
    for (const step of [...history, ...ahead]) carryAll(step, t);
    const draft = draftOf(state);
    const changed = carryAll(draft, t);
    if (changed) state = draft;
    return changed;
  }

  /** Opened areas stay open, also after undo and redo: their giant and her path go into every other step. */
  function keepOpened(draft, answer) {
    for (const step of [...history, ...ahead]) {
      step.rides.push(...draft.rides.filter((ride) => answer.made.includes(ride.id)));
      for (const tile of answer.ways) step.paths.set(tile, draft.paths.get(tile));
    }
  }

  /** @type {import('../../contracts.js').Park} */
  const park = {
    get state() { return state; },
    world,
    ask(what, now) {
      const at = Math.floor(now);
      // The sun shows `at`, so nothing of today can be later than that.
      turnedTo(at);
      const { draft, answer } = tried(what, at);
      if (!answer.ok) return answer;
      const { same, ...said } = /** @type {any} */ (answer);
      if (same) return said;
      if (what.do === 'open') keepOpened(draft, answer);
      else remember();
      state = draft;
      return said;
    },
    can(what) {
      return told(tried(what, 1200).answer);
    },
    quayFor(kind, x, y, lifted) {
      const grid = gridOf(state, world, lifted);
      return quayElsewhere(grid, grid.network(), kind, x, y);
    },
    *trying(what) {
      if (!STEPPED[what.do]) return park.can(what);
      const draft = draftOf(state);
      return told(afloat(draft, what, yield* STEPPED[what.do]({ draft, world, park }, what, 1200), 1200));
    },
    undo: () => move(history, ahead),
    redo: () => move(ahead, history),
    get canUndo() { return history.length > 0; },
    get canRedo() { return ahead.length > 0; },
    turnedTo,
    friends: () => benchOf(state),
    evening(score) {
      const draft = draftOf(state);
      const said = evening(draft, score);
      state = draft;
      return said;
    },
    morning(kind, crowd) {
      const draft = draftOf(state);
      morning(draft, world, kind, crowd);
      state = draft;
      history = [];
      ahead = [];
    },
    dayInput() {
      const paths = [];
      for (const [tile, stay] of state.paths) {
        for (const [from, to] of [...(stay.before ?? []), [stay.opens, stay.until ?? 1200]]) {
          paths.push(/** @type {[number, number, number]} */ ([tile, from, to]));
        }
      }
      return {
        island: state.island, day: state.day, kind: state.kind, ...(state.crowd ? { crowd: state.crowd } : {}),
        open: [...state.open], rides: state.rides.map(forDay).sort(byId), things: state.things.map(forDay).sort(byId),
        paths: paths.sort((a, b) => a[0] - b[0] || a[1] - b[1]), guests: [], deeds: [],
        ...(state.trains?.length ? { trains: state.trains.map(forDay).sort(byId) } : {}),
        ...(state.water?.size ? { water: waterFrom(state.water) } : {}),
      };
    },
  };
  return park;
}
