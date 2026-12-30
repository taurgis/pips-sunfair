/**
 * @file The little train under the finger (docs/rides/park-train.md): its rails as a ghost while a line is drawn, and
 * what a tap on a train gives: at each stop a bell to pull along the rails, and the bin that takes it all away. What
 * lies there as a ghost is what letting go does.
 */
import { pointAt, readTrain } from '../core/train/index.js';
import { N } from '../shared/iso.js';
import { registerMessages, t } from '../i18n/index.js';
import { thinned } from '../input/line.js';
import { freeOf } from '../ui/play/free.js';
import { createHonour } from './rails-honour.js';
import { createOffer } from './rails-offer.js';
import words from './rails.messages.js';
import './rails.css';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Ask} Ask */

registerMessages('rails', words);

/** A bell with its knob and clapper: readable from its shape. */
const BELL = 'M12 3.5v2M6 17c0-9 2-11 6-11s6 2 6 11M4 17h16M10 20a2 2 0 0 0 4 0';
/** A finger that moved further than this pulls the bell, in pixels. */
const PULL = 8;
/** A tap so near the rails, in tiles, moves the chosen stop there. */
const ON_RAILS = 1.5;
/** So near that two round buttons would touch, in pixels. */
const APART = 72;
/** How far along the rails an arrow key moves a stop, in tiles. */
const HOP = 2;
/** Half a bell, which covers no button (ui/play/free.js). */
const HALF = 30;
const ROUND = { left: HALF, right: HALF, up: HALF, down: HALF };

/** The middle of the platform of a stop, in tiles. @returns {[number, number]} */
function platformMiddle({ platform }) {
  const sum = (part) => platform.reduce((total, tile) => total + part(tile), 0) / platform.length + 0.5;
  return [sum((tile) => tile % N), sum((tile) => Math.floor(tile / N))];
}

/** The middle of the spots of a line. @param {[number, number][]} spots @returns {[number, number]} */
const middleOf = (spots) => [
  spots.reduce((sum, [x]) => sum + x, 0) / spots.length,
  spots.reduce((sum, [, y]) => sum + y, 0) / spots.length,
];

function bellButton(n) {
  const node = document.createElement('button');
  node.setAttribute('class', 'rail-bell round-tool');
  node.setAttribute('type', 'button');
  node.setAttribute('data-key', `bell-${n}`);
  node.setAttribute('aria-label', t('rails.bell', { n: n + 1 }));
  node.setAttribute('aria-pressed', 'false');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'line-art');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', BELL);
  svg.append(line);
  node.append(svg);
  return node;
}

/**
 * @param {Desk} desk
 * @param {{ steps: ReturnType<typeof import('./building-lines.js').createSteps>,
 *   marks: ReturnType<typeof import('../input/marks.js').createMarks>,
 *   ask: (what: Ask, sound?: any) => boolean, pause: () => void, resume: () => void, dark: () => void,
 *   close: () => void }} hands `close`: puts the strip away
 */
