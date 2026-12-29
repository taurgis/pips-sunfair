/** The fake page of the other tests, plus what the play screen reads and writes: `hidden` and the size of the window. */
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { registerMessages } from '../../../src/i18n/index.js';
import messages from '../../../src/ui/play/messages.js';
import '../../../src/ui/base/register.js';

export function installPlayDom({ width = 375, height = 667 } = {}) {
  const page = installBrowser();
  const proto = Object.getPrototypeOf(page.document.body);
  if (!('hidden' in proto)) {
    Object.defineProperty(proto, 'hidden', {
      configurable: true,
      get() { return this.attributes.has('hidden'); },
      set(on) { if (on) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); },
    });
  }
  Object.assign(page.window, { innerWidth: width, innerHeight: height });
  registerMessages('play', messages);
  return page;
}

/** Everything under `node`, itself left out. */
export const under = (node) => [...node.walk()];

/** The button or thing with this `data-key` under `node`. */
export const keyed = (node, key) => under(node).find((one) => one.getAttribute('data-key') === key) ?? null;

/** The first with this class under `node`. */
export const classed = (node, name) => under(node).find((one) => one.className.split(' ').includes(name)) ?? null;

/** The names of the drawings under `node`. */
export const drawings = (node) => under(node).map((one) => one.getAttribute('data-picture')).filter(Boolean);

/** Callbacks that note what was asked. */
export function recorder(extra = {}) {
  const asked = [];
  const callbacks = new Proxy({ ...extra }, {
    get: (given, name) => given[name] ?? (typeof name === 'string' && name.startsWith('on') && name !== 'onRead'
      ? (...args) => asked.push([name, ...args])
      : undefined),
  });
  return { asked, callbacks };
}
