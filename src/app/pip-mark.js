/**
 * @file Pip is found at once when the park is far away: a sign with his face stands over his flag. It stays away
 * while the child is busy with something else, and it goes when the park comes near.
 */
import { FAR } from '../render/pip/frames.js';
import { createSign } from '../ui/pip-mark/index.js';

/** Zoomed out further than this he is small. A visit starts closer (app/camera.js). */
const SMALL = 0.45;
/** The top of his flag, in tiles of height: the small one, and the large one of far away. */
const TOP = { near: 2.3, far: 3.8 };

/** @param {import('./game.js').Desk} desk with its play screen made */
export function createPipMark(desk) {
  /** Made the first time the park is far away; it is shown from the frame after, so that it fades in. */
  let sign = /** @type {ReturnType<typeof createSign>|null} */ (null);
  const at = /** @type {import('../contracts.js').Whereabouts} */ ({});

  return {
    /** On every frame. @param {boolean} quiet the screen has something else to say */
    step(quiet) {
      const { zoom } = desk.camera.value;
      const here = !quiet && zoom < SMALL ? desk.plan?.pip?.(desk.t, at) : null;
      if (!here) {
        sign?.show(null);
        return;
      }
      if (!sign) {
        sign = createSign(desk.ui.root);
        return;
      }
      const [x, y] = desk.painter.toScreen(here.x, here.y, zoom < FAR ? TOP.far : TOP.near);
      sign.show(x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight ? null : [x, y]);
    },
  };
}
