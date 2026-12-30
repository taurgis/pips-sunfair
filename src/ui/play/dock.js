/**
 * @file The bottom of the play screen: the Build button, the one tray that it opens, and what is in the hand
 * (docs/screen.md). The tray shows the kinds, or the things of one kind with that kind in front, as the way back.
 * What it shows follows from what the game says (`strip`); only the row of kinds is its own. Buttons are changed in
 * place, so that the keyboard keeps its place.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { fitWord, keepFitted } from './fit.js';
import { halve, pinned } from './halve.js';
import { picture } from './pictures/index.js';

/** @typedef {import('../../contracts.js').Tab} Tab */
/** @typedef {import('../../contracts.js').StripItem} StripItem */

/** In the order in which they stand. The first two are there from the start; the others come with `buttons()`. */
const TABS = /** @type {const} */ (['rides', 'stalls', 'green', 'path', 'track', 'feast']);
const ALWAYS = ['rides', 'stalls'];
/** A word of a kind is not read any more when it is smaller: it goes over two lines instead. */
const SMALLEST = 13;

/** A card that stands close has its word on two lines at most, of 14 px each: a third would fall out of it. */
const TWO_LINES = 31;
const twoLines = (/** @type {HTMLElement} */ card) => (card.querySelector('.play-label')?.clientHeight ?? 0) <= TWO_LINES;

const button = (key, className, onClick, children) => el('button', { class: className, 'data-key': key, onClick }, children);

/** The key of a tab, for `buttons()` and for the tests; the feast has its own, and its words in ./themes.js. */
export const keyOf = (name) => (name === 'feast' ? 'feast' : `tab-${name}`);
const wordOf = (name) => t(name === 'feast' ? 'feast.tab' : `play.tab.${name}`);

/**
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {() => void} [moved] a button came or went through the tray itself
 */
