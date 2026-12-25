/**
 * @file What who rides along gets of a splash besides the water around them (docs/loops.md): its sound, and a few drops
 * that hit the glass and run off. Not in calm: there the sky throws no water (render/sky/spray.js). The drops fall by
 * CSS alone and are gone when they are down.
 */
import { onSeatSplash } from '../render/sky/spray.js';
import './coaster-drops.css';

/** Of each drop: where, in shares of the screen, how large in pixels, and how far it runs. */
const DROPS = [[18, 22, 16, 90], [31, 58, 10, 60], [76, 30, 20, 120], [88, 66, 11, 70], [62, 12, 9, 80], [8, 70, 13, 60]];

function wetGlass() {
  const root = globalThis.document?.body;
  if (!root?.append) return;
  for (const [x, y, size, runs] of DROPS) {
    const drop = document.createElement('div');
    drop.className = 'seat-drop';
    drop.setAttribute('aria-hidden', 'true');
    drop.style.cssText = `left:${x}%;top:${y}%;width:${size}px;height:${Math.round(size * 1.35)}px;--runs:${runs}px`;
    drop.addEventListener('animationend', () => drop.remove());
    root.append(drop);
  }
}

/** @param {import('./game.js').Desk} desk */
export function splashInSeat(desk) {
  onSeatSplash(() => {
    // the rush and patter of water that the elephant's trunk makes
    desk.audio.sfx('spray');
    wetGlass();
  });
}
