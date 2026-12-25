/**
 * @file Where the child looks, in pixels: which of the three sizes of picture is used, how large the drawn picture is, which
 * side the island is seen from, and from a tile to the screen and back. The park is drawn at the size of its pixels and
 * enlarged at the end.
 */
import { N, fromPixel, toPixel } from '../../shared/iso.js';

/** The view turns about the middle of the island. */
const MIDDLE = N / 2;

/**
 * For each quality: from which zoom on the large and the middle size are used, and how sharp the screen is taken. A weaker
 * device draws far fewer pixels and nothing else changes.
 */
export const QUALITIES = Object.freeze({
  high: { large: 0.75, middle: 0.37, ratio: 2 },
  middle: { large: 1.05, middle: 0.37, ratio: 2 },
  low: { large: 1.5, middle: 0.55, ratio: 1.5 },
});

/** @param {number} zoom CSS pixels for one large pixel @param {keyof typeof QUALITIES} quality @returns {0|1|2} */
export function levelOf(zoom, quality) {
  const { large, middle } = QUALITIES[quality];
  return zoom >= large ? 0 : zoom >= middle ? 1 : 2;
}

export function createView() {
  const camera = { x: 32, y: 40, zoom: 0.5 };
  const size = { width: 1, height: 1, ratio: 1 };
  /** The frame as it is drawn: written by `aim`, read by everybody. */
  const out = { level: 0, scale: 1, enlarge: 1, width: 1, height: 1, left: 0, top: 0, x: 0, y: 0 };

  /**
   * How far the island is turned, in quarters, 0 to under 4, with its cosine and sine; whole quarters exactly. One quarter
   * turns what looks south to look east, as `turnDir` (shared/catalog/facing.js) does.
   */
  const turned = { quarters: 0, cos: 1, sin: 0 };

  /** @returns {[number, number]} where a place of the park lies on the island as it is turned */
  const seen = (x, y) => {
    const dx = x - MIDDLE, dy = y - MIDDLE;
    return [MIDDLE + turned.cos * dx + turned.sin * dy, MIDDLE - turned.sin * dx + turned.cos * dy];
  };

  /** @returns {[number, number]} the place of the park that is seen there */
  const back = (x, y) => {
    const dx = x - MIDDLE, dy = y - MIDDLE;
    return [MIDDLE + turned.cos * dx - turned.sin * dy, MIDDLE + turned.sin * dx + turned.cos * dy];
  };

  const toScreen = (x, y, height = 0) => {
    const [px, py] = toPixel(...seen(x, y), height);
    const [cx, cy] = toPixel(...seen(camera.x, camera.y));
    return /** @type {[number, number]} */ ([size.width / 2 + (px - cx) * camera.zoom, size.height / 2 + (py - cy) * camera.zoom]);
  };

  return {
    camera,
    size,
    out,
    turned,
    seen,
    back,
    /** @param {number} quarters any number; between two while the view turns */
    turn(quarters) {
      const q = ((quarters % 4) + 4) % 4;
      const whole = Number.isInteger(q);
      turned.quarters = q;
      turned.cos = whole ? [1, 0, -1, 0][q] : Math.cos((q * Math.PI) / 2);
      turned.sin = whole ? [0, 1, 0, -1][q] : Math.sin((q * Math.PI) / 2);
    },
    toScreen,
    toTile(sx, sy) {
      const [cx, cy] = toPixel(...seen(camera.x, camera.y));
      return back(...fromPixel(cx + (sx - size.width / 2) / camera.zoom, cy + (sy - size.height / 2) / camera.zoom));
    },
    /**
     * The drawn picture for the camera: `level` 0 to 2 and its `scale`; `enlarge` CSS pixels for a drawn pixel; `width`,
     * `height` of the drawn picture; `left`, `top` the drawn pixel at its corner; `x`, `y` where the screen begins inside it.
     * @param {keyof typeof QUALITIES} quality
     */
    aim(quality) {
      out.level = levelOf(camera.zoom, quality);
      out.scale = 1 / (1 << out.level);
      out.enlarge = camera.zoom / out.scale;
      const wide = size.width / out.enlarge;
      const high = size.height / out.enlarge;
      out.width = Math.ceil(wide) + 2;
      out.height = Math.ceil(high) + 2;
      const [cx, cy] = toPixel(...seen(camera.x, camera.y));
      const x = cx * out.scale - wide / 2;
      const y = cy * out.scale - high / 2;
      out.left = Math.floor(x);
      out.top = Math.floor(y);
      out.x = x - out.left;
      out.y = y - out.top;
      return out;
    },
  };
}
