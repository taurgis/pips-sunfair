/**
 * @file The arc with the sun: dragged by a finger, moved by the keys, with what happened as small marks on it and
 * the shower of a rainy day (shower.js).
 * The sun follows the finger in the handler itself. A slider of the browser lies under it, unseen, for the keys
 * and for a screen reader.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { picture } from './pictures/index.js';
import { createShowerMark } from './shower.js';

const DAY = 1200;
/** Room at each end of the arc, so that the sun stays on it. */
const PAD = 24;
/** How far one press of a key goes, in ticks: a quarter of an hour, and an hour. */
const STEPS = { ArrowRight: 25, ArrowUp: 25, ArrowLeft: -25, ArrowDown: -25, PageUp: 100, PageDown: -100 };
/** Where a finger that only taps beside the moon stops: half past seven. */
const LAST_TAP = 1150;
/** A finger that moved no further than this, in pixels, has tapped and not dragged. */
const TAP = 8;
/** Half the width of the place where a tap is on the moon, in pixels. */
const MOON = 13;
/** At most this many marks on the arc: one for each hour of the day. A short arc has fewer. */
const MOST_MARKS = 12;

/** The hour as a child of the arc reads it, 8 to 20. */
export const hourOf = (tick) => Math.floor(tick / 100) + 8;
const clamp = (tick) => Math.max(0, Math.min(DAY, Math.round(tick)));

