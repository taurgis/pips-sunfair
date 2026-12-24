/** @file Where the child looks: the tile in the middle of the screen, and how close. */
import { N, fromPixel, toPixel } from '../shared/iso.js';

/** Seen at the start: the end of the avenue, where the first ride stands. */
const START = { x: 32, y: 41 };
const CLOSEST = 1.6;
const FARTHEST = 0.2;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function createCamera() {
  const value = { x: START.x, y: START.y, zoom: 0.5 };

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
    /** A new visit starts at the same place, closer on a tablet. @param {number} width of the screen */
    home(width) {
      value.zoom = width < 700 ? 0.5 : 0.8;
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
