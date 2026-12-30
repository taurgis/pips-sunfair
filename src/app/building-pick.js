/**
 * @file What a tap chose: the edge round it, its buttons, turning it where it stands, and the finger that takes it along
 * (docs/turning.md). The Turn button and `R` come with the pictures of all four sides: a kind says `sides: 4` then.
 */
import { lotOf, turnOnSpot } from '../core/park/stays.js';
import { t } from '../i18n/index.js';
import { RIDES, THINGS, facesOf } from '../shared/catalog/index.js';
import { N } from '../shared/iso.js';
import { createAbout } from './about.js';
import { aboard } from './along-where.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {Extract<import('./building-find.js').Found, { id: number }>} Standing */

/** The picture on the button that changes the story of a corner: of the story that comes next. */
const STORIES = [
  // a turnip
  'M12 9c5 0 8 2.500 8 5.500s-4 5.500-8 8c-4-2.500-8-5-8-8S7 9 12 9zM12 9C11 6 9 4 6 4M12 9c1-3 3-5 6-5M12 9V2.500',
  // a note
  'M9 18.500a3 2.500 0 1 1-6 0a3 2.500 0 1 1 6 0M9 18.500V5l11-2.500v13.500M20 16a3 2.500 0 1 1-6 0a3 2.500 0 1 1 6 0',
  // a little house
  'M3 11.500 12 3l9 8.500M6 9v12h12V9M10 21v-6h4v6',
];
/** So far beside what is chosen a finger still takes it along, in pixels. */
const GRAB = 16;
/** How high something is to a finger, in tiles, when no list says so. */
const HIGH = 1.6;
/** How high a stall is with the sign on its roof. */
const STALL = 2.3;
/** So long, in seconds, the buttons stay by what was only just put down, when nothing else is done. */
export const LINGER = 5;

const giant = (kind) => Boolean(RIDES[kind]?.giant);
export const turnable = (kind) => Boolean(kind) && facesOf(kind).length > 1;

/** How far a point is from the line between two others. */
function fromLine([px, py], [ax, ay], [bx, by]) {
  const [dx, dy] = [bx - ax, by - ay];
  const along = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - along * dx, py - ay - along * dy);
}

/** Whether a point is inside a ring of corners, or within `by` of it. @param {[number, number][]} ring */
function within(point, ring, by) {
  let inside = false;
  const [x, y] = point;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
    if (fromLine(point, a, b) <= by) return true;
    if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) inside = !inside;
  }
  return inside;
}

/**
 * @param {Desk} desk
 * @param {{
 *   find: ReturnType<typeof import('./building-find.js').createFind>, marks: ReturnType<typeof import('../input/marks.js').createMarks>,
 *   ask: (what: import('../contracts.js').Ask, sound?: any) => { made: number[] }|false, drop: () => void, lift: (what: Standing) => void,
 *   chosen: () => void,
 * }} hand `chosen`: something was chosen with a tap, or with one of its buttons
 */
