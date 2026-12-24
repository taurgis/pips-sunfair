/**
 * @file The arc with the sun: dragged by a finger, moved by the keys, with what happened as small marks on it.
 * The sun follows the finger in the handler itself. A slider of the browser lies under it, unseen, for the keys
 * and for a screen reader.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { picture } from './pictures/index.js';

const DAY = 1200;
/** Room at each end of the arc, so that the sun stays on it. */
const PAD = 24;
/** How far one press of a key goes, in ticks: a quarter of an hour, and an hour. */
const STEPS = { ArrowRight: 25, ArrowUp: 25, ArrowLeft: -25, ArrowDown: -25, PageUp: 100, PageDown: -100 };
/** Marks closer together than this share one. */
const SLOT = 100;

/** The hour as a child of the arc reads it, 8 to 20. */
export const hourOf = (tick) => Math.floor(tick / 100) + 8;
const clamp = (tick) => Math.max(0, Math.min(DAY, Math.round(tick)));

/** One mark for each stretch of the day: the need that happened most in it. */
export function cluster(marks) {
  const slots = new Map();
  for (const { tick, need } of marks) {
    const slot = Math.min(Math.floor(tick / SLOT), DAY / SLOT - 1);
    const needs = slots.get(slot) ?? new Map();
    const found = needs.get(need) ?? { count: 0, sum: 0 };
    found.count += 1;
    found.sum += tick;
    slots.set(slot, needs.set(need, found));
  }
  return [...slots.values()].map((needs) => {
    const [need, { count, sum }] = [...needs].sort((a, b) => b[1].count - a[1].count)[0];
    return { need, tick: Math.round(sum / count) };
  }).sort((a, b) => a.tick - b.tick);
}

/** Where the sun is on an arc of this size: an end low, noon high. */
export function pointOn(tick, width, height) {
  const f = tick / DAY;
  const low = height * 0.66;
  const high = height * 0.36;
  return [PAD + f * Math.max(0, width - 2 * PAD), low - (low - high) * 4 * f * (1 - f)];
}

/** @param {import('../../contracts.js').PlayCallbacks} callbacks */
export function createArc(callbacks) {
  const curve = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  curve.setAttribute('class', 'play-curve');
  curve.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  curve.append(line);
  const marksNode = el('div', { class: 'play-marks', 'aria-hidden': 'true' });
  const hourNode = el('span', { class: 'play-sun-hour' });
  const orb = el('div', { class: 'play-sun', 'aria-hidden': 'true' }, [picture('night', 'play-sun-moon'), hourNode]);
  const range = /** @type {HTMLInputElement} */ (el('input', { class: 'play-range', type: 'range', min: '0', max: String(DAY), step: '1' }));
  const node = el('div', { class: 'play-arc', 'data-key': 'sun', dir: 'ltr' }, [curve, marksNode, orb, range]);

  let tick = 0;
  let width = 0;
  let height = 0;
  let dragging = false;
  let keyed = false;
  let held = false;
  let marks = [];
  let marksKey = '';

  function measure() {
    width = node.clientWidth || width;
    height = node.clientHeight || height;
  }

  /** Puts the sun, the hour and the slider at `tick`. */
  function place(value) {
    tick = clamp(value);
    const [x, y] = pointOn(tick, width, height);
    orb.style.transform = `translate(${x}px, ${y}px)`;
    const hour = String(hourOf(tick));
    if (hourNode.textContent !== hour) hourNode.textContent = hour;
    range.value = String(tick);
    range.setAttribute('aria-valuetext', t('play.hour', { hour }));
  }

  function drawMarks() {
    const list = cluster(marks);
    marksNode.replaceChildren(...list.map(({ need, tick: at }) => {
      const [x, y] = pointOn(at, width, height);
      const mark = el('i', { class: 'play-mark' }, [picture(`need-${need}`)]);
      mark.style.transform = `translate(${x}px, ${y}px)`;
      return mark;
    }));
  }

  function layout() {
    measure();
    if (width && height) {
      curve.setAttribute('viewBox', `0 0 ${width} ${height}`);
      const low = height * 0.66;
      line.setAttribute('d', `M${PAD} ${low} Q${width / 2} ${2 * height * 0.36 - low} ${width - PAD} ${low}`);
    }
    place(tick);
    drawMarks();
  }

  const at = (event) => {
    const box = node.getBoundingClientRect();
    return ((event.clientX - box.left - PAD) / Math.max(1, box.width - 2 * PAD)) * DAY;
  };
  const move = (phase, value) => {
    place(value);
    callbacks.onSun(tick, phase);
  };

  node.addEventListener('pointerdown', (event) => {
    if (dragging || event.button > 0) return;
    event.preventDefault();
    dragging = true;
    node.setPointerCapture?.(event.pointerId);
    measure();
    move('start', at(event));
  });
  node.addEventListener('pointermove', (event) => {
    if (dragging) move('move', at(event));
  });
  const letGo = () => {
    if (!dragging) return;
    dragging = false;
    callbacks.onSun(tick, 'end');
  };
  node.addEventListener('pointerup', letGo);
  node.addEventListener('pointercancel', letGo);
  node.addEventListener('lostpointercapture', letGo);

  const press = (value) => {
    if (!keyed) {
      keyed = true;
      callbacks.onSun(tick, 'start');
    }
    move('move', value);
  };
  const release = () => {
    held = false;
    if (!keyed) return;
    keyed = false;
    callbacks.onSun(tick, 'end');
  };
  range.addEventListener('keydown', (event) => {
    const step = STEPS[event.key];
    const end = event.key === 'Home' ? 0 : event.key === 'End' ? DAY : null;
    if (step === undefined && end === null) return;
    event.preventDefault();
    event.stopPropagation();
    held = true;
    press(end ?? tick + step);
  });
  range.addEventListener('keyup', release);
  range.addEventListener('blur', release);
  // A screen reader changes the slider without a key.
  range.addEventListener('input', () => press(Number(range.value)));
  range.addEventListener('change', () => {
    if (!held) release();
  });

  place(0);

  return {
    node,
    layout,
    label() {
      range.setAttribute('aria-label', t('play.sun'));
      place(tick);
    },
    /** @param {number} value @param {{ tick: number, need: string }[]} list @param {boolean} night */
    update(value, list, night) {
      node.classList.toggle('play-arc--night', night);
      if (!width) layout();
      if (!dragging && !keyed) place(value);
      const key = list.map((mark) => `${mark.tick}${mark.need}`).join();
      if (key === marksKey) return;
      marksKey = key;
      marks = list;
      drawMarks();
    },
  };
}
