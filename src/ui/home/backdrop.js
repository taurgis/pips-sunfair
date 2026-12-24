/**
 * @file What lies behind the start screen: the sky and the island painted by paint.js, or the last picture of the
 * park in its evening light, and a little life over it (clouds that drift, water that glints, lamps that breathe).
 * The life is all done by the style sheet, so calm motion stops it. `live` makes it see-through, for a park that
 * moves behind the screen.
 */
import { el } from '../base/dom.js';
import { Layer, noise } from './pixels.js';
import { ISLAND, paintScene } from './paint.js';

/** How long it paints in one frame. */
const BUDGET_MS = 8;

/** A puffy cloud of whole pixels. */
function cloud(colour, under) {
  const board = new Layer(44, 16);
  board.oval(12, 10, 10, 4, under);
  board.oval(31, 10, 11, 4, under);
  board.oval(22, 8, 11, 6, under);
  board.oval(12, 9, 9, 3, colour);
  board.oval(30, 9, 10, 3, colour);
  board.oval(21, 7, 10, 5, colour);
  return board;
}

/** @param {Layer} board @param {number} scale CSS pixels for one of its pixels */
function canvasOf(board, scale) {
  const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { 'aria-hidden': 'true' }));
  canvas.width = board.width;
  canvas.height = board.height;
  canvas.style.width = `${board.width * scale}px`;
  canvas.style.height = `${board.height * scale}px`;
  const context = canvas.getContext?.('2d');
  if (!context) return canvas;
  const image = context.createImageData(board.width, board.height);
  board.pixels.forEach((colour, i) => {
    if (colour !== -1) image.data.set([colour >> 16, (colour >> 8) & 255, colour & 255, 255], i * 4);
  });
  context.putImageData(image, 0, 0);
  return canvas;
}

/**
 * CSS pixels for one art pixel: a whole number of the screen's own pixels, so that every square is sharp.
 * The island fills the room between the name and the buttons, and may reach a little behind them.
 * @param {{ width: number, height: number }} room @param {number} ratio screen pixels for a CSS pixel
 */
export function artScale(room, ratio) {
  const fit = Math.min(((room.width + 28) * ratio) / ISLAND.width, ((room.height + 12) * ratio) / (ISLAND.up + ISLAND.down));
  return Math.max(ratio >= 2 ? 2 : 1, Math.floor(fit)) / ratio;
}