export function createRails(desk, { steps, marks, ask, pause, resume, dark, close: shut }) {
  /** The train that was tapped, with its bells. @type {{ id: number, rails: any, bells: any[], picked: number|null }|null} */
  let open = null;
  /** The finger on a bell. @type {{ pointer: number, n: number, from: [number, number], at: [number, number]|null }|null} */
  let pull = null;
  /** The rails under the finger, and the line that it has drawn so far. */
  let ghost = null;
  let drawn = null;
  let frame = 0;

  const live = () => (desk.park.state.trains ?? []).filter((train) => train.until === undefined);

  /** What the finger has drawn, and the rails that would come of it. */
  function show() {
    if (drawn) desk.view.ghost(ghost ? { line: drawn, train: ghost } : { line: drawn });
    else if (ghost) desk.view.ghost({ train: ghost });
    else dark();
  }

  function clear() {
    ghost = null;
    drawn = null;
    dark();
  }

  const honour = createHonour(desk, { close: shut, busy: () => drawn !== null });

  /** Lays this train, and what was made is shown off. */
  function put(what) {
    const before = live().map((train) => train.id);
    const done = ask(what);
    resume();
    const made = done && live().find((train) => !before.includes(train.id));
    if (made) honour.show(made);
  }

  const offer = createOffer(desk, {
    steps,
    see: honour.see,
    light(train) {
      ghost = train;
      drawn = null;
      show();
    },
    lay(line) {
      put({ do: 'train', line });
    },
  });

  /** The rails before their stops are made: something lies under the finger at once. */
  function roughly({ way, closed }) {
    if (ghost) return;
    ghost = { way, closed, stops: [] };
    show();
  }

  const lightUp = (answer) => {
    ghost = answer.ok ? answer.train ?? null : null;
    show();
  };

  /** A line of a finger. @param {[number, number][]} spots in tiles @param {boolean} done whether it let go */
  function stroke(spots, done) {
    const line = thinned(spots);
    /** @type {Ask} */
    const what = { do: 'train', line };
    offer.drop();
    if (!done) {
      if (open) close();
      pause();
      drawn = line;
      show();
      steps.want(what, lightUp, roughly);
      return;
    }
    drawn = line;
    show();
    steps.finish(what, (answer) => {
      clear();
      if (answer.ok === false && answer.instead) {
        resume();
        // Pip speaks of what is offered; only when nothing can be, of what was in the way.
        offer.make(answer.instead, middleOf(line), (shown) => desk.say('refused', shown ? 'train-offer' : answer.why));
        return;
      }
      put(what);
    }, roughly);
  }

  /** Each bell over its stop, or under the finger that pulls it. */
  function follow() {
    frame = 0;
    if (!open) return;
    const free = freeOf(desk.ui.root);
    open.bells.forEach((node, n) => {
      const want = pull?.n === n && pull.at ? pull.at : desk.painter.toScreen(...platformMiddle(open.rails.stops[n]), 0.8);
      // Under the finger it goes where the finger goes.
      const [left, top] = pull?.n === n && pull.at ? want : free.spot(want, ROUND);
      node.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px) translate(-50%, -50%)`;
    });
    frame = window.requestAnimationFrame(follow);
  }

  function close() {
    offer.drop();
    if (!open) return;
    for (const node of open.bells) node.remove();
    open = null;
    pull = null;
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    steps.stop();
    marks.bin();
    clear();
  }

  const stopAt = (n, x, y) => /** @type {Ask} */ ({ do: 'stop', id: open.id, stop: n, x, y });

  /** Does what is lit under a bell; the train stays open, under its new number if it has one. */
  function move(what, key = false) {
    const { id } = open;
    const before = live().map((train) => train.id);
    const [tx, ty] = [what.x, what.y];
    close();
    const done = ask(what);
    const made = live().find((train) => !before.includes(train.id))?.id ?? id;
    if (done) openOn(made, [tx, ty]);
    else resume();
    if (key) open?.bells[what.stop]?.focus?.();
  }

  function pick(n) {
    open.picked = open.picked === n ? null : n;
    open.bells.forEach((node, i) => node.setAttribute('aria-pressed', String(open.picked === i)));
  }

  function listen(node, n) {
    node.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      node.setPointerCapture?.(event.pointerId);
      pull = { pointer: event.pointerId, n, from: [event.clientX, event.clientY], at: null };
    });
    node.addEventListener('pointermove', (event) => {
      if (pull?.pointer !== event.pointerId) return;
      if (!pull.at && Math.hypot(event.clientX - pull.from[0], event.clientY - pull.from[1]) < PULL) return;
      pull.at = [event.clientX, event.clientY];
      steps.want(stopAt(n, ...desk.painter.toTile(...pull.at)), lightUp);
    });
    node.addEventListener('pointerup', (event) => {
      if (pull?.pointer !== event.pointerId) return;
      const { at } = pull;
      if (!at) {
        pull = null;
        pick(n);
        return;
      }
      const what = stopAt(n, ...desk.painter.toTile(event.clientX, event.clientY));
      steps.finish(what, () => open && move(what));
    });
    node.addEventListener('pointercancel', () => {
      pull = null;
      steps.stop();
      clear();
    });
    // From the keyboard there is no pointer: Enter picks the bell, the arrows move its stop.
    node.addEventListener('click', (event) => {
      if (!event.detail) pick(n);
    });
    node.addEventListener('keydown', (event) => {
      const way = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (!way) return;
      event.preventDefault();
      const at = pointAt(open.rails.line, open.rails.stops[n].s + way * HOP, { x: 0, y: 0 });
      move(stopAt(n, at.x, at.y), true);
    });
  }

  /** Over the point that was tapped, beside a bell that stands there already: its place on the screen. */
  function binAt(tx, ty) {
    const [from, y] = desk.painter.toScreen(tx, ty, 2);
    let x = from;
    for (const stop of open?.rails.stops ?? []) {
      const [bx, by] = desk.painter.toScreen(...platformMiddle(stop), 0.8);
      // The bin stands on its point: its middle is half a button above it.
      if (Math.abs(x - bx) < APART && Math.abs(y - APART / 2 - by) < APART) x = bx + (x < bx ? -APART : APART);
    }
    return /** @type {[number, number]} */ ([x, y]);
  }

  /**
   * A bell at each stop of this train and the bin over the point that was tapped.
   * @returns {boolean} false when there is no such train
   */
  function openOn(id, [tx, ty]) {
    const train = live().find((other) => other.id === id);
    if (!train) return false;
    close();
    pause();
    const rails = readTrain(train, desk.park.state.paths);
    open = { id, rails, bells: rails.stops.map((_, n) => bellButton(n)), picked: null };
    open.bells.forEach((node, n) => {
      listen(node, n);
      desk.ui.root?.append?.(node);
    });
    marks.bin({
      at: () => binAt(tx, ty),
      label: t('input.remove'),
      onRemove: () => {
        if (open?.id !== id) return;
        close();
        ask({ do: 'remove', id }, 'remove');
        resume();
      },
    });
    follow();
    return true;
  }

  /** How far [x, y] is from these rails. */
  function fromRails({ line }, x, y) {
    let best = Infinity;
    for (let k = 0; k <= line.n; k++) best = Math.min(best, Math.hypot(line.x[k] - x, line.y[k] - y));
    return best;
  }

  return {
    get isOpen() { return open !== null; },
    get openId() { return open?.id ?? null; },
    stroke,
    open: openOn,
    close,
    /** Another park, or none. */
    reset() {
      close();
      honour.reset();
    },
    /** Nothing is offered any more: the finger is busy with something else. */
    drop: offer.drop,
    /**
     * A tap on the park. It moves the chosen stop, opens a train, or puts the open one away.
     * @returns {boolean} whether the tap was meant for a train
     */
    tap(sx, sy) {
      const [x, y] = desk.painter.toTile(sx, sy);
      if (offer.tap((rails) => fromRails(rails, x, y) < ON_RAILS)) return true;
      offer.drop();
      if (open && open.picked !== null && fromRails(open.rails, x, y) < ON_RAILS) {
        move(stopAt(open.picked, x, y));
        return true;
      }
      const hit = desk.view.hit(sx, sy);
      if (hit?.kind === 'train' && openOn(hit.n, [x, y])) {
        desk.audio.sfx('pick');
        return true;
      }
      if (!open) return false;
      close();
      resume();
      return true;
    },
    /** A tap beside the train, on its rails or a platform: a finger never has to aim. @returns {boolean} */
    tapRails(sx, sy) {
      const [x, y] = desk.painter.toTile(sx, sy);
      const near = live().find((train) => fromRails(readTrain(train, desk.park.state.paths), x, y) < ON_RAILS);
      if (!near || !openOn(near.id, [x, y])) return false;
      desk.audio.sfx('pick');
      return true;
    },
  };
}
