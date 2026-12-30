/**
 * @file Fingers on the park. One finger pushes the view, or puts down or draws what is chosen; two zoom and push.
 * A finger held still is a long press. Every finger that lands or leaves at a wrong moment is let go quietly:
 * nothing is ever put down by a second finger that came at once, a resting hand or a finger that slid off the park.
 * A thumb that has lain still for a while does not count: another finger taps as if it were alone, and as soon as either
 * of the two moves they are two fingers, to zoom and turn with.
 *
 * With something in the hand a tap puts it down and a finger that slides pushes the park, as it does with empty hands. It
 * carries only what it landed on (`onGrab`), or after it lay still for a long press: then what is lit comes along.
 * A finger that carries or draws near the edge of the screen takes the park along (edge.js).
 *
 * In `place` mode `onHover` says what should light up and `onPlace` is always given the point of the last
 * `onHover`, never where the finger happened to leave the glass. `dragged`: the finger moved.
 */
import './input.css';
import { onLocale, registerMessages, t } from '../i18n/index.js';
import { createEdge } from './edge.js';
import { createGlide } from './glide.js';
import { createKeys } from './keys.js';
import messages from './messages.js';
import { clamp, distance, groundAngle, onPark, onTheGrass, pageClock, turned } from './tools.js';

registerMessages('input', messages);

/** A finger that moved less than this has not moved yet: what it carries or draws stays where it is. */
const SLOP = 10;
/** A tap on the park may slide this far: small fingers do. Only then the finger pushes it, with full or empty hands. */
const PUSH = 24;
/** So long a finger has to stay for a long press, in ms. */
const HOLD_MS = 550;
/** The lit place holds still while a finger trembles within this. */
const STEADY = 8;
/** A line gets a new point when the finger is this far from the last one. */
const LINE_STEP = 4;
/** A finger that has not moved for so long is resting, in ms. */
const REST_MS = 500;

/**
 * Two fingers turn the view only after a twist of so much, in radians; after a clear pinch of more. As in Pocket Forts, but
 * with a wider start: here a turn is a whole side.
 */
const TWIST = 0.2;
const TWIST_PINCH = 0.5;
/** The fingers came so much nearer or further: a pinch, as a logarithm. */
const PINCH = 0.22;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('../contracts.js').FingerCallbacks} callbacks
 * @param {Object} [world]
 * @param {() => boolean} [world.calm] whether motion is calm now: then nothing glides
 * @param {ReturnType<typeof pageClock>} [world.clock]
 * @param {(x: number, y: number) => boolean} [world.over] whether a point of the screen is the park
 * @param {Window} [world.page]
 * @returns {import('../contracts.js').Fingers}
 */
