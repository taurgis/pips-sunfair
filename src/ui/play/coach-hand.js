/**
 * @file Pip's hand that shows a gesture: a tap on a button or a place, a drag along the sun, a line drawn on the
 * grass. It takes no finger, stays a few turns and goes. In calm motion it stands still beside its way.
 */
import './coach.css';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { large, wayTo } from './tray-way.js';

/** A gesture is shown this long, and one turn of a drag or a line takes so long, in seconds. */
const SHOW = 9;
const TURN = 2.8;
const SVG = 'http://www.w3.org/2000/svg';

/**
 * One of these: a button by its `data-key`, a point of the screen, or a way that the finger goes. `at` and `way` are
 * asked on every frame, so that the hand stays on what moves; null or an empty way hides it.
 * @typedef {{ key: string } | { at: () => ([number, number]|null) } | { way: () => [number, number][] }} Gesture
 */

/** The point a part of the way along these points. @param {[number, number][]} points @param {number} part 0 to 1 */
function along(points, part) {
  const lengths = points.slice(1).map((point, i) => Math.hypot(point[0] - points[i][0], point[1] - points[i][1]));
  let left = Math.max(0, Math.min(1, part)) * lengths.reduce((sum, length) => sum + length, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] && lengths[i] > 0) {
      const f = left / lengths[i];
      return /** @type {[number, number]} */ ([points[i][0] + (points[i + 1][0] - points[i][0]) * f, points[i][1] + (points[i + 1][1] - points[i][1]) * f]);
    }
    left -= lengths[i];
  }
  return points[points.length - 1];
}

/** @param {() => (HTMLElement|null)} root the play screen @param {{ calm: () => boolean }} own */
export function createHand(root, { calm }) {
  const ring = el('span', { class: 'coach-ring' });
  const finger = el('span', { class: 'coach-finger' }, [icon('hand', 'play')]);
  const node = el('span', { class: 'coach-hand', 'aria-hidden': 'true', hidden: '' }, [ring, finger]);
  const trail = document.createElementNS(SVG, 'svg');
  trail.setAttribute('class', 'coach-trail');
  trail.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(SVG, 'polyline');
  trail.append(line);
  /** @type {Gesture|null} */
  let spec = null;
  let age = 0;
  let mounted = false;

  function mount() {
    const parent = root();
    if (mounted || !parent?.append) return;
    mounted = true;
    parent.append(trail, node);
  }

  /** The middle of a button that can be seen, or null. */
  function button(key) {
    const target = wayTo(root(), key);
    large(root(), 'hand', target);
    const box = target?.getBoundingClientRect();
    return box ? /** @type {[number, number]} */ ([box.left + box.width / 2, box.top + box.height / 2]) : null;
  }

  function put(point, down, pressing) {
    node.hidden = !point;
    if (!point) return;
    node.classList.toggle('coach-hand--down', down);
    node.classList.toggle('coach-hand--press', pressing);
    node.style.transform = `translate(${Math.round(point[0])}px, ${Math.round(point[1])}px)`;
  }

  function place() {
    if (!spec) return;
    if ('way' in spec) {
      const way = spec.way();
      trail.style.display = way.length > 1 ? '' : 'none';
      if (way.length < 2) return put(null, false, false);
      line.setAttribute('points', way.map((point) => point.map(Math.round).join(',')).join(' '));
      // Down on the start, along the way, and up at the end.
      const part = calm() ? 0 : ((age % TURN) / TURN - 0.12) / 0.7;
      put(along(way, part), false, false);
      return undefined;
    }
    trail.style.display = 'none';
    const point = 'key' in spec ? button(spec.key) : spec.at();
    // Under what it points at; over it when that is low on the screen.
    put(point, Boolean(point) && point[1] > window.innerHeight * 0.62, true);
    return undefined;
  }

  function hide() {
    large(root(), 'hand', null);
    spec = null;
    node.hidden = true;
    trail.style.display = 'none';
  }

  hide();

  return {
    /** @param {Gesture|null} next */
    show(next) {
      mount();
      if (!next) return hide();
      spec = next;
      age = 0;
      place();
      return undefined;
    },
    hide,
    get shown() { return Boolean(spec); },
    /** @param {number} dt seconds */
    step(dt) {
      if (!spec) return;
      age += dt;
      if (age >= SHOW) hide();
      else place();
    },
  };
}
