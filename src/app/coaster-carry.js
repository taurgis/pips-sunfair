/**
 * @file A coaster that found no room where it was drawn, in the child's hand (docs/rides/coaster.md): red on the spot, with
 * crosses on what is in the way. A finger on it takes it along and a tap puts it elsewhere, as with any ride; where it fits
 * it is laid as soon as the finger lets go. What is asked each time is the same line, whole tiles further.
 */
import { t } from '../i18n/index.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {[number, number][]} Line */
/** @typedef {[number, number]} Shift whole tiles that the line has been moved */

/** So near to its rails or its station a finger means the coaster, in pixels. */
const NEAR = 36;
/** What Pip says while it is red. */
const WHY = 'coaster-carry';

const same = ([a, b], [c, d]) => a === c && b === d;

/** The same rails so many tiles further, only to be drawn. */
const further = (coaster, [dx, dy]) => (dx || dy
  ? { ...coaster, x: coaster.x.map((u) => u + dx), y: coaster.y.map((v) => v + dy), base: undefined }
  : coaster);

/**
 * @param {Desk} desk
 * @param {{ steps: ReturnType<typeof import('./building-lines.js').createSteps>,
 *   marks: ReturnType<typeof import('../input/marks.js').createMarks>,
 *   ask: (line: Line) => import('../contracts.js').Ask, lay: (line: Line) => boolean, changed: () => void }} hands
 *   `ask`: the question for a line; `lay`: lays the coaster of this line; `changed`: it came into the hand, or left it
 */
