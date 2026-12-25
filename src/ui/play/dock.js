/**
 * @file The bottom of the screen: the tabs, and above them the strip of the open tab with what is left on the
 * cart or who is free on the bench. Buttons are changed in place, so that the keyboard keeps its place. On a phone
 * the strip makes way while something in the park is chosen (dock.css); its tab stays.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { fitWord, keepFitted } from './fit.js';
import { picture } from './pictures/index.js';

/** @typedef {import('../../contracts.js').Tab} Tab */
/** @typedef {import('../../contracts.js').StripItem} StripItem */

/** In the order in which they stand. The first two are there from the start; the others come with `buttons()`. */
const TABS = /** @type {const} */ (['rides', 'stalls', 'green', 'path', 'track', 'feast']);
const ALWAYS = ['rides', 'stalls'];

const button = (key, className, onClick, children) => el('button', { class: className, 'data-key': key, onClick }, children);

/** The key of a tab, for `buttons()` and for the tests; the feast has its own, and its words in ./themes.js. */
export const keyOf = (name) => (name === 'feast' ? 'feast' : `tab-${name}`);
const wordOf = (name) => t(name === 'feast' ? 'feast.tab' : `play.tab.${name}`);

/** @param {import('../../contracts.js').PlayCallbacks} callbacks */
export function createDock(callbacks) {
  /** @type {Tab|null} */
  let open = null;
  /** @type {StripItem[]} */
  let items = [];
  let chosen = null;
  let folded = false;
  let bench = { free: 0, all: 0 };
  let shown = [];

  const tools = el('div', { class: 'play-tools', role: 'group' });
  const tabs = TABS.map((name) => {
    const words = el('span', { class: 'play-label' });
    // A tap on the open tab closes it; on one whose row made way, it opens the row again.
    const node = button(keyOf(name), 'btn play-tab', () => callbacks.onTab(open === name && !away() ? null : name), [picture(name), words]);
    tools.append(node);
    keepFitted(words, node);
    return { name, node, words };
  });

  const chip = el('div', { class: 'play-chip', role: 'img', hidden: '' });
  const list = el('div', { class: 'play-items' });
  const strip = el('div', { class: 'play-strip', role: 'group', hidden: '' }, [chip, list]);
  /** @type {Map<string, { node: HTMLElement, art: HTMLElement, words: HTMLElement, mark: HTMLElement, bow: HTMLElement, gift: boolean, drawn: string }>} */
  const made = new Map();

  function entry(kind) {
    const art = el('span', { class: 'play-art' });
    const words = el('span', { class: 'play-label' });
    const mark = el('span', { class: 'play-missing', 'aria-hidden': 'true' });
    const bow = el('span', { class: 'play-bow', 'aria-hidden': 'true' });
    const node = button(`item-${kind}`, 'btn play-item', () => callbacks.onItem(kind), [art, words, mark, bow]);
    return { node, art, words, mark, bow, gift: false, drawn: '' };
  }

  /** Whether the row of the open tab made way, on this screen. */
  const away = () => folded && !strip.getClientRects?.().length;

  function drawItem(item) {
    const found = made.get(item.kind) ?? entry(item.kind);
    made.set(item.kind, found);
    const { node, art, words, mark, bow } = found;
    if (found.gift !== Boolean(item.gift)) {
      found.gift = Boolean(item.gift);
      bow.replaceChildren(...(item.gift ? [picture('bow')] : []));
    }
    node.classList.toggle('play-item--gift', Boolean(item.gift));
    const source = item.picture || item.kind;
    if (found.drawn !== source) {
      found.drawn = source;
      art.replaceChildren(item.picture ? el('img', { src: item.picture, alt: '' }) : picture(item.kind));
    }
    words.textContent = item.name;
    node.setAttribute('aria-pressed', String(chosen === item.kind));
    node.classList.toggle('play-item--not', !item.ready);
    node.setAttribute('aria-disabled', String(!item.ready));
    // A tap still goes through: putting it down then says why not, in Pip's words.
    const why = item.ready ? '' : t(open === 'rides' ? 'play.cartEmpty' : 'play.noFriend');
    const label = item.gift ? t('play.gift', { name: item.name }) : item.name;
    node.setAttribute('aria-label', why ? `${label}, ${why}` : label);
    const empty = item.ready ? '' : open === 'rides' ? 'cart' : 'bench';
    if (mark.getAttribute('data-empty') !== empty) {
      mark.setAttribute('data-empty', empty);
      mark.replaceChildren(...(empty ? [picture(empty)] : []));
    }
    return node;
  }

  /** The cart and its number for rides; the bench and who is free for stalls. */
  function drawChip() {
    // A gift has no number of its own: the cart is read from the first that has one.
    const cart = (open === 'rides' ? items.find((item) => item.left !== undefined)?.left : undefined) ?? null;
    const seats = open === 'stalls' && bench.all > 0;
    chip.hidden = cart === null && !seats;
    if (chip.hidden) return;
    const number = cart ?? bench.free;
    const faces = seats ? Array.from({ length: Math.min(bench.free, 3) }, () => picture('friend', 'play-face')) : [];
    chip.classList.toggle('play-chip--empty', number === 0);
    chip.setAttribute('aria-label', cart === null ? t('play.bench', { free: bench.free, all: bench.all }) : t('play.cart', { count: cart }));
    chip.replaceChildren(
      el('span', { class: 'play-faces' }, faces),
      picture(cart === null ? 'bench' : 'cart'),
      el('b', { text: String(number) }),
    );
  }

  function drawTabs() {
    for (const { name, node, words } of tabs) {
      node.hidden = !ALWAYS.includes(name) && !shown.includes(keyOf(name));
      words.textContent = wordOf(name);
      node.setAttribute('aria-pressed', String(open === name));
      node.setAttribute('aria-label', wordOf(name));
    }
    // Counted over all that stands here, so that a tab of a later package is counted too.
    const count = [...tools.children].filter((node) => !(/** @type {HTMLElement} */ (node).hidden)).length;
    tools.classList.toggle('play-tools--many', count > 4);
    tools.classList.toggle('play-tools--full', count > 5);
    // Only now is it known how wide each is and how large its letters are to start with.
    for (const { node, words } of tabs) fitWord(words, node);
  }

  function draw() {
    drawTabs();
    strip.hidden = !open;
    strip.classList.toggle('play-strip--folded', folded);
    strip.setAttribute('aria-label', open ? wordOf(open) : '');
    // The same kinds as before keep their buttons, and so the focus and the place of the scroll.
    const nodes = open ? items.map(drawItem) : [];
    if (nodes.length !== list.children.length || nodes.some((node, i) => list.children[i] !== node)) list.replaceChildren(...nodes);
    drawChip();
  }

  return {
    nodes: [tools, strip],
    get open() { return open; },
    /** Whether a row is there to be seen. */
    get showing() { return Boolean(open) && !away(); },
    label: draw,
    /** @param {Tab|null} tab @param {StripItem[]} next @param {string|null} picked @param {boolean} [fold] */
    strip(tab, next, picked, fold = false) {
      folded = fold;
      if (tab !== open) list.scrollLeft = 0;
      open = tab;
      items = next;
      chosen = picked;
      draw();
    },
    bench(free, all) {
      bench = { free, all };
      drawChip();
    },
    buttons(next) {
      shown = next;
      drawTabs();
    },
  };
}