/** One mark for each of so many stretches of the day: the need that happened most in it. */
export function cluster(marks, stretches = MOST_MARKS) {
  const slots = new Map();
  for (const { tick, need } of marks) {
    const slot = Math.min(Math.floor((tick * stretches) / DAY), stretches - 1);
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

/** How low the ends and noon lie, as parts of the height: on a day with a shower the curve leaves room above it. */
const CURVE = { dry: [0.66, 0.36], wet: [0.72, 0.53] };

/** Where the sun is on an arc of this size: an end low, noon high. */
export function pointOn(tick, width, height, wet = false) {
  const f = tick / DAY;
  const [low, high] = CURVE[wet ? 'wet' : 'dry'].map((part) => height * part);
  return [PAD + f * Math.max(0, width - 2 * PAD), low - (low - high) * 4 * f * (1 - f)];
}

/**
 * Where the marks stand, so that none is half hidden: beside the sun and beside each other, in the order of the day.
 * Where one side of the sun has no room for all of its marks, those nearest to it go to the other side.
 *
 * @param {number[]} xs where each would stand, from left to right
 * @param {number} sun the middle of the sun
 * @param {{ sun: number, mark: number, width: number }} sizes
 */
export function apart(xs, sun, { sun: sunSize, mark, width }) {
  const keep = (sunSize + mark) / 2 + 1;
  const step = mark + 1;
  const room = (space) => (space < 0 ? 0 : Math.floor(space / step) + 1);
  const lowest = mark / 2;
  const highest = width - mark / 2;
  let before = xs.filter((x) => x < sun).length;
  before = Math.min(before, room(sun - keep - lowest));
  before = Math.max(before, xs.length - room(highest - sun - keep));
  const out = [...xs];
  for (let i = before - 1, limit = sun - keep; i >= 0; i -= 1, limit -= step) {
    out[i] = Math.max(Math.min(out[i], limit), lowest + i * step);
    limit = out[i];
  }
  for (let i = before, limit = sun + keep; i < out.length; i += 1, limit += step) {
    out[i] = Math.min(Math.max(out[i], limit), highest - (out.length - 1 - i) * step);
    limit = out[i];
  }
  return out;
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
  const rain = createShowerMark();
  range.setAttribute('aria-describedby', rain.id);
  // The evening stands at the end: a tap makes it evening only there.
  const moon = el('span', { class: 'play-moon', 'aria-hidden': 'true' }, [picture('night')]);
  // The bar is slim, and answers a finger from the edge of the screen down.
  const touch = el('span', { class: 'play-arc-touch', 'aria-hidden': 'true' });
  const node = el('div', { class: 'play-arc', 'data-key': 'sun', dir: 'ltr' }, [touch, curve, ...rain.nodes, marksNode, moon, orb, range]);

  let tick = 0;
  let width = 0;
  let height = 0;
  let dragging = false;
  /** The finger on the bar: where it came down, whether on the moon, how far a tap may bring the sun, and whether it moved. */
  let finger = { x: 0, moon: false, cap: LAST_TAP, moved: false };
  let keyed = false;
  let held = false;
  let marks = [];
  let marksKey = '';
  /** The list of the last call, and what the slider was last told: each is written only when it changes. */
  let given = null;
  let slid = -1;
  let spoken = '';
  let shownMarks = [];
  let sunSize = 40;
  let markSize = 24;
  let wet = false;
  const point = (value) => pointOn(value, width, height, wet);

  function measure() {
    width = node.clientWidth || width;
    height = node.clientHeight || height;
    sunSize = orb.offsetWidth || sunSize;
  }

  /** Puts the sun, the hour and the slider at `tick`. */
  function place(value) {
    tick = clamp(value);
    const [x, y] = point(tick);
    rain.sun(x);
    orb.style.transform = `translate(${x}px, ${y}px)`;
    const hour = String(hourOf(tick));
    if (hourNode.textContent !== hour) hourNode.textContent = hour;
    // The slider goes in whole ticks: between two, writing it would change nothing.
    const whole = Math.round(tick);
    if (whole !== slid) {
      slid = whole;
      range.value = String(whole);
    }
    if (hour !== spoken) {
      spoken = hour;
      range.setAttribute('aria-valuetext', t('play.hour', { hour }));
    }
    spread();
  }

  /** The marks make way for the sun, in the same frame as it moves. */
  function spread() {
    if (!shownMarks.length) return;
    const sizes = { sun: sunSize, mark: markSize, width };
    const xs = apart(shownMarks.map(({ at }) => point(at)[0]), point(tick)[0], sizes);
    shownMarks.forEach((mark, i) => {
      // On the curve, at the height that belongs to where it now stands.
      const day = clamp(((xs[i] - PAD) / Math.max(1, width - 2 * PAD)) * DAY);
      const to = `translate(${xs[i]}px, ${point(day)[1]}px)`;
      if (mark.node.style.transform !== to) mark.node.style.transform = to;
    });
  }

  function drawMarks() {
    // As many as fit beside the sun on an arc of this length.
    const fit = width ? Math.max(1, Math.min(MOST_MARKS, Math.floor((width - sunSize - markSize) / (markSize + 1)))) : MOST_MARKS;
    shownMarks = cluster(marks, fit).map(({ need, tick: at }) => ({ at, node: el('i', { class: 'play-mark' }, [picture(`need-${need}`)]) }));
    marksNode.replaceChildren(...shownMarks.map((mark) => mark.node));
    markSize = shownMarks[0]?.node.offsetWidth || markSize;
    spread();
  }

  function layout() {
    measure();
    if (width && height) {
      curve.setAttribute('viewBox', `0 0 ${width} ${height}`);
      const [low, high] = [point(0)[1], point(DAY / 2)[1]];
      line.setAttribute('d', `M${PAD} ${low} Q${width / 2} ${2 * high - low} ${width - PAD} ${low}`);
      moon.style.transform = `translate(${width - PAD}px, ${low}px)`;
    }
    place(tick);
    drawMarks();
    // A mark is so much smaller than the sun (play.css), also before the first one is there to measure.
    rain.layout({ width, sun: sunSize, mark: sunSize * 0.62 }, point);
  }

  const at = (event) => {
    const box = node.getBoundingClientRect();
    return ((event.clientX - box.left - PAD) / Math.max(1, box.width - 2 * PAD)) * DAY;
  };
  const move = (phase, value) => {
    place(value);
    callbacks.onSun(tick, phase);
  };

  /** Where the sun goes for this finger: a tap reaches the evening on the moon only, a drag anywhere. */
  const under = (event) => {
    if (finger.moved) return at(event);
    return finger.moon ? DAY : Math.min(at(event), finger.cap);
  };
  node.addEventListener('pointerdown', (event) => {
    if (dragging || event.button > 0) return;
    event.preventDefault();
    dragging = true;
    node.setPointerCapture?.(event.pointerId);
    measure();
    const box = node.getBoundingClientRect();
    const x = event.clientX - box.left;
    const moonX = box.width - PAD;
    // A finger nearer to the sun than to the moon takes the sun, also where the two stand close.
    const onMoon = x >= moonX - MOON && Math.abs(x - moonX) <= Math.abs(x - point(tick)[0]);
    finger = { x: event.clientX, moon: onMoon, cap: Math.max(LAST_TAP, tick), moved: false };
    move('start', under(event));
  });
  node.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    finger.moved ||= Math.abs(event.clientX - finger.x) >= TAP;
    move('move', under(event));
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
      rain.label();
      // Another language: the hour is said again.
      spoken = '';
      place(tick);
    },
    /**
     * @param {number} value @param {{ tick: number, need: string }[]} list @param {boolean} night
     * @param {[number, number] | null} [shower] the ticks between which it rains today
     */
    update(value, list, night, shower = null) {
      node.classList.toggle('play-arc--night', night);
      rain.set(shower);
      const turned = wet !== Boolean(shower);
      wet = Boolean(shower);
      if (!width || turned) layout();
      if (!dragging && !keyed) place(value);
      if (list === given) return;
      given = list;
      const key = list.map((mark) => `${mark.tick}${mark.need}`).join();
      if (key === marksKey) return;
      marksKey = key;
      marks = list;
      drawMarks();
    },
  };
}