export function createPick(desk, { find, marks, ask, drop, lift, chosen }) {
  /** @type {Standing|null} */
  let picked = null;
  /** The child chose it: what stays chosen only because it was just put down does not count. */
  let own = false;
  /** What was only just put down, and how long it has had its buttons. @type {{ id: number, for: number }} */
  let idle = { id: -1, for: 0 };
  const about = createAbout(desk);

  /**
   * The corners of its tiles on the ground, clockwise from the top, and the same as high as it is.
   * @param {Standing|import('./building-light.js').Left} what
   */
  function shape(what = picked) {
    // What is not in the park yet brings its own tiles: it stays red where it did not fit.
    const brought = what && 'lot' in what ? what.lot : null;
    const there = what && (brought ? { stay: { kind: what.kind } } : find.stayOf(/** @type {Standing} */ (what).id));
    if (!there) return null;
    const { x, y, w, h } = brought ?? lotOf(there.stay);
    const tall = RIDES[there.stay.kind]?.tall ?? HIGH;
    const corners = /** @type {[number, number][]} */ ([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
    const on = (high) => corners.map(([u, v]) => desk.painter.toScreen(u, v, high));
    return { ground: on(0), roof: on(tall) };
  }

  /** The box round all of it on the screen, for the buttons. */
  function box(at) {
    const points = [...at.ground, ...at.roof];
    const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  }

  /** Its box, and the point over the middle of its roof. */
  function place() {
    const at = shape();
    if (!at) return null;
    const { tile } = find.stayOf(picked.id).stay;
    // A stall is its own tile and the one in front of it: the arrow hangs over the stall.
    const top = tile === undefined ? /** @type {[number, number]} */ ([0, 1].map((i) => (at.roof[0][i] + at.roof[2][i]) / 2))
      : desk.painter.toScreen((tile % N) + 0.5, Math.floor(tile / N) + 0.5, THINGS[picked.kind]?.friend ? STALL : HIGH);
    return { box: box(at), top };
  }

  /** @param {Standing} what */
  function select(what) {
    if (picked?.id !== what.id) drop();
    picked = what;
    const there = find.stayOf(what.id);
    let last = shape();
    if (!there || !last) return false;
    // It may have gone in the very frame that draws it: then the last place holds until the buttons are gone too.
    const now = () => (last = shape() ?? last);
    marks.lot(() => now().ground, true, true);
    if (giant(what.kind)) return true;
    const seat = aboard(desk).find((one) => one.kind !== 'train' && one.id === what.id);
    if (seat) desk.rideSoon?.();
    const tools = [
      ...(seat ? [{ name: /** @type {const} */ ('along'), label: t('input.along'), run: () => { desk.building.close(); desk.ride?.(seat); } }] : []),
      ...(turnable(what.kind) ? [{ name: /** @type {const} */ ('turn'), label: t('input.turn'), run: turn }] : []),
      ...(RIDES[what.kind]?.tales ? [{ name: /** @type {const} */ ('tale'), label: t('input.tale'), icon: STORIES[next()], run: tell }] : []),
      { name: /** @type {const} */ ('move'), label: t('input.move'), run: carry },
      { name: /** @type {const} */ ('remove'), label: t('input.remove'), run: remove },
    ];
    marks.tools({ box: () => box(now()), tools });
    return true;
  }

  /** Which story the chosen corner would tell next. */
  function next() {
    const there = find.stayOf(picked.id);
    const ride = /** @type {import('../contracts.js').Ride|undefined} */ (there?.stay);
    return ((ride?.tale ?? 0) + 1) % (RIDES[picked.kind]?.tales ?? 1);
  }

  /** The funny moment of a story corner, at once. @param {Standing} what */
  function show(what) {
    if (RIDES[what.kind]?.tales) desk.view.lap?.(what.id);
  }

  /** The next story, and its funny moment. */
  function tell() {
    const it = picked;
    if (!it || !ask({ do: 'tale', id: it.id }, 'pick')) return;
    select(it);
    show(it);
    chosen();
  }

  /** It goes into the hand. */
  function carry() {
    const it = picked;
    if (!it || giant(it.kind)) return;
    drop();
    chosen();
    lift(it);
  }

  function remove() {
    const it = picked;
    if (!it || giant(it.kind)) return;
    drop();
    ask({ do: 'remove', id: it.id }, 'remove');
  }

  /** A quarter turn further, where it stands. With no room for that it stays as it is, and what is in the way lights up. */
  function turn() {
    const there = picked && find.stayOf(picked.id);
    if (!there || !turnable(picked.kind)) return;
    const face = /** @type {import('../contracts.js').Face} */ (((there.stay.face ?? 0) + 1) % 4);
    const [x, y] = turnOnSpot(there.stay, face);
    /** @type {import('../contracts.js').Ask} */
    const what = { do: 'move', id: picked.id, x, y, face };
    const can = desk.park.can(what);
    const answer = ask(what, 'pick');
    if (!answer) {
      marks.sway();
      if (can.ok === false && can.where) marks.over(can.where, (u, v, high) => desk.painter.toScreen(u, v, high));
      return;
    }
    // First the new one, then that the child chose it: choosing another lets go of the old one.
    select(/** @type {Standing} */ (find.found(answer.made[0])));
    chosen();
  }

  /**
   * Whether what was only just put down had its buttons long enough, or `dt` seconds more make it so. A key that stands on
   * one of them starts the wait again. @param {number} [dt]
   */
  function rested(dt) {
    if (dt === undefined) return true;
    const held = document.activeElement?.closest?.('.mark-tools');
    if (held || idle.id !== picked?.id) idle = { id: picked?.id ?? -1, for: 0 };
    idle.for += dt;
    return idle.for > LINGER;
  }

  return {
    get id() { return picked?.id ?? null; },
    get own() { return own && picked !== null; },
    claim() {
      own = true;
    },
    /**
     * On every frame, and at once without `dt`. @param {number} [dt] seconds
     * @returns {boolean} whether what was only just put down may let go of its buttons
     */
    step(dt) {
      if (dt !== undefined) about.step(picked, own, place);
      return !own && picked !== null && rested(dt);
    },
    select, show, carry, turn, remove,
    /** The edge and the buttons again, after something else was lit. */
    again() {
      if (picked) select(picked);
    },
    forget() {
      about.forget();
      picked = null;
      own = false;
      marks.tools();
    },
    /**
     * Whether a finger that lands here takes it along: on its tiles or what stands on them, and a little beside.
     * @param {number} sx @param {number} sy @param {Standing|import('./building-light.js').Left} [what]
     */
    grab(sx, sy, what = picked) {
      const at = what && !giant(what.kind) && shape(what);
      if (!at) return false;
      const [, right, bottom, left] = at.ground;
      const [top, rightUp, , leftUp] = at.roof;
      return within([sx, sy], [bottom, right, rightUp, top, leftUp, left], GRAB);
    },
  };
}