export function createDock(callbacks, moved = () => {}) {
  /** @type {Tab|null} */
  let tab = null;
  /** @type {StripItem[]} */
  let items = [];
  let picked = null;
  let folded = false;
  /** The six kinds are on show. */
  let kinds = false;
  /** Among the rails or on the path tab something was chosen. */
  let took = false;
  /** Where Build opens again. @type {Tab|null} */
  let last = null;
  let lastStraight = false;
  /** @type {number|null} */
  let cart = null;
  let bench = { free: 0, all: 0 };
  let shown = [];
  /** Whose things stood in the row at the last picture. @type {Tab|null} */
  let shownTab = null;

  /** There is always a kind chosen on these, so the game cannot tell whether the child has taken one. */
  const lined = () => tab === 'path' || tab === 'track';
  /** A path before water came, or a coaster before the train: there is nothing to choose, it goes straight into the hand. */
  const straight = () => lined() && !items.length;
  const inHand = () => !kinds && Boolean(tab) && tab !== 'feast'
    && (straight() || (picked !== null && (!lined() || took || folded)));
  const view = () => {
    if (kinds) return 'kinds';
    return !tab || folded || inHand() ? 'closed' : 'things';
  };

  const own = () => {
    draw();
    moved();
  };

  function open(name) {
    kinds = false;
    took = false;
    last = name;
    callbacks.onTab(name);
    own();
  }

  function shut() {
    kinds = false;
    callbacks.onTab(null);
    own();
  }

  function showKinds() {
    callbacks.onTab(null);
    kinds = true;
    own();
  }

  /** Whether the game shows this kind by now. */
  const there = (name) => ALWAYS.includes(name) || shown.includes(keyOf(name));

  const count = el('b', { class: 'play-count', 'aria-hidden': 'true', hidden: '' });
  const word = el('span', { class: 'play-label' });
  const build = button('build', 'btn play-build', () => (last && !lastStraight && there(last) ? open(last) : showKinds()),
    [picture('build'), word, count]);

  const tools = el('div', { class: 'play-tools', role: 'group' });
  const tabs = TABS.map((name) => {
    const words = el('span', { class: 'play-label' });
    const mark = el('b', { class: 'play-count', 'aria-hidden': 'true', hidden: '' });
    // In the row of kinds a tap opens one; in front of its things, the same button is the way back.
    const node = button(keyOf(name), 'btn play-tab', () => (view() === 'things' ? showKinds() : open(name)),
      [picture(name), words, mark, icon('back', 'play')]);
    tools.append(node);
    keepFitted(words, node, SMALLEST);
    return { name, node, words, mark };
  });

  const list = el('div', { class: 'play-items' });
  // A section with a name (set when it is drawn) is a landmark of its own.
  const tray = el('section', { class: 'play-tray', hidden: '' }, [tools, list]);
  const close = button('tray-close', 'btn play-close-tray', () => shut(), [icon('close', 'play')]);
  const art = el('span', { class: 'play-art' });
  const held = button('hand', 'btn play-held', () => {
    took = false;
    if (straight()) showKinds();
    else open(tab);
  }, [art]);
  const drop = button('drop', 'play-drop', () => shut(), [icon('close', 'play')]);

  /** @type {Map<string, { node: HTMLElement, art: HTMLElement, words: HTMLElement, mark: HTMLElement, bow: HTMLElement, gift: boolean, drawn: string }>} */
  const made = new Map();

  function entry(kind) {
    const look = el('span', { class: 'play-art' });
    const words = el('span', { class: 'play-label' });
    const mark = el('span', { class: 'play-missing', 'aria-hidden': 'true' });
    const bow = el('span', { class: 'play-bow', 'aria-hidden': 'true' });
    const node = button(`item-${kind}`, 'btn play-item', () => {
      took = true;
      callbacks.onItem(kind);
      own();
    }, [look, words, mark, bow]);
    return { node, art: look, words, mark, bow, gift: false, drawn: '' };
  }

  /** The drawing of a thing: its own, or a picture baked from its model. */
  const lookOf = (item) => (item.picture ? el('img', { src: item.picture, alt: '' }) : picture(item.kind));

  function drawItem(item, i) {
    const found = made.get(item.kind) ?? entry(item.kind);
    made.set(item.kind, found);
    const { node, art: look, words, mark, bow } = found;
    if (found.gift !== Boolean(item.gift)) {
      found.gift = Boolean(item.gift);
      bow.replaceChildren(...(item.gift ? [picture('bow')] : []));
    }
    node.classList.toggle('play-item--gift', Boolean(item.gift));
    node.classList.toggle('play-item--first', i > 0 && item.group !== items[i - 1].group);
    const source = item.picture || item.kind;
    if (found.drawn !== source) {
      found.drawn = source;
      look.replaceChildren(lookOf(item));
    }
    words.textContent = item.name;
    node.setAttribute('aria-pressed', String(picked === item.kind && (!lined() || took)));
    node.classList.toggle('play-item--not', !item.ready);
    node.setAttribute('aria-disabled', String(!item.ready));
    // A tap still goes through: putting it down then says why not, in Pip's words.
    const why = item.ready ? '' : t(tab === 'rides' ? 'play.cartEmpty' : 'play.noFriend');
    const label = item.gift ? t('play.gift', { name: item.name }) : item.name;
    node.setAttribute('aria-label', why ? `${label}, ${why}` : label);
    const empty = item.ready ? '' : tab === 'rides' ? 'cart' : 'bench';
    if (mark.getAttribute('data-empty') !== empty) {
      mark.setAttribute('data-empty', empty);
      mark.replaceChildren(...(empty ? [picture(empty)] : []));
    }
    return node;
  }

  const number = (node, value) => {
    node.hidden = value === null;
    if (value !== null) node.textContent = String(value);
  };

  function drawTabs() {
    const things = view() === 'things';
    for (const { name, node, words, mark } of tabs) {
      node.hidden = !there(name) || (things && name !== tab);
      node.classList.toggle('play-tab--back', things && name === tab);
      node.setAttribute('aria-pressed', String(name === tab));
      words.textContent = wordOf(name);
      const free = name === 'stalls' && bench.all > 0 ? bench.free : null;
      const left = name === 'rides' ? cart : null;
      number(mark, things ? null : left ?? free);
      const says = [wordOf(name)];
      if (left !== null) says.push(t('play.cart', { count: left }));
      if (free !== null) says.push(t('play.bench', { free, all: bench.all }));
      node.setAttribute('aria-label', things && name === tab ? t('play.back', { name: wordOf(name) }) : says.join(', '));
    }
    // Only now is it known how wide each is and how large its letters are to start with.
    for (const { node, words } of tabs) fitWord(words, node, SMALLEST);
  }

  /**
   * On an upright phone, cards that all fit when they stand a little closer are all shown (dock.css). Else the row goes on: it is cut
   * half way through a card, so that it is seen to go on, and nothing beside it is left empty.
   */
  function cut() {
    const cards = /** @type {HTMLElement[]} */ ([...list.children]);
    list.style.maxWidth = '';
    list.classList.remove('play-items--close');
    for (const card of cards) card.style.minWidth = '';
    const goesOn = () => list.clientWidth && list.scrollWidth > list.clientWidth + 1;
    if (!goesOn()) return;
    if (pinned()) {
      list.classList.add('play-items--close');
      if (!goesOn() && cards.every(twoLines)) return;
      list.classList.remove('play-items--close');
    }
    halve(list, cards);
  }

  /** What the Build button and the hand show. */
  function drawRest() {
    word.textContent = t('play.build');
    number(count, cart || null);
    build.setAttribute('aria-label', cart ? `${t('play.build')}, ${t('play.cart', { count: cart })}` : t('play.build'));
    close.setAttribute('aria-label', t('play.trayClose'));
    drop.setAttribute('aria-label', t('play.drop'));
    const now = view();
    build.hidden = now !== 'closed' || inHand();
    close.hidden = now === 'closed';
    held.hidden = drop.hidden = now !== 'closed' || !inHand();
    if (held.hidden) return;
    const item = straight() ? null : items.find((one) => one.kind === picked);
    const name = item?.name ?? wordOf(tab);
    art.replaceChildren(item ? lookOf(item) : picture(picked && !straight() ? picked : tab));
    held.setAttribute('aria-label', t('play.held', { name }));
  }

  function draw() {
    const now = view();
    drawTabs();
    tray.hidden = now === 'closed';
    tray.classList.toggle('play-tray--kinds', now === 'kinds');
    tray.setAttribute('aria-label', tab ? wordOf(tab) : t('play.build'));
    // The same things as before keep their buttons, and so the focus and the place of the scroll.
    const nodes = now === 'things' ? items.map(drawItem) : [];
    if (nodes.length !== list.children.length || nodes.some((node, i) => list.children[i] !== node)) list.replaceChildren(...nodes);
    const comes = now === 'things' && (list.hidden || tab !== shownTab);
    shownTab = tab;
    list.hidden = now !== 'things';
    drawRest();
    cut();
    // A row that comes back starts at its front, where the last things stand. Only a row on the screen scrolls.
    if (comes) list.scrollLeft = 0;
  }

  return {
    nodes: [build, tray, close, held, drop],
    get open() { return view() !== 'closed'; },
    /** Something is in the hand. */
    get holds() { return inHand(); },
    /** Which of the three is on the screen: 'closed', 'kinds' or 'things'. */
    get view() { return view(); },
    label: draw,
    /** @param {Tab|null} next @param {StripItem[]} things @param {string|null} chosen @param {boolean} [fold] */
    strip(next, things, chosen, fold = false) {
      if (next !== tab) took = false;
      tab = next;
      items = things;
      picked = chosen;
      folded = fold;
      if (next || fold) kinds = false;
      if (next) {
        last = next;
        lastStraight = straight();
      }
      draw();
    },
    /** The keyboard's way out: the tray closes. */
    shut() {
      shut();
      build.focus?.();
    },
    cart(number_) {
      cart = number_;
      drawTabs();
      drawRest();
    },
    bench(free, all) {
      bench = { free, all };
      drawTabs();
    },
    buttons(next) {
      shown = next;
      drawTabs();
    },
  };
}
