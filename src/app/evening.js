/**
 * @file The evening: the view glides to the child's own rides, lit now, then comes the card with how it went, which
 * lies under them, and the letter for tomorrow.
 */
import { packPark } from '../core/park/index.js';
import { RIDES, VERSION_AREAS } from '../shared/catalog/index.js';
import { GIANTS } from '../shared/catalog/land.js';
import { clampTick } from '../shared/clock.js';
import { LETTERS_FROM } from '../shared/first-days.js';
import { HEIGHT_PX, fromPixel, toPixel } from '../shared/iso.js';
import { paintOf } from '../render/crowd/looks.js';
import { framed, openLand } from './framing.js';
import { isCalm } from '../ui/base/calm.js';

/** So many seconds the view has before the card comes: gliding, and in calm motion only fading in. */
const GLIDE = 1.6;
const FADE = 0.4;
/** The part of the screen's height that is free between Pip's words and the card, and how far above the middle it lies. */
const FREE = 0.45;
const LIFT = 0.09;
/** No further away than this; a little closer than by day, on a phone and on a tablet. */
const FARTHEST = 0.4;
const CLOSEST = () => (window.innerWidth < 700 ? 0.85 : 1.3);

/** So many faces of who had a good day are on the card, at most: more when more of them had. */
const FACES = 5;

/** @typedef {import('./game.js').Desk} Desk */

/**
 * Some of those who rode and missed nothing, of as many kinds as there are.
 * @param {import('../contracts.js').DayPlan} plan @param {{ happy: number, visitors: number }} score
 */
export function facesOf(plan, { happy, visitors }) {
  const many = happy ? Math.max(1, Math.round((FACES * happy) / Math.max(1, visitors))) : 0;
  const kinds = new Map();
  for (let n = 0; n < plan.count && kinds.size < many; n++) {
    const { animal, look, missed, legs } = plan.visitor(n);
    if (kinds.has(animal) || missed.length || !legs.some((leg) => leg.kind === 'ride')) continue;
    kinds.set(animal, { animal, look: look % 3, paint: paintOf(animal, look % 3, n) });
  }
  return [...kinds.values()];
}

/**
 * @param {Desk} desk
 * @param {{ dayDone(): 'limit'|'break'|null, onLimit(): void, onCard?(): void }} hooks a day is never stopped halfway.
 *   `onCard`: the card is on its way, and nothing else may lie over it or take the view
 */
