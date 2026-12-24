/**
 * Every state of the play screen on a page of its own (`npm run dev`, then /tools/play-screen.html): the real
 * screen with made-up data over a picture of the park. `?state=<name>` shows one, `&grey=1` in grey, `&lang=en`.
 */
import '../src/ui/base/index.css';
import { registerMessages, setLocale, t } from '../src/i18n/index.js';
import { createPlayUi } from '../src/ui/play/index.js';
import { nameKey } from '../src/ui/names/index.js';
import { picture } from '../src/ui/play/pictures/index.js';

const NEEDS = ['hungry', 'thirsty', 'toilet', 'paper', 'hot', 'wet', 'waiting', 'afraid'];
const query = new URLSearchParams(location.search);

// The page of the game holds Pip's drawing once; this page borrows it.
async function emblem() {
  const html = await (await fetch('../index.html')).text();
  const found = new DOMParser().parseFromString(html, 'text/html').querySelector('#pip-emblem');
  if (found) document.getElementById('emblem').append(document.importNode(found, true));
}

const item = (kind, more = {}) => ({ kind, name: t(nameKey(kind)), picture: '', ready: true, ...more });
const rides = (left) => ['carousel', 'caterpillar-train', 'teacups', 'sunflower-wheel', 'swan-pond', 'giraffe-slide', 'coaster']
  .map((kind) => item(kind, { left, ready: left > 0 }));
const stalls = (ready) => ['icecream', 'chips', 'drinks', 'toilet', 'bin', 'bench', 'parasol', 'shelter']
  .map((kind) => item(kind, ['icecream', 'chips', 'drinks', 'toilet'].includes(kind) ? { ready } : {}));
const green = () => ['tree', 'tree2', 'pink', 'bush', 'tulip', 'sun', 'shroom', 'rock', 'fence', 'flag', 'lamp'].map((kind) => item(kind));

const balloon = (need, count, x, y, edge = false) => ({
  balloon: { need, count, x: 0, y: 0, first: 0, lead: 0, visitors: [] }, at: [x, y], edge,
});
const marks = [
  { tick: 90, need: 'hungry' }, { tick: 250, need: 'hungry' }, { tick: 255, need: 'toilet' }, { tick: 260, need: 'hungry' },
  { tick: 470, need: 'thirsty' }, { tick: 700, need: 'paper' },
];
const wide = () => window.innerWidth;
const tall = () => window.innerHeight;
const ALL = ['help', 'photo', 'undo', 'album'];
const TABS = ['tab-green', 'tab-path', 'tab-track'];
const evening = (more) => ({
  happy: 37, visitors: 52, hearts: 120, next: { area: 'garden', left: 63 }, opens: null, letters: ['plain'], ...more,
});

/** name → what to show. Each begins from a park at ten in the morning with nothing open. */
export const STATES = {
  start: (ui) => {
    ui.buttons(['help', 'photo']);
    ui.sun(0, [], false);
    ui.say({ key: 'play.say.welcome' }, { point: 'tab-rides' });
  },
  rides: (ui) => ui.strip('rides', rides(3), 'carousel'),
  'cart-empty': (ui) => {
    ui.strip('rides', rides(0), null);
    ui.say({ key: 'play.refuse.cart-empty' });
  },
  stalls: (ui) => {
    ui.strip('stalls', stalls(true), null);
    ui.bench(3, 6);
    ui.say({ key: 'play.say.point' }, { point: 'item-icecream' });
  },
  'no-friend': (ui) => {
    ui.strip('stalls', stalls(false), null);
    ui.bench(0, 6);
    ui.say({ key: 'play.refuse.no-friend' }, { offer: { kind: 'chips', onYes() {} } });
  },
  'all-tabs': (ui) => {
    ui.buttons([...ALL, ...TABS, 'along']);
    ui.strip('green', green(), 'pink');
  },
  balloons: (ui) => ui.balloons([
    balloon('hungry', 4, wide() * 0.34, tall() * 0.45), balloon('thirsty', 12, wide() * 0.7, tall() * 0.58),
    balloon('toilet', 3, 48, 150, true),
  ]),
  'balloons-edge': (ui) => ui.balloons([
    balloon('paper', 2, wide() - 48, tall() * 0.45, true), balloon('wet', 7, wide() * 0.5, tall() - 190, true),
    balloon('hot', 5, 48, tall() * 0.6, true),
  ]),
  running: (ui) => {
    ui.running(true);
    ui.sun(640, marks, false);
  },
  refused: (ui) => ui.say({ key: 'play.refuse.clouds' }),
  evening: (ui) => {
    ui.sun(1200, marks, true);
    ui.evening(evening({}));
  },
  'evening-letters': (ui) => {
    ui.sun(1200, marks, true);
    ui.evening(evening({ letters: ['plain', 'warm', 'rain'], opens: 'garden' }));
  },
  guest: (ui) => {
    ui.buttons([...ALL, 'along', 'follow']);
    // What a visitor wears comes with the drawn animals; here are words to see the card with.
    registerMessages('demo', { nl: { cap: 'met de rode pet' }, en: { cap: 'with the red cap' } });
    ui.guest({
      n: 3, animal: 'rabbit', wears: { key: 'demo.cap' }, book: ['carousel', 'hungry', 'teacups', 'swan-pond'], done: 2,
      now: { key: 'play.say.watching' },
    });
  },
};

/** The eight needs beside each other, at 40 px and larger. */
function needsSheet() {
  const sheet = document.createElement('div');
  sheet.id = 'needs';
  for (const big of [false, true]) {
    for (const grey of [false, true]) {
      const row = document.createElement('div');
      row.className = grey ? 'grey' : '';
      for (const need of NEEDS) {
        const figure = document.createElement('figure');
        const svg = picture(`need-${need}`);
        if (big) svg.style.cssText = 'width:56px;height:56px';
        figure.append(svg, document.createTextNode(t(`play.need.${need}`)));
        row.append(figure);
      }
      sheet.append(row);
    }
  }
  document.body.append(sheet);
}

function menu() {
  const list = document.createElement('div');
  list.id = 'states';
  for (const name of [...Object.keys(STATES), 'needs']) {
    for (const [extra, words] of [['', name], ['&grey=1', `${name} (grijs)`]]) {
      const link = document.createElement('a');
      link.href = `?state=${name}${extra}`;
      link.textContent = words;
      list.append(link);
    }
  }
  document.body.append(list);
}

async function show() {
  setLocale(query.get('lang') ?? 'nl');
  await emblem();
  const name = query.get('state');
  if (query.get('grey')) document.body.classList.add('grey');
  if (name === 'needs') return needsSheet();
  if (!STATES[name]) return menu();
  let tab = null;
  const ui = createPlayUi(document.getElementById('ui-root'), {
    onSun: (at) => ui.sun(at, marks, at >= 1140),
    onRun: (on) => ui.running(on),
    onTab: (next) => {
      tab = next;
      ui.strip(tab, tab === 'rides' ? rides(3) : tab === 'stalls' ? stalls(true) : green(), null);
    },
    onItem: (kind) => ui.strip(tab, tab === 'rides' ? rides(3) : tab === 'stalls' ? stalls(true) : green(), kind),
    onBalloon() {}, onUndo() {}, onHelp() {}, onLetter() {}, onOpen() {}, onFollow: () => ui.guest(null), onPhoto() {}, onAlong() {},
    onAlbum() {}, onHome() {}, onSettings() {}, onRead() {},
  });
  ui.buttons(ALL);
  ui.sun(230, marks, false);
  STATES[name](ui);
  document.body.dataset.ready = name;
  return null;
}

show();
