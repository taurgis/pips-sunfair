/**
 * @file A round handle on the top of every hill that can be pulled, while the coaster tool is chosen, with an arrow for
 * the ways it can go. A hill that cannot move has none. The handles take no finger themselves: the finger on the park
 * asks which of them it came down on (coaster-pull.js). What can move is worked out a little in each picture.
 */
import './coaster-handles.css';
import { splashInSeat } from './coaster-drops.js';
import { keyOf, readTrack } from '../core/coaster/index.js';
import { hillWays } from '../core/park/index.js';
import { el } from '../ui/base/dom.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Track} Track */
/** @typedef {{ id: number, hill: number, x: number, y: number, height: number, kind: string }} Top a hill of a coaster */

/** Half of a handle, and so near to its middle that a finger means it, in pixels. */
const HALF = 22;
const REACH = 32;
/** A handle that would lie on a button or on another one moves this far off its top, the first way that is free. */
const ASIDE = [[0, 0], [0, -30], [-38, 0], [38, 0], [0, 34], [-34, -34], [34, -34], [-56, 0], [56, 0], [0, -62]];
/** Where the drawing of a tunnel that found no room comes, beside its hill: the first place that is free. */
const BESIDE = [[0, -56], [-60, 0], [60, 0], [-60, -40], [60, -40], [0, 56]];
/** The time of each picture that goes to what can move, and how long the places of the buttons are kept, in ms. */
const SLICE = 5;
const KEEP = 400;
const BUTTONS = '.btn, .play-arc, .play-balloon, .play-tray, .play-say';
const SVG = 'http://www.w3.org/2000/svg';
const ARROWS = {
  up: 'M12 19V5M6.5 10.5L12 5l5.5 5.5',
  down: 'M12 5v14M6.5 13.5L12 19l5.5-5.5',
  both: 'M12 4v16M7.5 8.5L12 4l4.5 4.5M7.5 15.5L12 20l4.5-4.5',
};

/** What a piece is, drawn as a child draws it: the handle on it says what the line was taken for. */
const SIGNS = {
  loop: 'M2 17.5h9.5a5.6 5.6 0 1 0-2.6-1c1.6 1.2 5 1 13.1 1',
  lean: 'M2 18.5h8c4.5 0 10-6.5 10-11 0-5-7-4-9.5 1S9 18.5 22 18.5',
  serpent: 'M2 19c6 0 7-13 3.5-13S3 12 12 13s10-7 6.5-7-2.5 13 3.5 13',
  curls: 'M1.5 16c4 0 7-1.5 7-5.5a3 3 0 0 0-6 0c0 4 3.5 5.5 7 5.5s7-1.5 7-5.5a3 3 0 0 0-6 0c0 4 4 5.5 12 5.5',
  corkscrew: 'M1.5 17.5c6 0 9.5-11 6-11s-1.5 11 3.5 11 9-11 5.5-11-1.5 11 6 11',
  roll: 'M2 17c5 0 5-9 10-9s5 9 10 9M8.5 5.5a4.5 4.5 0 0 1 7-.5M15.8 2v3.3h-3.3',
  helix: 'M20 7c0 2-3.6 3.5-8 3.500S4 9 4 7s3.6-3.5 8-3.5 8 1.5 8 3.500v5c0 2-3.6 3.5-8 3.500S4 14 4 12M20 12v5c0 2-3.6 3.5-8 3.5',
  hops: 'M1.5 17c3 0 2.5-9 5.5-9s2.5 9 5 9 2.5-7 5-7 2.5 7 5.5 7',
  drop: 'M2 18c5 0 7-13 10.5-13 3 0 1.5 13 9 13',
  overbank: 'M3 19C3 10 8 5 13 5s8 4 8 8M5.5 10.5l4 3M13 5l-.5 5M19.5 8.5l-3.5 3.5',
  splash: 'M2 7c4 0 5 9 10 9s6-9 10-9M3 20.500c2-1.500 4 1.500 6 0s4 1.500 6 0 4-1.500 6 0M12 11V5M8.500 11.500L6 7.500M15.500 11.500L18 7.500',
  tunnel: 'M2 18c2.5-9 5.5-12 10-12s7.500 3 10 12M8.5 18v-3a3.500 3.500 0 0 1 7 0v3',
};

/** A tunnel with a tree standing in front of it: no room for its hill here. */
const BLOCKED = 'M1.5 19c0-6.500 2-10 5.500-10s5.500 3.500 5.500 10M5 19v-2a2 2 0 0 1 4 0v2M18.500 19v-6M18.500 13a3.800 3.800 0 1 0-.1 0';

