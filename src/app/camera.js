/** @file Where the child looks: the tile in the middle of the screen, and how close. */
import { N, fromPixel, toPixel } from '../shared/iso.js';
import { framed } from './framing.js';

/** Seen at the start: the avenue inside the gate, with open land all round. */
const START = { x: 32, y: 50 };
/** An upright phone is too narrow to see the gate and Pip from there: the first morning opens nearer to them (docs/onboarding.md). */
const BY_THE_GATE = { x: 27.75, y: 54.75 };
/** Where the first morning of a park opens on such a screen, or nothing: where every park opens. */
/** A tall phone sees so far up that the head of a giant above the clouds would stick in as a loose piece: it opens closer. */
const BY_THE_GATE_TALL = { x: 29.4, y: 55.3, zoom: 0.85 };
export const firstView = (width, height) => {
  if (width >= 600 || height <= width) return undefined;
  return height < 860 ? BY_THE_GATE : BY_THE_GATE_TALL;
};
const CLOSEST = 1.6;
const FARTHEST = 0.2;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/**
 * @param {((x: number, y: number) => boolean)|null} [land] what is worth looking at, for `framed`
 * @param {Pick<import('../contracts.js').Painter, 'seen'|'back'>} [round] where a place lies in a turned view, and back
 */
export function createCamera(land = null, round = {}) {
  const value = { x: START.x, y: START.y, zoom: 0.5 };
  const screen = { width: 0, height: 0 };

  /** To the flat picture as it is seen now, and back. */
  const seen = (x, y) => round.seen?.(x, y) ?? [x, y];
  const back = (x, y) => /** @type {[number, number]} */ (round.back?.(x, y) ?? [x, y]);
  const pixel = (x, y) => { const [u, v] = seen(x, y); return toPixel(u, v); };
  const tile = (px, py) => back(...fromPixel(px, py));

  function centre(x, y) {
    value.x = clamp(x, 0, N);
    value.y = clamp(y, 0, N);
  }

  /** The point of the flat picture in the middle, moved by so many screen pixels at this zoom. */
  function shift(dx, dy) {
    const [px, py] = pixel(value.x, value.y);
    centre(...tile(px + dx / value.zoom, py + dy / value.zoom));
  }

  return {
    value,
    centre,
    /**
     * Where the middle has to be so that a place is seen with as much open land round it as can be.
     * @param {number} x @param {number} y @returns {[number, number]}
     */
    framed(x, y) {
      if (!land || !screen.height) return [x, y];
      const [u, v] = seen(x, y);
      const at = framed([u, v], { width: screen.width / value.zoom, height: screen.height / value.zoom }, (a, b) => land(...tile(...toPixel(a, b))));
      return tile(...toPixel(...at));
    },
    /**
     * A new visit starts at the same place, closer on a tablet; `at`: the place of a park that has one of its own.
     * @param {number} width @param {number} [height] @param {{ x: number, y: number, zoom?: number }} [at]
     */
    home(width, height = 0, at = START) {
      Object.assign(screen, { width, height });
      // A wide screen comes closer, so that it shows no more of the clouds round the meadow.
      value.zoom = at.zoom ?? (width < 700 ? 0.7 : Math.min(1.5, Math.max(1.1, width / 930)));
      centre(at.x, at.y);
    },
    /**
     * What is in the middle of the screen is shown in the middle of this part of it instead: where no button is.
     * @param {{ left: number, right: number, top: number, bottom: number }} box
     */
    within(box) {
      shift((screen.width - box.left - box.right) / 2, (screen.height - box.top - box.bottom) / 2);
    },
    /**
     * A finger pushes the park: what was under it stays under it. Says how far the picture went, less at the rim.
     * @returns {[number, number]}
     */
    pan(dx, dy) {
      const [px, py] = pixel(value.x, value.y);
      shift(-dx, -dy);
      const [qx, qy] = pixel(value.x, value.y);
      return [(px - qx) * value.zoom, (py - qy) * value.zoom];
    },
    /** @param {number} factor @param {number} fromMiddleX screen pixels from the middle to the fingers @param {number} fromMiddleY */
    zoom(factor, fromMiddleX = 0, fromMiddleY = 0) {
      shift(fromMiddleX, fromMiddleY);
      value.zoom = clamp(value.zoom * factor, FARTHEST, CLOSEST);
      shift(-fromMiddleX, -fromMiddleY);
    },
    /**
     * Turns the view in `run`: what lies under a point of the screen stays there.
     * @param {number} fromMiddleX @param {number} fromMiddleY @param {() => void} run
     */
    around(fromMiddleX, fromMiddleY, run) {
      shift(fromMiddleX, fromMiddleY);
      run();
      shift(-fromMiddleX, -fromMiddleY);
    },
  };
}
