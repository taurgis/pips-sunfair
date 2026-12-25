/**
 * Every state of the play screen on a page of its own (`npm run dev`, then /tools/play-screen.html): the real
 * screen with made-up data over a picture of the park. `?state=<name>` shows one, `&grey=1` in grey, `&lang=en`.
 */
import '../src/ui/base/index.css';
import { setLocale, t } from '../src/i18n/index.js';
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

const balloon = (need, x, y, edge = false, look = undefined) => ({
  balloon: { need, count: 4, x: 0, y: 0, first: 0, lead: 0, visitors: [] }, at: [x, y], edge, look,
});
const wide = () => window.innerWidth;
const tall = () => window.innerHeight;
const ALL = ['help', 'photo', 'undo', 'album'];
const TABS = ['tab-green', 'tab-path', 'tab-track'];
const evening = (more) => ({
  happy: 37, visitors: 52, hearts: 120, next: { area: 'garden', left: 63, from: 0.1, to: 0.7 }, opens: null, letters: ['plain'],
  faces: ['rabbit', 'duck', 'mole', 'penguin'].map((animal, n) => ({ animal, look: n % 3, paint: n })), ...more,
});

/** name → what to show. Each begins from a park at ten in the morning with nothing open. */
export const STATES = {
  start: (ui) => {
    ui.buttons(['help', 'photo']);
    ui.sun(0, false);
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
    balloon('hungry', wide() * 0.34, tall() * 0.45), balloon('thirsty', wide() * 0.7, tall() * 0.58),
    balloon('toilet', 48, 150, true),
  ]),
  helped: (ui) => {
    ui.balloons([balloon('hungry', wide() * 0.34, tall() * 0.45, false, 'glad'), balloon('thirsty', wide() * 0.7, tall() * 0.58, false, 'here')]);
    ui.hearts([0, 1, 2, 3].map((n) => ({ x: wide() * (0.3 + n * 0.1), y: tall() * 0.3, size: 1, seen: 1 })));
  },
  'balloons-edge': (ui) => ui.balloons([
    balloon('paper', wide() - 48, tall() * 0.45, true), balloon('wet', wide() * 0.5, tall() - 190, true),
    balloon('hot', 48, tall() * 0.6, true),
  ]),
  running: (ui) => {
    ui.running(true);
    ui.sun(640, false);
  },
  refused: (ui) => ui.say({ key: 'play.refuse.clouds' }),
  evening: (ui) => {
    ui.sun(1200, true);
    ui.evening(evening({}));
  },
  'evening-letters': (ui) => {
    ui.sun(1200, true);
    ui.evening(evening({ letters: ['plain', 'warm', 'rain'], opens: 'garden', next: { area: 'garden', left: 0, from: 0.4, to: 1 } }));
  },
  guest: (ui) => {
    ui.buttons([...ALL, 'along', 'follow']);
    ui.guest({
      n: 3, animal: 'rabbit', look: 0, paint: 0, to: 'teacups', mood: 'hungry', book: ['carousel', 'hungry', 'teacups', 'swan-pond'], done: 2,
      now: { key: 'follow.going' },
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
    onSun: (at) => ui.sun(at, at >= 1140),
    onRun: (on) => ui.running(on),
    onTab: (next) => {
      tab = next;
      ui.strip(tab, tab === 'rides' ? rides(3) : tab === 'stalls' ? stalls(true) : green(), null);
    },
    onItem: (kind) => ui.strip(tab, tab === 'rides' ? rides(3) : tab === 'stalls' ? stalls(true) : green(), kind),
    onBalloon() {}, onStep() {}, onHelp() {}, onLetter() {}, onOpen() {}, onFollow: () => ui.guest(null), onPhoto() {}, onAlong() {},
    onAlbum() {}, onHome() {}, onSettings() {}, onRead() {},
  });
  ui.buttons(ALL);
  ui.sun(230, false);
  STATES[name](ui);
  document.body.dataset.ready = name;
  return null;
}

show();