/** A handle with its arrow. */
function handle() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const arrow = document.createElementNS(SVG, 'path');
  svg.append(arrow);
  const node = el('span', { class: 'coaster-handle', 'aria-hidden': 'true' });
  node.append(svg);
  return { node, arrow };
}

/**
 * @param {Desk} desk
 * @param {{ shows: () => boolean, busy: () => boolean, frame?: (call: () => void) => void, now?: () => number }} hands
 *   `shows`: the coaster tool is chosen; `busy`: a line is being drawn, so no handle is in its way
 */
export function createHandles(desk, {
  shows, busy, frame = (call) => window.requestAnimationFrame(call), now = () => performance.now(),
}) {
  splashInSeat(desk);
  /** @type {Map<number, { key: string, ways: { up: Track|null, down: Track|null }[] }>} by the number of the coaster */
  const known = new Map();
  /** @type {Map<string, ReturnType<typeof handle>>} by coaster and hill */
  const nodes = new Map();
  /** Where the handles are on the screen now. @type {(Top & { at: [number, number] })[]} */
  let placed = [];
  /** The state of the park that `known` is of, and the work that is left for it. */
  let state = null;
  let work = /** @type {Generator<void, void>|null} */ (null);
  /** @type {{ left: number, top: number, right: number, bottom: number }[]} */
  let taken = [];
  let looked = -KEEP;
  let running = false;
  /** The hill under the finger, and what the track would be. @type {(Top & { track: Track|null, off: number[] })|null} */
  let held = null;

  const coasters = () => (desk.park?.state.rides ?? []).filter((ride) => ride.track && ride.until === undefined);

  /**
   * What every hill of every coaster can do.
   * @returns {Generator<void, void>}
   * @yields {void}
   */
  function* findOut(park) {
    for (const ride of coasters()) {
      const key = keyOf(ride.track);
      const ways = yield* hillWays(park, ride.id);
      known.set(ride.id, { key, ways });
      yield;
    }
  }

  function think() {
    if (desk.park.state !== state) {
      ({ state } = desk.park);
      work = findOut(desk.park);
    }
    if (!work) return;
    const until = now() + SLICE;
    let got;
    do got = work.next(); while (!got.done && now() < until);
    if (got.done) work = null;
  }

  const free = ([x, y], others) => x >= HALF && y >= HALF && x <= window.innerWidth - HALF && y <= window.innerHeight - HALF
    && taken.every((box) => Math.hypot(x - Math.max(box.left, Math.min(box.right, x)), y - Math.max(box.top, Math.min(box.bottom, y))) >= HALF + 2)
    && others.every((other) => Math.hypot(x - other.at[0], y - other.at[1]) >= 2 * HALF + 4);

  function lookAtButtons() {
    if (now() - looked < KEEP) return;
    looked = now();
    const found = /** @type {HTMLElement[]} */ ([...(desk.ui?.root?.querySelectorAll?.(BUTTONS) ?? [])]);
    taken = found.map((node) => node.getBoundingClientRect()).filter((box) => box.width);
  }

  /** The handles that belong on the screen, each with its arrows. */
  function wanted() {
    const out = [];
    for (const ride of coasters()) {
      const found = known.get(ride.id);
      if (!found || found.key !== keyOf(ride.track)) continue;
      readTrack(ride.track).hills.forEach(({ x, y, height, kind = '' }, hill) => {
        const way = found.ways[hill];
        const arrows = way?.up && way.down ? 'both' : way?.up ? 'up' : way?.down ? 'down' : null;
        if (arrows) out.push({ id: ride.id, hill, x, y, height, kind, arrows, ways: way });
      });
    }
    return out;
  }

  /** Where the top of the held hill is now: it moves a little along the line when the heights change. */
  function heldTop() {
    const { id, hill, track } = held;
    const ride = coasters().find((other) => other.id === id);
    if (!ride) return null;
    const s = readTrack(ride.track).hills[hill]?.s ?? 0;
    const hills = track?.hills;
    if (!hills) return held;
    return hill === 0 ? hills[0] : hills.reduce((best, other) => (Math.abs(other.s - s) < Math.abs(best.s - s) ? other : best));
  }

  function draw() {
    const shown = new Set();
    const put = (top, at, arrows) => {
      const name = `${top.id}:${top.hill}`;
      let mark = nodes.get(name);
      if (!mark) nodes.set(name, mark = handle());
      if (!mark.node.isConnected) desk.ui?.root?.prepend?.(mark.node);
      mark.arrow.setAttribute('d', SIGNS[top.kind] ?? ARROWS[arrows]);
      mark.node.classList.toggle('coaster-handle--piece', top.kind in SIGNS);
      mark.node.setAttribute('data-pull', arrows);
      if (top.hill === 0) mark.node.setAttribute('data-lift', '');
      mark.node.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px) translate(-50%, -50%)`;
      shown.add(name);
      return mark.node;
    };
    placed = [];
    if (held) {
      const top = heldTop();
      const [x, y] = top ? desk.painter.toScreen(top.x, top.y, top.height) : [0, 0];
      if (top) put(held, [x + held.off[0], y + held.off[1]], 'both').classList.add('coaster-handle--held');
    } else {
      lookAtButtons();
      for (const top of wanted()) {
        const [x, y] = desk.painter.toScreen(top.x, top.y, top.height);
        const off = ASIDE.find(([a, b]) => free([x + a, y + b], placed));
        if (!off) continue;
        const at = /** @type {[number, number]} */ ([x + off[0], y + off[1]]);
        placed.push({ ...top, at });
        const node = put(top, at, top.arrows);
        node.classList.remove('coaster-handle--held');
        // for Pip's hand (coach-lessons.js): the track as one pull would leave it
        Object.assign(node, { pulled: top.ways.down ?? top.ways.up });
      }
    }
    for (const [name, mark] of nodes) if (!shown.has(name)) mark.node.remove();
  }

  function clear() {
    for (const mark of nodes.values()) mark.node.remove();
    placed = [];
  }

  function loop() {
    if (!held && !(desk.park && shows())) {
      running = false;
      clear();
      return;
    }
    if (!held && busy()) clear();
    else {
      if (!held) think();
      draw();
    }
    frame(loop);
  }

  return {
    /** Something may have changed what is on the screen: the handles come when they belong there, and go by themselves. */
    show() {
      if (running || !desk.park || !shows()) return;
      running = true;
      loop();
    },
    /**
     * The hill that a finger here means: that of the handle under it, or, while it is not yet known what can move, a top
     * that lies there.
     * @returns {Top|null}
     */
    under(sx, sy) {
      let best = null;
      let near = REACH;
      const see = (top, [x, y]) => {
        const off = Math.hypot(x - sx, y - sy);
        if (off < near) [near, best] = [off, top];
      };
      for (const top of placed) see(top, top.at);
      if (best) return best;
      for (const ride of coasters()) {
        const found = known.get(ride.id);
        const ways = found?.key === keyOf(ride.track) ? found.ways : null;
        readTrack(ride.track).hills.forEach(({ x, y, height, kind = '' }, hill) => {
          if (ways && !ways[hill]?.up && !ways[hill]?.down) return;
          see({ id: ride.id, hill, x, y, height, kind }, desk.painter.toScreen(x, y, height));
        });
      }
      return best;
    },
    /** This hill is under the finger: only its handle stays, and goes where `track` has its top. Null lets go. */
    hold(top, track = null) {
      if (!top) {
        held = null;
        return;
      }
      const at = placed.find((other) => other.id === top.id && other.hill === top.hill)?.at;
      const [x, y] = desk.painter.toScreen(top.x, top.y, top.height);
      held = { ...top, track, off: held?.off ?? (at ? [at[0] - x, at[1] - y] : [0, 0]) };
    },
    /** The finger tapped a handle: it hops, to show that it wants to be dragged. */
    nudge(top) {
      const node = nodes.get(`${top.id}:${top.hill}`)?.node;
      node?.classList.remove('coaster-handle--nudge');
      void node?.offsetWidth;
      node?.classList.add('coaster-handle--nudge');
    },
    /**
     * A tunnel would have come with this tap, if there had been free grass for its hill: where the finger was, its
     * drawing shows for a moment beside a tree that is in the way, and shakes its head.
     */
    missed(top) {
      const { node, arrow } = handle();
      arrow.setAttribute('d', BLOCKED);
      node.classList.add('coaster-handle--missed');
      const [x, y] = desk.painter.toScreen(top.x, top.y, top.height);
      lookAtButtons();
      const [a, b] = BESIDE.find(([a, b]) => free([x + a, y + b], placed)) ?? BESIDE[1];
      node.style.transform = `translate(${Math.round(x + a)}px, ${Math.round(y + b)}px) translate(-50%, -50%)`;
      node.addEventListener('animationend', () => node.remove());
      desk.ui?.root?.prepend?.(node);
    },
  };
}
