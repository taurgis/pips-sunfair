/** @file The moment that counts on day one: a happy ice cream rises over the one who was waiting for it. */
import { el } from '../base/dom.js';
import { picture } from './pictures/index.js';

/** It is there this long, in seconds. */
const SHOW = 4;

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
      inner.replaceChildren(picture('icecream'), picture('glad'));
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
