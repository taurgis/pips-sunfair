/**
 * @file Fingers on the park. A stand-in until package FI: one finger pushes the view or puts down what is
 * chosen, the wheel zooms. No pinch, no glide and no keyboard yet.
 */

/** A finger that moved less than this tapped. */
const SLOP = 10;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('../contracts/screens.js').FingerCallbacks} callbacks
 * @returns {import('../contracts.js').Fingers}
 */
export function createFingers(canvas, callbacks) {
  let mode = 'look';
  let enabled = true;
  /** @type {{ x: number, y: number, moved: boolean, line: [number, number][] } | null} */
  let finger = null;

  function down(event) {
    if (!enabled || !event.isPrimary) return;
    canvas.setPointerCapture?.(event.pointerId);
    finger = { x: event.clientX, y: event.clientY, moved: false, line: [[event.clientX, event.clientY]] };
    if (mode === 'place') callbacks.onHover(event.clientX, event.clientY);
  }

  function move(event) {
    if (!enabled || !finger || !event.isPrimary) return;
    const dx = event.clientX - finger.x;
    const dy = event.clientY - finger.y;
    if (!finger.moved && Math.hypot(dx, dy) < SLOP) return;
    finger.moved = true;
    if (mode === 'place') callbacks.onHover(event.clientX, event.clientY);
    else if (mode === 'draw') {
      finger.line.push([event.clientX, event.clientY]);
      callbacks.onLine(finger.line, false);
    } else {
      callbacks.onPan(dx, dy);
      finger.x = event.clientX;
      finger.y = event.clientY;
    }
  }

  function up(event) {
    if (!finger || !event.isPrimary) return;
    const { moved, line } = finger;
    finger = null;
    if (!enabled) return;
    if (mode === 'place') callbacks.onPlace(event.clientX, event.clientY);
    else if (mode === 'draw' && moved) callbacks.onLine(line, true);
    else if (!moved) callbacks.onTap(event.clientX, event.clientY);
  }

  function cancel() {
    finger = null;
    callbacks.onCancel();
  }

  function wheel(event) {
    event.preventDefault();
    if (enabled) callbacks.onZoom(event.deltaY < 0 ? 1.1 : 1 / 1.1, event.clientX, event.clientY);
  }

  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel, wheel };
  canvas.style.touchAction = 'none';
  for (const [type, listener] of Object.entries(listeners)) canvas.addEventListener(type, listener, { passive: false });

  return {
    mode(next) {
      mode = next;
      finger = null;
    },
    setEnabled(on) {
      enabled = on;
      finger = null;
    },
    dispose() {
      for (const [type, listener] of Object.entries(listeners)) canvas.removeEventListener(type, listener);
    },
  };
}
