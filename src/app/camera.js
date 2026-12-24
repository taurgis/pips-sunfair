/** @file Where the child looks: the tile in the middle of the screen, and how close. */
import { N, fromPixel, toPixel } from '../shared/iso.js';
import { framed } from './framing.js';

/** Seen at the start: the avenue inside the gate, with open land all round. */
const START = { x: 32, y: 50 };
const CLOSEST = 1.6;
const FARTHEST = 0.2;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** @param {((x: number, y: number) => boolean)|null} [land] what is worth looking at, for `framed` */
export function createCamera(land = null) {
  const value = { x: START.x, y: START.y, zoom: 0.5 };
  const screen = { width: 0, height: 0 };

  function centre(x, y) {
    value.x = clamp(x, 0, N);
    value.y = clamp(y, 0, N);
  }

  /** The point of the flat picture in the middle, moved by so many screen pixels at this zoom. */
  function shift(dx, dy) {
    const [px, py] = toPixel(value.x, value.y);
    centre(...fromPixel(px + dx / value.zoom, py + dy / value.zoom));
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
      return framed([x, y], { width: screen.width / value.zoom, height: screen.height / value.zoom }, land);
    },
    /** A new visit starts at the same place, closer on a tablet. @param {number} width @param {number} [height] */
    home(width, height = 0) {
      Object.assign(screen, { width, height });
      // A wide screen comes closer, so that it shows no more of the clouds round the meadow.
      value.zoom = width < 700 ? 0.7 : Math.min(1.5, Math.max(1.1, width / 930));
      centre(START.x, START.y);
    },
    /** A finger pushes the park: what was under it stays under it. */
    pan(dx, dy) {
      shift(-dx, -dy);
    },
    /** @param {number} factor @param {number} fromMiddleX screen pixels from the middle to the fingers @param {number} fromMiddleY */
    zoom(factor, fromMiddleX = 0, fromMiddleY = 0) {
      shift(fromMiddleX, fromMiddleY);
      value.zoom = clamp(value.zoom * factor, FARTHEST, CLOSEST);
      shift(-fromMiddleX, -fromMiddleY);
    },
  };
}
