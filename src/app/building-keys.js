/**
 * @file Building with the keyboard: a marker walks over the tiles, and what a finger would do at its place is
 * done with Enter. Everything that it does goes through the same hands as the fingers' (app/building.js).
 */
import { N } from '../shared/iso.js';
import { announceAt } from './water-light.js';

/** @typedef {import('./game.js').Desk} Desk */

const ARROWS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/**
 * @param {Desk} desk
 * @param {ReturnType<typeof import('../input/marks.js').createMarks>} marks
 * @param {any} hands what building.js does for fingers
 */
export function createKeyboard(desk, marks, hands) {
  /** The tile the marker stands on. @type {[number, number]|null} */
  let cursor = null;
  /** The tiles of a line that is being drawn. @type {[number, number][]|null} */
  let pen = null;

  const middle = () => /** @type {[number, number]} */ ([cursor[0] + 0.5, cursor[1] + 0.5]);
  const onScreen = () => desk.painter.toScreen(...middle());

  function show() {
    const [x, y] = cursor;
    marks.cursor(() => [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([u, v]) => desk.painter.toScreen(u, v)));
    // The view comes along when the marker walks out of the middle half.
    const [sx, sy] = onScreen();
    const off = (value, size) => value < size * 0.25 || value > size * 0.75;
    if (off(sx, window.innerWidth) || off(sy, window.innerHeight)) desk.camera.centre(...middle());
  }

  function hide() {
    marks.cursor();
    cursor = null;
  }

  /** An arrow goes the same way over the screen, whatever side is seen. */
  function inPark(dx, dy) {
    const [from, to] = [desk.painter.back?.(0, 0) ?? [0, 0], desk.painter.back?.(dx, dy) ?? [dx, dy]];
    return [Math.round(to[0] - from[0]), Math.round(to[1] - from[1])];
  }

  function walk(dx, dy) {
    if (!cursor) cursor = hands.start() ?? [Math.floor(desk.camera.value.x), Math.floor(desk.camera.value.y)];
    else {
      const [across, down] = inPark(dx, dy);
      cursor = [Math.max(0, Math.min(N - 1, cursor[0] + across)), Math.max(0, Math.min(N - 1, cursor[1] + down))];
    }
    show();
    if (hands.drawing()) announceAt(desk, cursor);
    if (hands.inHand()) hands.light(...middle());
    else if (pen) {
      pen.push(middle());
      hands.lay(pen, false);
    }
  }

  /** Enter while a line can be drawn: the first one starts it, the second one lays it. */
  function draw() {
    if (!pen) {
      pen = [middle()];
      hands.lay(pen, false);
    } else {
      const line = pen;
      pen = null;
      hands.lay(line, true);
    }
  }

  function enter() {
    if (!cursor) walk(0, 0);
    else if (hands.doomed()) hands.remove();
    else if (hands.inHand()) {
      const at = hands.putAt(...middle());
      // The nearest place may be beside the marker: it walks there, so that Enter picks up what was put down.
      if (at && !hands.inHand()) {
        cursor = [Math.floor(at[0]), Math.floor(at[1])];
        show();
      }
    }
    else if (hands.drawing()) draw();
    else hands.enter(...onScreen());
  }

  return {
    hide,
    /** A line that was being drawn is given up. */
    forget() {
      pen = null;
    },
    /** @param {string} name see `FingerCallbacks.onKey` */
    key(name) {
      if (ARROWS[name]) walk(...ARROWS[name]);
      else if (name === 'enter') enter();
      else if (name === 'remove') hands.scrap(cursor ? onScreen() : null);
      else if (name === 'escape') {
        hands.letGo(Boolean(pen));
        hide();
      }
    },
  };
}
