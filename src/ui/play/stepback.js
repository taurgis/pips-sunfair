/**
 * @file Stepping back (docs/screen.md): while a finger pushes the park, draws or carries something, all but the tray
 * fades and lets the finger through. Once it is lifted the buttons answer again, also while they are still faint: else
 * a child who grabs the sun at once would push the park instead. After a while without a touch the buttons at the top
 * fade to half. Nothing goes away, and with the keyboard nothing fades.
 */
import './stepback.css';

/** A finger that moved further than this pushes, draws or carries: the same as input/ calls a tap. */
const SLOP = 10;
/** So long after the last finger left the buttons are back, and so long without a touch they rest, in ms. */
export const BACK = 500;
export const IDLE = 10_000;

/** A timer that keeps no test waiting. */
const later = (run, ms) => {
  const id = /** @type {any} */ (setTimeout(run, ms));
  id?.unref?.();
  return id;
};

/**
 * @param {any} root the play screen
 * @param {any} [doc] the fingers are heard here, on their way to the park
 */
export function createStepBack(root, doc = globalThis.document) {
  if (globalThis['__diag'] === 'nostepback') return { dispose() {} };
  /** Where each finger on the park landed. @type {Map<number, [number, number]>} */
  const down = new Map();
  let back = null;
  let answering = null;
  let resting = null;

  function wake() {
    clearTimeout(resting);
    root.classList.remove('play--idle');
  }

  function rest() {
    wake();
    resting = later(() => root.classList.add('play--idle'), IDLE);
  }

  function land(event) {
    wake();
    // The park is the canvas: a finger on a button or a card pushes nothing.
    if (event.target?.tagName === 'CANVAS') down.set(event.pointerId, [event.clientX, event.clientY]);
  }

  function move(event) {
    const from = down.get(event.pointerId);
    if (!from || Math.hypot(event.clientX - from[0], event.clientY - from[1]) < SLOP) return;
    clearTimeout(back);
    clearTimeout(answering);
    root.classList.add('play--away');
    root.classList.add('play--through');
  }

  function lift(event) {
    rest();
    if (!down.delete(event.pointerId) || down.size) return;
    clearTimeout(back);
    clearTimeout(answering);
    // Not before this lift is over: input/ asks what lies where the finger left, and a button there is off the park.
    answering = later(() => root.classList.remove('play--through'), 0);
    back = later(() => root.classList.remove('play--away'), BACK);
  }

  /** Whoever uses keys needs to see where they are. */
  function keys() {
    wake();
    clearTimeout(back);
    down.clear();
    root.classList.remove('play--away');
    root.classList.remove('play--through');
  }

  const off = String(globalThis['__diag']);
  const heard = { pointerdown: land, pointermove: move, pointerup: lift, pointercancel: lift, keydown: keys };
  for (const [type, listener] of Object.entries(heard)) if (off !== 'nolisten') doc?.addEventListener?.(type, listener, true);
  if (off !== 'noidle') rest();

  return {
    dispose() {
      clearTimeout(back);
      clearTimeout(answering);
      clearTimeout(resting);
      for (const [type, listener] of Object.entries(heard)) doc?.removeEventListener?.(type, listener, true);
    },
  };
}