export function createFingers(canvas, callbacks, { calm = () => false, clock = pageClock(), over = onPark(canvas), page = window } = {}) {
  /** @type {'look'|'place'|'draw'} */
  let mode = 'look';
  let enabled = true;
  /** The fingers that count: never more than two. `rx`, `ry`, `since`: where it has been still, and from when. */
  /** @type {Map<number, { x: number, y: number, rx: number, ry: number, since: number }>} */
  const fingers = new Map();
  /** @type {any} null, one finger, two, or `rest`: waiting until the glass is empty. */
  let gesture = null;
  /** Where the mouse last lit a place without a button held. @type {{ x: number, y: number }|null} */
  let lit = null;
  const glide = createGlide((dx, dy) => callbacks.onPan(dx, dy), clock, calm);
  const edge = createEdge({ clock, page, slide });

  const spot = (event) => ({ x: event.clientX, y: event.clientY });

  function endOne() {
    gesture?.timer?.();
    edge.stop();
  }

  /** The park slides under a finger at the edge: what it lit or drew stays on the same ground. */
  function slide(dx, dy) {
    const g = gesture;
    if (g?.type !== 'one' || pushes(g)) return;
    // Less than asked at the rim of the island.
    const moved = callbacks.onPan(dx, dy);
    if (mode === 'place') return void callbacks.onHover(g.sx, g.sy, true);
    const [mx, my] = Array.isArray(moved) ? moved : [dx, dy];
    g.line = g.line.map(([x, y]) => [x + mx, y + my]);
    const [px, py] = g.line[g.line.length - 1];
    if (distance(g.x, g.y, px, py) >= LINE_STEP) g.line.push([g.x, g.y]);
    callbacks.onLine(g.line, false);
  }

  /** Lets go of everything. @param {boolean} tell whether what was lit goes dark */
  function reset(tell) {
    const busy = gesture?.type === 'one';
    untwist();
    endOne();
    fingers.clear();
    gesture = null;
    lit = null;
    glide.stop();
    if (busy && tell) callbacks.onCancel();
  }

  /** Whether this finger pushes the park as it moves: always with empty hands, else once it slid away from what it lit. */
  const pushes = (g) => mode === 'look' || (mode === 'place' && Boolean(g.slides));

  function hold() {
    if (gesture?.type !== 'one' || gesture.carries || (mode === 'place' ? gesture.slides || gesture.aside : gesture.moved)) return;
    if (mode === 'place') gesture.carries = true;
    else gesture.held = true;
    callbacks.onHold?.(gesture.x, gesture.y);
    gesture.grabs = mode === 'look' && Boolean(callbacks.onGrab?.(gesture.x, gesture.y));
  }

  function begin(event, { x, y }) {
    const own = { id: event.pointerId, mouse: event.pointerType === 'mouse', at: event.timeStamp, width: page.innerWidth };
    gesture = { type: 'one', ...own, x0: x, y0: y, x, y, moved: false, held: false, sx: x, sy: y, line: [[x, y]], trail: [] };
    if (mode === 'place') {
      // What the mouse lit already stays lit while the button goes down.
      if (lit && distance(lit.x, lit.y, x, y) <= STEADY) [gesture.sx, gesture.sy] = [lit.x, lit.y];
      else callbacks.onHover(x, y, false);
    }
    const g = gesture;
    // A finger that lands on what is chosen or held takes it along as soon as it moves.
    g.grabs = mode !== 'draw' && Boolean(callbacks.onGrab?.(x, y));
    if (mode === 'place') g.carries = g.grabs;
    // A busy page runs a timer before a release that is waiting already: that one is heard first, then the hold.
    g.timer = clock.later(() => (g.timer = clock.frame(hold)), HOLD_MS);
    lit = null;
  }

  function middle() {
    const [a, b] = gesture.ids.map((id) => fingers.get(id));
    const dx = b.x - a.x, dy = b.y - a.y;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: distance(a.x, a.y, b.x, b.y), a: Math.atan2(dy, dx), g: groundAngle(dx, dy) };
  }

  function beginTwo() {
    if (gesture?.type === 'one') {
      endOne();
      callbacks.onCancel();
    }
    gesture = { type: 'two', ids: [...fingers.keys()], twist: 0, turning: false };
    Object.assign(gesture, middle());
    gesture.d0 = gesture.d;
  }

  function down(event) {
    if (!enabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
    glide.stop();
    // The first finger on an empty glass: whatever is still counted was lost on the way.
    if (event.isPrimary && fingers.size) reset(true);
    if (fingers.size >= 2 || fingers.has(event.pointerId)) return;
    try {
      canvas.setPointerCapture?.(event.pointerId);
    } catch {
      // A pointer that is gone already cannot be captured.
    }
    const { x, y } = spot(event);
    const other = [...fingers.keys()][0];
    fingers.set(event.pointerId, { x, y, rx: x, ry: y, since: event.timeStamp });
    if (other === undefined) begin(event, { x, y });
    else if (rests(other, event.timeStamp)) beside(event, { x, y }, other);
    else beginTwo();
  }

  /** Whether this finger only lies there: still for a while (told by the fingers, not by a busy page), and draws nor carries. */
  function rests(id, now) {
    if (now - fingers.get(id).since < REST_MS) return false;
    if (gesture?.type === 'rest') return true;
    return gesture?.type === 'one' && (pushes(gesture) || !(gesture.moved || gesture.held));
  }

  /** A finger beside a resting one is as good as alone, until one of the two moves. */
  function beside(event, at, resting) {
    if (gesture.type === 'one') {
      endOne();
      callbacks.onCancel();
    }
    begin(event, at);
    const { x, y } = fingers.get(resting);
    gesture.aside = { id: resting, x, y };
  }

  /** Whether the two of them turn out to be two fingers after all, to zoom and turn with: also when one had begun to carry. */
  function together() {
    const { aside, x0, y0, held } = gesture;
    if (!aside || held) return false;
    const resting = fingers.get(aside.id), own = fingers.get(gesture.id);
    return distance(resting.x, resting.y, aside.x, aside.y) >= SLOP || distance(own.x, own.y, x0, y0) >= SLOP;
  }

  /** Turns the view once the twist is clearly meant; from there on, not from where the fingers landed, so nothing jumps. */
  function twist(before, now) {
    if (!callbacks.onTwist || before.d <= 48 || now.d <= 48) return;
    gesture.twist += turned(before.a, now.a);
    if (gesture.turning) {
      callbacks.onTwist(turned(before.g, now.g), now.x, now.y, gesture.twist);
      return;
    }
    const pinched = Math.abs(Math.log(now.d / Math.max(1, gesture.d0))) > PINCH;
    gesture.turning = Math.abs(gesture.twist) > (pinched ? TWIST_PINCH : TWIST);
  }

  function untwist() {
    if (gesture?.type === 'two' && gesture.turning) callbacks.onTwist?.(null, 0, 0);
  }

  function moveTwo() {
    const before = { x: gesture.x, y: gesture.y, d: gesture.d, a: gesture.a, g: gesture.g };
    const now = middle();
    Object.assign(gesture, now);
    callbacks.onPan(now.x - before.x, now.y - before.y);
    // Two fingers close together would zoom wildly.
    if (before.d > 24 && now.d > 24) callbacks.onZoom(now.d / before.d, now.x, now.y);
    twist(before, now);
  }

  function moveOne({ x, y }) {
    const g = gesture;
    const [lastX, lastY] = [g.x, g.y];
    [g.x, g.y] = [x, y];
    const far = distance(x, y, g.x0, g.y0);
    if (mode === 'place' && far >= PUSH && !g.held && !g.carries && !g.slides) {
      // It slides over the park: what it lit goes dark, and nothing is put down.
      g.slides = true;
      endOne();
      callbacks.onCancel();
    }
    if (!g.moved) {
      if (far < (mode === 'look' && !g.grabs && !g.mouse ? PUSH : SLOP)) return;
      g.moved = true;
      if (mode !== 'place') endOne();
      if (mode === 'look' && g.grabs) {
        // It comes along: from here on the finger holds it, and `mode` lets a finger that holds something go on.
        g.held = true;
        callbacks.onCarry?.();
      } else if (mode === 'look') callbacks.onCancel();
    }
    if (g.held || g.carries || mode === 'draw') edge.at(x, y);
    if (!pushes(g) && mode === 'place') {
      if (distance(x, y, g.sx, g.sy) <= STEADY) return;
      [g.sx, g.sy] = [x, y];
      callbacks.onHover(x, y, true);
    } else if (mode === 'draw') {
      const [px, py] = g.line[g.line.length - 1];
      if (distance(x, y, px, py) < LINE_STEP) return;
      g.line.push([x, y]);
      callbacks.onLine(g.line, false);
    } else {
      // The first step goes from where the finger landed, so that what was under it stays under it.
      const [fx, fy] = g.trail.length || g.slides ? [lastX, lastY] : [g.x0, g.y0];
      g.trail.push({ t: clock.now(), x, y });
      if (g.trail.length > 8) g.trail.shift();
      callbacks.onPan(x - fx, y - fy);
    }
  }

  /** A mouse without a button lights the place under it. */
  function mouseOver(event) {
    if (mode !== 'place' || event.pointerType !== 'mouse' || fingers.size || event.buttons) return;
    const { x, y } = spot(event);
    if (lit && distance(lit.x, lit.y, x, y) <= STEADY) return;
    lit = { x, y };
    callbacks.onHover(x, y, false);
  }

  function move(event) {
    if (!enabled) return;
    const finger = fingers.get(event.pointerId);
    if (!finger) {
      mouseOver(event);
      return;
    }
    Object.assign(finger, spot(event));
    if (distance(finger.x, finger.y, finger.rx, finger.ry) >= SLOP) Object.assign(finger, { rx: finger.x, ry: finger.y, since: event.timeStamp });
    if (gesture?.type === 'two') moveTwo();
    else if (gesture?.type !== 'one') return;
    else if (together()) beginTwo();
    else if (gesture.id === event.pointerId) moveOne(finger);
  }

  /** One of two fingers left: the other does nothing more. */
  function rest() {
    untwist();
    gesture = fingers.size ? { type: 'rest' } : null;
  }

  /** The resting finger left from beside the one that does something. */
  function leftAside(id) {
    if (gesture?.type !== 'one' || gesture.aside?.id !== id) return false;
    gesture.aside = null;
    return true;
  }

  function up(event) {
    if (!fingers.delete(event.pointerId) || leftAside(event.pointerId)) return;
    if (gesture?.type !== 'one' || gesture.id !== event.pointerId) {
      rest();
      return;
    }
    const g = gesture;
    // And the other way round: a release that is heard before the timer of a finger that stayed long enough.
    if (g.timer && !g.held && event.timeStamp - g.at >= HOLD_MS) hold();
    endOne();
    // A resting finger may still lie there.
    gesture = fingers.size ? { type: 'rest' } : null;
    // Slid off the park, onto a button or past the edge: a finger that changed its mind. A long line is kept all the same.
    const off = mode !== 'look' && !g.slides && !over(event.clientX, event.clientY);
    const line = mode === 'draw' && g.moved ? onTheGrass(g.line, over) : null;
    if (line?.length > 1) callbacks.onLine(line, true);
    else if (off) callbacks.onCancel();
    else if (g.moved && pushes(g)) glide.start(g.trail);
    else if (mode === 'place') {
      if (!g.held || g.moved) callbacks.onPlace(g.sx, g.sy, g.moved);
    } else if (!g.moved && !g.held) callbacks.onTap(g.x0, g.y0);
  }

  function cancel(event) {
    if (!fingers.delete(event.pointerId) || leftAside(event.pointerId)) return;
    if (gesture?.type === 'one' && gesture.id === event.pointerId) {
      endOne();
      gesture = fingers.size ? { type: 'rest' } : null;
      callbacks.onCancel();
    } else rest();
  }

  /** The page took another width under a line, as when the device is turned: its points no longer lie where they were drawn. */
  function resized() {
    if (mode !== 'draw' || gesture?.type !== 'one' || page.innerWidth === gesture.width) return;
    endOne();
    gesture = { type: 'rest' };
    callbacks.onCancel();
  }

  function leave(event) {
    if (!enabled || mode !== 'place' || event.pointerType !== 'mouse' || fingers.size) return;
    lit = null;
    callbacks.onCancel();
  }

  function wheel(event) {
    event.preventDefault();
    if (!enabled) return;
    glide.stop();
    if (mode === 'look') callbacks.onCancel();
    const lines = event.deltaMode === 1 ? 16 : 1;
    // A pinch on a touchpad comes as a wheel with Ctrl, in small steps.
    const rate = event.ctrlKey ? 0.01 : 0.0015;
    callbacks.onZoom(Math.exp(-clamp(event.deltaY * lines, -120, 120) * rate), event.clientX, event.clientY);
  }

  const still = (event) => event.preventDefault();
  const held = (event) => { if (!page.document?.documentElement.hasAttribute('data-zoomed')) event.preventDefault(); };
  const listeners = {
    pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel, lostpointercapture: cancel, pointerleave: leave, wheel,
    // No menu under a long press, no zoom under a pinch (but back from one, ui/base/zoom.css). And no fling after a
    // quick drag: Chromium keeps the next tap, on a button too, to stop it.
    contextmenu: still, gesturestart: held, touchmove: held,
  };
  for (const [type, listener] of Object.entries(listeners)) canvas.addEventListener(type, listener, { passive: false });
  const away = () => reset(true);
  page.addEventListener('blur', away);
  page.addEventListener('resize', resized);

  const keys = createKeys(canvas, callbacks, () => enabled, page);
  const label = () => canvas.setAttribute('aria-label', t('input.park'));
  // A keyboard can stand on the park, so it is not hidden from a screen reader.
  canvas.removeAttribute('aria-hidden');
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('tabindex', '0');
  label();
  const unsubscribe = onLocale(label);

  return {
    mode(next) {
      const stays = next === mode && next !== 'place';
      [mode, lit] = [next, null];
      // A push or a line goes on when the mode is set as it was, as when buttons let go. In `place` the hand may hold another thing.
      if (stays || gesture?.type !== 'one') return;
      // A long press picked something up: the same finger goes on to carry it. Any other finger rests.
      if (gesture.held) return void ([gesture.sx, gesture.sy] = [gesture.x, gesture.y]);
      endOne();
      gesture = { type: 'rest' };
    },
    setEnabled(on) {
      enabled = on;
      reset(false);
    },
    dispose() {
      reset(false);
      for (const [type, listener] of Object.entries(listeners)) canvas.removeEventListener(type, listener);
      page.removeEventListener('blur', away);
      page.removeEventListener('resize', resized);
      keys.dispose();
      unsubscribe();
    },
  };
}
