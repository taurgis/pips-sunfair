/** @file Which parts of the rides in view are sent to the graphics chip at all. A ride is larger than its middle: much of
 * one at the edge of the screen lies outside it, and every triangle that is sent costs, whether it is seen or not. Each
 * part is taken as the ball round its shape, so nothing that could show is left out. */
import { HEIGHT_PX } from '../../shared/iso.js';

/** Drawn pixels round the screen that still count: an ink line reaches one pixel, and whole pixels another. */
const EDGE = 4;
/**
 * How far a ball of one tile reaches in a picture: a tile's length straight across the screen, and by the slant of the
 * view as far up and down.
 */
export const BALL = 32 * Math.SQRT2;
/** Laid flat as a shadow it reaches half as far up and down. */
const UP_FLAT = 16 * Math.SQRT2;

export function createCull() {
  let left = 0, top = 0, right = 0, bottom = 0, scale = 1, fallX = 0, fallZ = 0, stretch = 1;
  /** The middle of the last ball asked for, from the middle of its ride, in tiles. */
  let x = 0, h = 0, z = 0;

  function middle(poses, at, centre) {
    const { 0: a, 1: b, 2: c } = centre; // not as a list: that makes something each time
    x = poses[at] * a + poses[at + 1] * b + poses[at + 2] * c + poses[at + 3];
    h = poses[at + 4] * a + poses[at + 5] * b + poses[at + 6] * c + poses[at + 7];
    z = poses[at + 8] * a + poses[at + 9] * b + poses[at + 10] * c + poses[at + 11];
  }

  const near = (sx, sy, rx, ry) => sx + rx >= left && sx - rx <= right && sy + ry >= top && sy - ry <= bottom;

  return {
    /**
     * The picture that is drawn now, and where shadows fall: tiles along x and y for each tile of height.
     * @param {{ scale: number, left: number, top: number, width: number, height: number }} out
     */
    frame(out, sx, sz) {
      left = out.left - EDGE;
      top = out.top - EDGE;
      right = out.left + out.width + EDGE;
      bottom = out.top + out.height + EDGE;
      scale = out.scale;
      fallX = sx;
      fallZ = sz;
      stretch = Math.sqrt(1 + sx * sx + sz * sz);
    },
    /**
     * Whether a part can be seen: its pose stands in `poses` from `at`, and the middle of its ride is drawn at
     * `originX`, `originY`.
     */
    seen(poses, at, shape, originX, originY) {
      middle(poses, at, shape.centre);
      const r = shape.radius * scale;
      return near(originX + (x - z) * 32 * scale, originY + ((x + z) * 16 - h * HEIGHT_PX) * scale, r * BALL, r * BALL);
    },
    /** Whether its shadow can be seen. */
    casts(poses, at, shape, originX, originY) {
      middle(poses, at, shape.centre);
      const gx = x + h * fallX, gz = z + h * fallZ;
      const r = shape.radius * stretch * scale;
      return near(originX + (gx - gz) * 32 * scale, originY + (gx + gz) * 16 * scale, r * BALL, r * UP_FLAT);
    },
  };
}
