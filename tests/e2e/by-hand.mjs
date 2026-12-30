/**
 * @file A program child's tools for the park on a screen: the clock is stepped by hand and nothing is drawn, so that a
 * whole day takes seconds; what Pip says is noted; and what Pip's hand shows can be done.
 */

/** In the page: frames come when they are asked for, and every one is noted. */
export function byHand() {
  let now = 0;
  let queue = new Map();
  let next = 1;
  let manual = false;
  const real = performance.now.bind(performance);
  const raf = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  performance.now = () => (manual ? now : real());
  // A finger lands by the same clock: what waits under a finger compares the two (the engine's ui/play/settle.js).
  const stamp = /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp'));
  Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get() { return manual ? now : stamp.get?.call(this); } });
  window.requestAnimationFrame = (call) => {
    if (!manual) return raf(call);
    queue.set(next, call);
    return next++;
  };
  window.cancelAnimationFrame = (id) => (manual ? queue.delete(id) : cancel(id));
  for (const gl of [window['WebGL2RenderingContext'], window['WebGLRenderingContext']].filter(Boolean)) {
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      if (gl.prototype[name]) gl.prototype[name] = () => {};
    }
  }
  const seen = { latest: 0, most: 0, rides: 0, said: [], twice: [], last: '' };
  let steps = 0;
  let visible = 0;
  const heard = new Set();
  // A tap on Pip asks him: what he says then may be said again.
  let asked = false;
  window.addEventListener('pointerdown', (event) => {
    if (/** @type {Element} */ (event.target).closest?.('[data-key="help"]')) asked = true;
  }, true);
  function note() {
    const peek = window['__peek']?.();
    if (!peek?.island) return;
    seen.latest = Math.max(seen.latest, peek.t);
    seen.rides = Math.max(seen.rides, peek.rides);
    seen.most = Math.max(seen.most, document.querySelectorAll('[data-key^="balloon-"]').length);
    const bubble = document.querySelector('.play-say');
    const text = bubble && !bubble.closest('[hidden]') ? bubble.querySelector('p')?.textContent ?? '' : '';
    steps++;
    // The same words back within a few seconds are the same line, hidden for a moment behind something else.
    if (text && (text !== seen.last || steps - visible > 60)) {
      seen.said.push(text);
      // Another park, or another day, may say the same again.
      const key = `${peek.island.n} ${peek.day} ${text}`;
      if (heard.has(key) && !asked) seen.twice.push(text);
      heard.add(key);
      asked = false;
    }
    if (text) {
      seen.last = text;
      visible = steps;
    }
  }
  window['__seen'] = seen;
  window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
  window['__start'] = () => {
    now = real();
    manual = true;
  };
  window['__second'] = () => {
    for (let i = 0; i < 10; i++) {
      now += 100;
      const run = [...queue.values()];
      queue = new Map();
      for (const call of run) call(now);
      note();
    }
  };
}

/** Where Pip's hand points, and the way it drags; null while it is away. */
export const hand = (page) => page.evaluate(() => {
  const node = /** @type {HTMLElement|null} */ (document.querySelector('.coach-hand'));
  const at = node && !node.hidden && /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(node.style.transform);
  if (!at) return null;
  const trail = /** @type {HTMLElement|null} */ (document.querySelector('.coach-trail'));
  const way = trail && trail.style.display !== 'none'
    ? trail.querySelector('polyline')?.getAttribute('points')?.split(' ').map((pair) => pair.split(',').map(Number)) : null;
  const x = Number(at[1]);
  const y = Number(at[2]);
  return { x, y, way: way ?? null, balloon: Boolean(document.elementFromPoint(x, y)?.closest('[data-key^="balloon-"]')) };
});

export async function drag(page, way) {
  await page.mouse.move(way[0][0], way[0][1]);
  await page.mouse.down();
  for (const [x, y] of way.slice(1)) await page.mouse.move(x, y, { steps: 2 });
  await page.mouse.up();
}

/** Where the hand was tapped last on each page, and on what. */
const tapped = new WeakMap();

/**
 * A child looks before tapping what has just come in the same place: the game drops a quick second tap there
 * (ui/base/ghost-taps.js), and a program child taps far faster than any finger.
 */
async function look(page, { x, y }) {
  const key = await page.evaluate(([a, b]) => document.elementFromPoint(a, b)?.closest('button')?.getAttribute('data-key') ?? '', [x, y]);
  const last = tapped.get(page);
  if (last && last.key !== key && Math.hypot(x - last.x, y - last.y) < 32) await page.waitForTimeout(500);
  tapped.set(page, { x, y, key });
}

/** Does what the hand shows. */
export async function follow(page, { leaveBalloons = false } = {}) {
  const shown = await hand(page);
  if (!shown || (leaveBalloons && shown.balloon)) return;
  if (shown.way) await drag(page, shown.way.slice(0, Math.ceil(shown.way.length / 2)));
  else {
    await look(page, shown);
    await page.touchscreen.tap(shown.x, shown.y);
  }
}