export function createCarry(desk, { steps, marks, ask, lay, changed }) {
  /**
   * `at`: where it is shown. `left`: where the finger let go of it last. `answer`: of the park for `at`, null while it is
   * worked out; `seen`: the last that came, which is shown meanwhile, moved along.
   * @type {{ line: Line, middle: [number, number], at: Shift, left: Shift, answer: any, seen: any, seenAt: Shift }|null}
   */
  let held = null;
  /** The finger that holds it: the tile it landed on and where the coaster was then. @type {{ tile: [number, number], at: Shift }|null} */
  let grip = null;

  const moved = ([dx, dy]) => /** @type {Line} */ (held.line.map(([x, y]) => [x + dx, y + dy]));
  const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => desk.painter.toScreen(u, v));

  /** The rails and the station as they are shown: of the answer, or of the last one, moved along until it comes. */
  function shown() {
    const answer = held.answer ?? held.seen;
    const on = held.answer ? [0, 0] : [held.at[0] - held.seenAt[0], held.at[1] - held.seenAt[1]];
    const lot = answer.ok ? answer.lot : answer.spot;
    return {
      fits: answer.ok,
      lot: { ...lot, x: lot.x + on[0], y: lot.y + on[1] },
      blocked: held.answer && !answer.ok ? answer.blocked : [],
      coaster: further(answer.coaster, /** @type {Shift} */ (on)),
    };
  }

  /** Takes in what the park says of it where it is now. @returns {boolean} whether it was news about this place */
  function hear(of, at, answer) {
    if (held !== of || !same(at, held.at) || (!answer.ok && !answer.coaster)) return false;
    Object.assign(held, { answer, seen: answer, seenAt: at });
    show();
    return true;
  }

  function show() {
    const { fits, lot, blocked, coaster } = shown();
    const { x, y, w, h } = lot;
    desk.view.ghost({ kind: 'coaster', x, y, fits, coaster });
    marks.lot(() => corners(x, y, w, h), fits, false, () => blocked.map(([u, v]) => corners(u, v, 1, 1)));
    desk.warn?.(fits ? '' : WHY);
  }

  /** The buttons by it: only the bin, which gives the drawing up. */
  function bin() {
    marks.tools({
      box: () => {
        const { x, y, w, h } = shown().lot;
        const points = corners(x, y, w, h);
        const [xs, ys] = [points.map(([u]) => u), points.map(([, v]) => v)];
        return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
      },
      tools: [{ name: 'remove', label: t('input.remove'), run: () => { desk.audio.sfx('remove'); close(); } }],
    });
  }

  function close() {
    if (!held) return;
    held = null;
    grip = null;
    steps.stop();
    marks.lot();
    marks.tools();
    desk.view.ghost(null);
    desk.warn?.();
    changed();
  }

  /** Lays the coaster where it is shown; it stays in the hand if the park says no after all. */
  function settle() {
    const line = moved(held.at);
    const was = held;
    close();
    if (lay(line)) return;
    held = was;
    changed();
    show();
    bin();
  }

  /** It is shown so many tiles further, and the park is asked about that. @param {Shift} at */
  function look(at) {
    if (same(at, held.at)) return;
    held.at = at;
    held.answer = null;
    show();
    const of = held;
    steps.want(ask(moved(at)), (answer) => hear(of, at, answer), undefined, performance.now());
  }

  /** The tile that the middle of the line lay on as it was drawn. @returns {Shift} */
  const home = () => [Math.floor(held.middle[0]), Math.floor(held.middle[1])];
  /** The shift that puts the middle of the line on this tile. @returns {Shift} */
  const centred = ([tx, ty]) => [Math.floor(tx) - home()[0], Math.floor(ty) - home()[1]];

  /** Whether a point of the screen is on the coaster: on its station, or beside its rails or their shadow. */
  function on(sx, sy) {
    const { lot, coaster } = shown();
    const [tx, ty] = desk.painter.toTile(sx, sy);
    if (tx >= lot.x && tx < lot.x + lot.w && ty >= lot.y && ty < lot.y + lot.h) return true;
    const { n, x, y, h } = coaster;
    for (let i = 0; i < n; i += 3) {
      for (const high of [h[i], 0]) {
        const [u, v] = desk.painter.toScreen(x[i], y[i], high);
        if (Math.hypot(u - sx, v - sy) <= NEAR) return true;
      }
    }
    return false;
  }

  /** The finger let go: laid where it fits, and else it stays there, red. */
  function release() {
    grip = null;
    if (!held) return;
    if (held.answer) {
      if (held.answer.ok) settle();
      else held.left = held.at;
      return;
    }
    const of = held;
    const { at } = held;
    steps.finish(ask(moved(at)), (answer) => {
      if (hear(of, at, answer)) release();
    });
  }

  return {
    get holds() { return held !== null; },
    /** The tile that its middle is on: the marker of the keyboard starts there. @returns {Shift|null} */
    get tile() { return held && [home()[0] + held.at[0], home()[1] + held.at[1]]; },
    /** Takes the coaster of a line that found no room into the hand. @param {Line} line @param {any} answer the park's no */
    open(line, answer) {
      const xs = line.map(([x]) => x);
      const ys = line.map(([, y]) => y);
      const middle = /** @type {[number, number]} */ ([(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]);
      held = { line, middle, at: [0, 0], left: [0, 0], answer, seen: answer, seenAt: [0, 0] };
      changed();
      show();
      bin();
    },
    close,
    /** A finger or the mouse over the park. @param {number} sx @param {number} sy @param {boolean} dragged whether it moved */
    hover(sx, sy, dragged) {
      const tile = desk.painter.toTile(sx, sy);
      if (!dragged) {
        // on the coaster it takes hold of it where it is; beside it, it comes there
        grip = on(sx, sy) ? { tile, at: held.at } : null;
        if (!grip) look(centred(tile));
        return;
      }
      look(grip ? [grip.at[0] + Math.round(tile[0] - grip.tile[0]), grip.at[1] + Math.round(tile[1] - grip.tile[1])] : centred(tile));
    },
    place: release,
    grab: on,
    /** The view was pushed or a second finger landed: back to where it was let go. */
    cancel() {
      grip = null;
      if (held) look(held.left);
    },
    /** The marker of the keyboard is on this tile. @param {number} tx @param {number} ty */
    light(tx, ty) {
      look(centred([tx, ty]));
    },
    /** Enter on this tile. @param {number} tx @param {number} ty */
    putAt(tx, ty) {
      look(centred([tx, ty]));
      release();
    },
  };
}
