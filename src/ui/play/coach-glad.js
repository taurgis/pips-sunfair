/**
 * @file The moment that counts on day one, marked so that a child sees it is the same animal: a ring round it, and
 * a happy ice cream that rises over it when it has eaten.
 */
import { el } from '../base/dom.js';
import { picture } from './pictures/index.js';

/** It is there this long, in seconds. */
const SHOW = 4;

/** The ring is so wide at zoom 1, in pixels. */
const ROUND = 56;

/** @param {() => (HTMLElement|null)} root the play screen */
export function createRing(root) {
  const node = el('span', { class: 'coach-mark', 'aria-hidden': 'true', hidden: '' }, []);
  let mounted = false;
  return {
    /** @param {[number, number]} point on the screen @param {number} zoom of the park */
    put([x, y], zoom) {
      const parent = root();
      if (!mounted && parent?.append) {
        mounted = true;
        parent.append(node);
      }
      const size = Math.round(ROUND * zoom);
      node.hidden = false;
      node.style.width = `${size}px`;
      node.style.height = `${size}px`;
      node.style.transform = `translate(${Math.round(x - size / 2)}px, ${Math.round(y - size / 2)}px)`;
    },
    hide() {
      node.hidden = true;
    },
  };
}

/** @param {() => (HTMLElement|null)} root the play screen */
export function createGlad(root) {
  const inner = el('span', { class: 'coach-glad-inner' }, []);
  const node = el('span', { class: 'coach-glad', 'aria-hidden': 'true', hidden: '' }, [inner]);
  /** @type {(() => [number, number]|null)|null} */
  let at = null;
  let age = 0;
  let mounted = false;

  function place() {
    const point = at?.();
    node.hidden = !point;
    if (point) node.style.transform = `translate(${Math.round(point[0])}px, ${Math.round(point[1])}px)`;
  }

  function hide() {
    at = null;
    node.hidden = true;
  }

  return {
    /** @param {() => ([number, number]|null)} where asked on every frame */
    show(where) {
      const parent = root();
      if (!mounted && parent?.append) {
        mounted = true;
        parent.append(node);
      }
      inner.replaceChildren(picture('need-hungry'), picture('glad'));
      at = where;
      age = 0;
      place();
    },
    hide,
    get shown() { return Boolean(at); },
    /** @param {number} dt seconds */
    step(dt) {
      if (!at) return;
      age += dt;
      if (age >= SHOW) hide();
      else place();
    },
  };
}