export function createBackdrop() {
  const art = el('div', { class: 'home-art' });
  const wash = el('div', { class: 'home-wash' });
  const node = el('div', { class: 'home-backdrop', 'aria-hidden': 'true' }, [art, wash]);
  let painted = '';
  let pending = 0;
  let address = '';
  /** Counts the pictures asked for: only the last one is shown. */
  let asked = 0;

  const later = (run) => {
    pending = window.requestAnimationFrame(run);
  };

  function stop() {
    window.cancelAnimationFrame?.(pending);
    pending = 0;
  }

  /** Clouds, glints and lamp light over the painting, at places that follow from its size. */
  function life(mood, scale, size, horizon, lamps) {
    const parts = [];
    const [colour, under] = mood === 'evening' ? [0xb67b9d, 0x8a639a] : [0xfffbf1, 0xf3d8d4];
    for (const [k, [top, seconds, start]] of [[0.16, 110, 0.04], [0.5, 150, 0.56], [0.72, 90, 0.82]].entries()) {
      const puff = canvasOf(cloud(colour, under), scale);
      puff.className = 'home-cloud';
      puff.style.cssText += `;top:${Math.round(horizon * top) * scale}px;animation-duration:${seconds}s;`
        + `animation-delay:${-Math.round(seconds * start)}s;left:${[6, 62, 82][k]}%`;
      parts.push(puff);
    }
    for (let n = 0; n < 16; n++) {
      const x = Math.floor(noise(n, 1, 21) * size.width);
      const y = horizon + 3 + Math.floor(noise(n, 2, 21) * Math.max(1, size.height - horizon - 4));
      const glint = el('i', { class: 'home-glint' });
      glint.style.cssText = `left:${x * scale}px;top:${y * scale}px;width:${3 * scale}px;height:${scale}px;animation-delay:${-(n * 0.37).toFixed(2)}s`;
      parts.push(glint);
    }
    lamps.filter((lamp) => mood === 'evening' && lamp.r >= 30).forEach((lamp, n) => {
      const light = el('i', { class: 'home-light' });
      light.style.cssText = `left:${(lamp.x - lamp.r) * scale}px;top:${(lamp.y - (lamp.r / 2)) * scale}px;`
        + `width:${lamp.r * 2 * scale}px;height:${lamp.r * scale}px;animation-delay:${-n * 0.8}s`;
      parts.push(light);
    });
    return parts;
  }

  return {
    node,
    /**
     * Paint the island where the screen keeps room for it, a part each frame. Does nothing when nothing changed.
     * @param {{ mood: import('./paint.js').Mood, width: number, height: number, ratio: number,
     *   room: { left: number, top: number, width: number, height: number },
     *   sun: { left: number, top: number, width: number, height: number } }} screen in CSS pixels
     */
    paint({ mood, width, height, ratio, room, sun }) {
      node.className = `home-backdrop home-backdrop--${mood}${node.className.includes('is-live') ? ' is-live' : ''}`;
      const scale = artScale(room, ratio);
      const size = { width: Math.ceil(width / scale), height: Math.ceil(height / scale) };
      const spare = room.height - ((ISLAND.up + ISLAND.down) * scale);
      const origin = {
        x: Math.round((room.left + (room.width / 2)) / scale),
        // Where it does not fit, its foot goes behind Play rather than its wheel behind the name.
        y: Math.round((room.top + (spare * (spare < 0 ? 0.2 : 0.5))) / scale) + ISLAND.up,
      };
      const star = { x: (sun.left + (sun.width / 2)) / scale, y: (sun.top + (sun.height / 2)) / scale, r: (sun.width / 2) / scale };
      const key = [mood, size.width, size.height, origin.x, origin.y, Math.round(star.x), Math.round(star.y)].join(' ');
      if (key === painted) return;
      painted = key;
      stop();
      const steps = paintScene({ ...size, origin, sun: star, mood });
      const show = (/** @type {{ rgba: Uint8ClampedArray, lamps: { x: number, y: number, r: number }[] }} */ done) => {
        const canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { class: 'home-painting' }));
        canvas.width = size.width;
        canvas.height = size.height;
        canvas.style.width = `${size.width * scale}px`;
        canvas.style.height = `${size.height * scale}px`;
        const context = canvas.getContext?.('2d');
        if (context) {
          const image = context.createImageData(size.width, size.height);
          image.data.set(done.rgba);
          context.putImageData(image, 0, 0);
        }
        art.replaceChildren(canvas, ...life(mood, scale, size, Math.round(origin.y - 6), done.lamps));
        pending = 0;
      };
      // As much as fits in a part of a frame, so that a tap is answered while it paints.
      const next = () => {
        const until = window.performance.now() + BUDGET_MS;
        let step = steps.next();
        while (!step.done && window.performance.now() < until) step = steps.next();
        later(step.done ? () => show(step.value) : next);
      };
      later(next);
    },
    /** The last picture of the park, in front of the painting; null takes it away. @param {Promise<Blob|null>|null} picture */
    async picture(picture) {
      asked += 1;
      const mine = asked;
      const blob = await picture?.catch(() => null);
      if (mine !== asked) return;
      node.querySelector('.home-last')?.remove();
      if (address) window.URL.revokeObjectURL(address);
      address = blob ? window.URL.createObjectURL(blob) : '';
      if (!address) return;
      const image = el('img', { class: 'home-last', alt: '' });
      image.setAttribute('src', address);
      // Behind the wash, so that the evening falls over it too.
      node.replaceChildren(art, image, wash);
    },
    /** @param {boolean} on a park that moves is drawn behind the screen */
    live(on) {
      node.className = `${node.className.replace(' is-live', '')}${on ? ' is-live' : ''}`;
    },
    stop() {
      // A painting that was cut off is made again the next time.
      if (pending) painted = '';
      stop();
    },
  };
}