export function createEvening(desk, { dayDone, onLimit, onCard = () => {} }) {
  /** @type {import('../contracts.js').EveningCard|null} */
  let card = null;
  /** The evening was reached and is not over: its card is there, or on its way. */
  let on = false;
  /** The card is on the screen. */
  let shown = false;
  /** The day that the card was counted from. @type {import('../contracts.js').DayPlan|null} */
  let counted = null;
  /** The hearts that this evening brought and that were not heard yet. */
  let added = 0;

  /** Seconds until the card comes; none while it is there, or no evening. */
  let wait = 0;
  /** Where the child looked before the evening took the view. @type {{ x: number, y: number, zoom: number }|null} */
  let before = null;

  /** The rides in the free part of the screen, with as much open land round them as that leaves. */
  function look() {
    const rides = desk.park.state.rides.filter((ride) => RIDES[ride.kind]);
    if (!rides.length) return;
    const across = [];
    const down = [];
    /* Where a place lies as the park is seen now, and back (docs/view.md). */
    const seen = (u, v) => desk.painter.seen?.(u, v) ?? [u, v];
    const back = (u, v) => /** @type {[number, number]} */ (desk.painter.back?.(u, v) ?? [u, v]);
    for (const { kind, x, y } of rides) {
      const { w, h, tall } = RIDES[kind];
      for (const [u, v] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
        const [px, py] = toPixel(...seen(u, v));
        across.push(px);
        down.push(py, py - tall * HEIGHT_PX);
      }
    }
    const [left, right, top, foot] = [Math.min(...across), Math.max(...across), Math.min(...down), Math.max(...down)];
    const { innerWidth: width, innerHeight: height } = window;
    const zoom = Math.max(FARTHEST, Math.min(CLOSEST(), (0.85 * width) / (right - left), (FREE * height) / (foot - top)));
    const view = { width: width / zoom, height: height / zoom };
    // As far as the rides stay inside the free part, the view moves away from sea and clouds.
    const room = (share, size, of) => Math.max(0, (share - size / of) / 2);
    const [dx, dy] = [room(0.9, right - left, view.width), room(FREE, foot - top, view.height)];
    const middle = fromPixel((left + right) / 2, (top + foot) / 2 + LIFT * view.height);
    const land = openLand(() => desk.park);
    const at = framed(middle, view, (a, b) => land(...back(a, b)), { x: [-dx, dx], y: [-dy, dy] });
    desk.camera.to(...back(...at), zoom);
  }

  /** @param {boolean} [back] the child's view comes back */
  function hide(back = false) {
    wait = 0;
    if (back && before) desk.camera.to(before.x, before.y, before.zoom);
    before = null;
    if (!on) return;
    on = false;
    shown = false;
    card = null;
    counted = null;
    desk.ui.evening(null);
  }

  /** What the day brought is counted into the park, and written on the card. */
  function count() {
    const score = desk.plan.score();
    const result = desk.park.evening(score);
    added += result.hearts;
    desk.keep();
    const { state, world } = desk.park;
    // Only an area that this version opens is named (the later ones stay under their clouds).
    const next = world.areas.find((area) => area.name === result.opens)
      ?? world.areas.find((area) => VERSION_AREAS.includes(area.name) && !state.open.includes(area.name) && area.hearts > state.hearts);
    // The way to it begins where the last cloud went.
    const start = Math.max(0, ...world.areas.filter((area) => next && area.hearts < next.hearts).map((area) => area.hearts));
    const part = (hearts) => Math.max(0, Math.min(1, (hearts - start) / (next.hearts - start)));
    card = {
      happy: score.happy,
      visitors: score.visitors,
      faces: facesOf(desk.plan, score),
      hearts: state.counted,
      // On the free island nothing has to be earned, and the clouds over later areas stay.
      next: next && !desk.island.free ? {
        area: next.name, left: Math.max(0, next.hearts - state.hearts), from: part(state.hearts - state.counted),
        to: result.opens ? 1 : part(state.hearts),
      } : null,
      opens: result.opens,
      letters: state.day >= LETTERS_FROM ? ['plain', 'warm', 'rain'] : ['plain'],
    };
    counted = desk.plan;
  }

  function present() {
    shown = true;
    desk.ui.evening(card);
    desk.say(card.letters.length > 1 ? 'letters' : 'evening');
    desk.audio.sfx('evening');
    if (added) desk.audio.sfx('heart', { count: added });
    added = 0;
  }

  /**
   * The card is counted once the day of the park as it is now is there (a slow device takes a while over it), and it comes
   * once the view is there too. A day that changes under the card counts again.
   */
  function ready() {
    if (!on || desk.working?.()) return;
    if (desk.plan !== counted) {
      count();
      if (shown) desk.ui.evening(card);
    }
    if (!shown && wait <= 0) present();
  }

  return {
    /** From the moment the evening is reached, also while the view is still on its way. */
    get showing() { return on; },
    hide,
    /** @param {number} dt seconds */
    step(dt) {
      if (wait > 0) wait -= dt;
      ready();
    },
    reach() {
      if (!desk.plan) return;
      // On the first day the sun stands still until the first ride is there.
      const { day, island, rides } = desk.park.state;
      if (day === 1 && island === 'home' && !rides.length) {
        desk.sun.turn(0, { jump: true });
        return;
      }
      const there = on && shown;
      on = true;
      shown = false;
      counted = null;
      desk.hush();
      onCard();
      before ??= { ...desk.camera.value };
      look();
      // The card that is there already only takes the new numbers.
      wait = there || !rides.length ? 0 : isCalm() ? FADE : GLIDE;
      ready();
    },
    /** @param {import('../contracts.js').DayKind} kind @returns the giant who wakes this morning, if a cloud blew away */
    letter(kind) {
      // Her area opened in the night: the day that was planned last did not have it yet.
      const now = /** @type {string[]} */ (desk.park.state.open);
      const planned = /** @type {string[]|undefined} */ (desk.plan?.input.open);
      const wakes = GIANTS.find((giant) => now.includes(giant.area) && planned?.includes(giant.area) === false);
      // What the park of the game falls back on. A morning on the free island leaves it alone.
      const last = desk.island.free ? {} : { yesterday: packPark(desk.park.state) };
      desk.park.morning(kind);
      desk.audio.sfx('letter');
      desk.audio.sfx('morning');
      hide(true);
      desk.sun.restart();
      desk.view.changed();
      desk.keep(last);
      desk.building.close();
      desk.replan();
      const rest = dayDone();
      if (rest === 'limit') onLimit();
      else if (rest === 'break') desk.say('rest');
      return wakes;
    },
    /** @param {string} area the cloud over it blows away */
    open(area) {
      const what = { do: /** @type {const} */ ('open'), area: /** @type {import('../contracts.js').AreaName} */ (area) };
      if (desk.park.ask(what, clampTick(desk.t)).ok === false) return;
      desk.view.blow(area);
      desk.say('wake');
      desk.audio.sfx('cloud');
      desk.keep();
    },
  };
}
