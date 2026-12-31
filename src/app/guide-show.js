/**
 * @file What "Show me" does for each topic of the book (docs/explaining.md section 5): where Pip's hand points, step by
 * step, in the child's own park and at a place where it can be done now. It only points and never puts anything down.
 */
import { lotOf } from '../core/park/stays.js';
import { trainsCome } from '../core/park/index.js';
import { tilesAlong } from '../input/line.js';
import { RIDES, THINGS } from '../shared/catalog/index.js';
import { DAY_TICKS } from '../shared/clock.js';
import { buttonsOn, waterOn } from '../shared/first-days.js';
import { foodStands } from './coach-lessons.js';
import { pointOn } from '../ui/play/arc.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../ui/play/coach-hand.js').Gesture} Gesture */

/**
 * One topic as it is shown: `now` is asked on every frame and gives the step to point at, or null when it is done. `last`:
 * the `data-key` of the button whose tap ends it.
 * @typedef {{ now(): ({ phase: string, hand: Gesture }|null), last?: string }} Show
 */

/** Round the middle of the view, in tiles, the nearest first: where a free piece of grass is looked for. */
const NEAR = Array.from({ length: 169 }, (_, i) => [(i % 13) - 6, Math.floor(i / 13) - 6]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
/** Half the length of the path that the hand draws, in tiles; and so far the view is pushed before the slide is done. */
const HALF = 3.5;
const PUSHED = 1.5;
/** Before this tick the sun is dragged ahead, so far; after it back and forth. */
const EARLY = 200;
const AHEAD = 500;
/** So far the sun never goes by itself from one frame to the next. */
const JUMP = 20;

/**
 * @param {Desk} desk
 * @param {{
 *   follow: { readonly who: number|null, follow(n: number|null): void }, dressing: { readonly open: boolean },
 *   gestures: ReturnType<typeof import('./coach-gestures.js').createGestures>, root: () => (HTMLElement|null),
 *   tray: () => { tab: string|null, picked: string|null }, help: () => Record<string, number>,
 * }} know `tray`: what the strip holds now. `help`: what was learnt on this island
 * @returns {(id: string) => (Show|null)} the show of a topic, or null when it cannot be done now
 */
export function createShows(desk, { follow, dressing, gestures, root, tray, help }) {
  const button = (key) => {
    const node = /** @type {any} */ (root()?.querySelector?.(`[data-key="${key}"]`) ?? null);
    return node && !node.hidden ? node : null;
  };
  /** Whether this button or tab has come by now, as the play screen cuts them (coach-dress.js). */
  const come = (name) => buttonsOn([name], {
    day: desk.park.state.day, island: desk.island.free ? 'free' : 'home', t: desk.t, stall: foodStands(desk) || help().stall === 9,
  }).length > 0;
  const seen = ([x, y]) => x > 30 && x < window.innerWidth - 30 && y > 90 && y < window.innerHeight * 0.72;

  /** A button to tap once. @returns {Show} */
  const tap = (key, done = () => false) => ({ last: key, now: () => (done() ? null : { phase: 'tap', hand: { key } }) });

  /** A place in sight where this can be put down now, on the screen; or null. @param {string} kind @param {'ride'|'thing'} what */
  function spot(kind, what) {
    const { x, y } = desk.camera.value;
    for (const [dx, dy] of NEAR) {
      const answer = desk.park.can(/** @type {any} */ ({ do: what, kind, x: x + dx, y: y + dy }));
      if (!answer.ok || !answer.lot) continue;
      const [u, v] = [answer.lot.x + answer.lot.w / 2, answer.lot.y + answer.lot.h / 2];
      if (seen(desk.painter.toScreen(u, v))) return () => desk.painter.toScreen(u, v);
    }
    return null;
  }

  /** A thing from the strip, then its place in the park. @param {string} kind @param {'ride'|'thing'} what */
  function place(kind, what) {
    const at = spot(kind, what);
    if (!at) return null;
    const count = () => desk.park.state.rides.length + desk.park.state.things.length;
    const before = count();
    return /** @type {Show} */ ({
      now() {
        if (count() > before) return null;
        return desk.building.chosen === kind ? { phase: 'place', hand: { at } } : { phase: 'choose', hand: { key: `item-${kind}` } };
      },
    });
  }

  /** A ride from the cart, one that does not stand there yet; else an ice cream stall, else a tree. */
  function build() {
    const { known, rides } = desk.park.state;
    const stands = (kind) => Number(rides.some((ride) => ride.kind === kind && ride.until === undefined));
    const kinds = known.filter((kind) => RIDES[kind] && !RIDES[kind].track && !RIDES[kind].once).sort((a, b) => stands(a) - stands(b));
    for (const kind of kinds) {
      const show = place(kind, 'ride');
      if (show) return show;
    }
    return place('icecream', 'thing') ?? (come('tab-green') ? place('tree', 'thing') : null);
  }

  /** A line on a tab that draws: to the tab, to the card where there is more than one, then the line itself. */
  function draw(tab, kind, gesture, count) {
    const before = count();
    return /** @type {Show} */ ({
      now() {
        if (count() > before) return null;
        if (tray().tab !== tab) return { phase: 'tab', hand: { key: `tab-${tab}` } };
        // Picked is not the same as named: a tab with nothing to choose has no card.
        if (tray().picked !== kind && button(`item-${kind}`)) return { phase: 'item', hand: { key: `item-${kind}` } };
        return { phase: 'draw', hand: gesture };
      },
    });
  }

  /** A short path across free grass near the middle of the view. */
  function pathWay() {
    const { x, y } = desk.camera.value;
    for (const [dx, dy] of NEAR) {
      const ends = /** @type {[number, number][]} */ ([[x + dx - HALF, y + dy], [x + dx + HALF, y + dy]]);
      if (!ends.every((end) => seen(desk.painter.toScreen(...end)))) continue;
      if (desk.park.can({ do: 'path', tiles: tilesAlong(ends) }).ok) return { way: () => ends.map((end) => desk.painter.toScreen(...end)) };
    }
    return null;
  }

  /** A ride or stall that stands in sight. */
  function standing() {
    const stays = [...desk.park.state.rides, ...desk.park.state.things]
      .filter((stay) => stay.until === undefined && (RIDES[stay.kind] || THINGS[stay.kind]?.friend));
    for (const stay of stays) {
      const { x, y, w, h } = lotOf(stay);
      const at = () => desk.painter.toScreen(x + w / 2, y + h / 2);
      if (seen(at())) return at;
    }
    return null;
  }

  /** The sun: from early in the morning ahead, later back and forth. */
  function sunWay() {
    if (desk.t >= EARLY) return gestures.sun(root);
    const way = () => {
      const box = button('sun')?.getBoundingClientRect?.();
      if (!box?.width) return [];
      return /** @type {[number, number][]} */ ([0, 1, 2, 3, 4].map((i) => {
        const [x, y] = pointOn(desk.t + (AHEAD * i) / 4, box.width, box.height);
        return [box.left + x, box.top + y];
      }));
    };
    return { way };
  }

  /** @type {Record<string, () => (Show|null)>} */
  const SHOWS = {
    build,
    balloon: () => (button('balloon-0')?.getBoundingClientRect?.().width ? tap('balloon-0') : null),
    sun() {
      if (desk.t >= DAY_TICKS || !button('sun')) return null;
      const hand = sunWay();
      // Done when a finger has the sun, or had it: a quick one comes and goes between two frames, and leaves a jump.
      let was = desk.t;
      return {
        now() {
          const jumped = Math.abs(desk.t - was) >= JUMP;
          was = desk.t;
          return desk.sun.dragging || jumped ? null : { phase: 'drag', hand };
        },
      };
    },
    faster() {
      if (desk.t >= DAY_TICKS || !button('fast')) return null;
      let fast = false;
      return {
        now() {
          fast ||= desk.sun.pace > 1;
          if (!fast) return { phase: 'fast', hand: { key: 'fast' } };
          return desk.sun.running ? { phase: 'pause', hand: { key: 'run' } } : null;
        },
      };
    },
    follow() {
      const visitor = gestures.visitor();
      return visitor.at() ? { now: () => (follow.who === null ? { phase: 'tap', hand: visitor } : null) } : null;
    },
    look() {
      const [width, height] = [window.innerWidth, window.innerHeight];
      const way = () => /** @type {[number, number][]} */ ([[width * 0.72, height * 0.52], [width * 0.28, height * 0.52]]);
      const { x, y, zoom } = desk.camera.value;
      const moved = () => Math.hypot(desk.camera.value.x - x, desk.camera.value.y - y) > PUSHED || desk.camera.value.zoom !== zoom;
      return { now: () => (moved() ? null : { phase: 'slide', hand: { way } }) };
    },
    undo() {
      const node = button('undo');
      return node && !node.disabled && !node.classList?.contains('play-undo--rest') ? tap('undo') : null;
    },
    change() {
      const at = standing();
      return at ? { now: () => (root()?.querySelector?.('.mark-tools') ? null : { phase: 'tap', hand: { at } }) } : null;
    },
    photo: () => (come('photo') && button('photo') ? tap('photo') : null),
    // On the free island there is no cart to count.
    cart: () => (desk.island.free ? null : tap('tab-rides', () => tray().tab === 'rides')),
    path() {
      const line = come('tab-path') ? pathWay() : null;
      return line ? draw('path', 'path', line, () => desk.park.state.paths.size) : null;
    },
    coaster() {
      if (!come('tab-track') || !desk.park.state.known.includes('coaster')) return null;
      const count = () => desk.park.state.rides.filter((ride) => RIDES[ride.kind]?.track).length;
      return draw('track', 'coaster', gestures.track(), count);
    },
    bench: () => (desk.park.friends().all > 0 ? tap('tab-stalls', () => tray().tab === 'stalls') : null),
    weather: () => (come('tab-green') ? place('tree', 'thing') : null),
    feast: () => (come('feast') ? tap('feast', () => dressing.open) : null),
    train: () => (trainsCome(desk.park.state) ? draw('track', 'train', gestures.round(), () => desk.park.state.trains?.length ?? 0) : null),
    water: () => (waterOn(desk.park.state.day, desk.island.free ? 'free' : 'home')
      ? draw('path', 'water', gestures.pond(), () => desk.park.state.water?.size ?? 0) : null),
  };

  return (id) => SHOWS[id]?.() ?? null;
}
