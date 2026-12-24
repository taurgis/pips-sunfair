// The page on which an adult hears every sound of the game, through the game's own audio. For
// development only: `npm run dev`, then open tools/sounds.html. Its words are not the game's.

import { createAudio } from '../src/audio/index.js';
import { DEFAULT_VOLUMES } from '../src/shared/settings.js';

const audio = createAudio();
const byId = (id) => document.getElementById(id);
/** Music starts off: what is judged here is everything else. */
const mix = { ...DEFAULT_VOLUMES, music: 0 };
audio.setMix(mix);

function button(parent, text, onClick) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = text;
  node.addEventListener('click', () => {
    audio.unlock();
    onClick(node);
  });
  byId(parent).append(node);
  return node;
}

const pressed = (node) => node.getAttribute('aria-pressed') === 'true';
function toggle(parent, text, onChange) {
  const node = button(parent, text, () => {
    node.setAttribute('aria-pressed', String(!pressed(node)));
    onChange(pressed(node));
  });
  node.setAttribute('aria-pressed', 'false');
  return node;
}

const effects = (parent, list) => {
  for (const [label, name, detail] of list) button(parent, label, () => audio.sfx(name, detail));
};

effects('build', [
  ['Neerzetten', 'build'], ['Een pad groeit', 'path', { count: 5 }], ['Weghalen', 'remove'], ['Verven', 'paint'],
  ['Oppakken', 'pick'], ['Kan hier niet', 'no'], ['Ongedaan maken', 'undo'], ['Knop', 'button'],
]);
effects('park', [
  ['Ballon komt', 'balloon'], ['Tik op ballon', 'balloonTap'], ['Hartje', 'heart', { count: 1 }], ['Veel hartjes', 'heart', { count: 7 }],
  ['Wolken waaien weg', 'cloud'], ['Vaste gast zwaait', 'guest'], ['Wens komt uit', 'wish'], ['Vuurwerk', 'firework'],
  ['Brief voor morgen', 'letter'], ['Foto', 'photo'], ['Avond', 'evening'], ['Nieuwe ochtend', 'morning'],
]);
effects('stalls', [['IJsje', 'icecream'], ['Frietjes', 'chips'], ['Drinken', 'drink'], ['Wc', 'flush'], ['Vuilbak eet', 'bin']]);
effects('animals', [
  ['Konijn', 'animal', { animal: 'rabbit' }], ['Egel', 'animal', { animal: 'hedgehog' }], ['Pinguïn', 'animal', { animal: 'penguin' }],
  ['Muis', 'animal', { animal: 'mouse' }], ['Mol', 'animal', { animal: 'mole' }], ['Eend', 'animal', { animal: 'duck' }],
  ['Pip', 'animal', { animal: 'pip' }],
]);
effects('giant', [['Ze wordt wakker', 'yawn'], ['Trompet', 'trumpet'], ['Water spuiten', 'spray']]);

/* The park round you: what is switched on is told to the audio, as the game does. */
const RIDES = [
  ['Draaimolen', 'carousel'], ['Rupsbaan', 'caterpillar-train'], ['Theekopjes', 'teacups'], ['Zonnebloemrad', 'sunflower-wheel'],
  ['Zwanenvijver', 'swan-pond'], ['Giraffenglijbaan', 'giraffe-slide'], ['Achtbaan', 'coaster'], ['Olifant', 'elephant'],
];
/** kind -> how near, the last one chosen nearest */
const rides = new Map();
const state = { t: 300, rain: false, sea: false, animals: false, riding: false, lift: false, music: 0, area: 'meadow', evening: false };
/** The rides of the music buttons, in the order in which they are put down: one of each voice first. */
const BAND = ['carousel', 'coaster', 'teacups', 'icecream', 'sunflower-wheel', 'giraffe-slide', 'swan-pond', 'icecream', 'bob-carousel', 'frog-tower'];

function tell() {
  const speed = Number(byId('turn').value);
  const voices = [...rides.keys()].reverse().map((kind, i) => ({ kind, near: 1 - i * 0.15, side: [0, -0.7, 0.7][i % 3], playing: true, speed }));
  voices.push(...BAND.slice(0, state.music).map((kind, i) => ({ kind, near: 1 - i * 0.04, side: [0, -0.5, 0.5][i % 3], playing: true, speed })));
  const animals = state.animals ? { rabbit: 60, duck: 40, penguin: 30, mouse: 30 } : {};
  audio.around(voices, { animals, sea: state.sea ? 1 : 0, area: /** @type {any} */ (state.area), evening: state.evening });
  audio.day(state.t, state.rain ? 'rain' : 'plain', { rain: state.rain ? 1 : 0 });
  audio.along(state.riding ? Number(byId('speed').value) : null, { lift: state.lift });
}

for (const [label, kind] of RIDES) {
  toggle('rides', label, (on) => {
    if (on) rides.set(kind, 1);
    else rides.delete(kind);
    tell();
  });
}

/** Birds and crickets follow the hour; without them the hour is the quiet afternoon. */
const HOURS = { birds: 0, crickets: 1200, quiet: 900 };
state.t = HOURS.quiet;
const hourButtons = [['Vogels (ochtend)', 'birds'], ['Krekels (avond)', 'crickets']].map(([label, key]) => toggle('round', label, (on) => {
  for (const other of hourButtons) if (other.textContent !== label) other.setAttribute('aria-pressed', 'false');
  state.t = on ? HOURS[key] : HOURS.quiet;
  tell();
}));
for (const [label, key] of [['Regen', 'rain'], ['Zee', 'sea'], ['Dieren in de buurt', 'animals']]) {
  toggle('round', label, (on) => {
    state[key] = on;
    tell();
  });
}

effects('along', [['Instappen', 'aboard'], ['Belletje', 'bell'], ['Juichen', 'cheer']]);
toggle('along', 'Rijden', (on) => {
  state.riding = on;
  tell();
});
toggle('along', 'Op de ketting omhoog', (on) => {
  state.lift = on;
  tell();
});
button('along', 'Remmen', () => {
  audio.along(Number(byId('speed').value), { brake: true });
  setTimeout(tell, 600);
});
byId('speed').addEventListener('input', tell);
byId('turn').addEventListener('input', tell);

byId('sun').addEventListener('input', (event) => {
  audio.unlock();
  state.t = Number(event.target.value);
  audio.sfx('sun', { at: state.t });
  tell();
});

/* A short day: seconds from the start, what to say on the page, and what happens. */
const set = (changes) => () => {
  Object.assign(state, changes);
  tell();
};
const ride = (kind, on = true) => () => {
  if (on) rides.set(kind, 1);
  else rides.delete(kind);
  tell();
};
const play = (name, detail) => () => audio.sfx(name, detail);
const DAY = [
  [0, "'s Morgens: vogels, en de zee", [set({ t: 0, rain: false, sea: true, animals: false, riding: false, lift: false }), play('morning')]],
  [4, 'Je zet een draaimolen neer', [play('pick'), () => setTimeout(play('build'), 700), () => setTimeout(play('path', { count: 4 }), 1800)]],
  [8, 'Hij draait, de dieren komen', [ride('carousel'), set({ sea: false, animals: true, t: 250 })]],
  [13, 'Iemand mist iets: een ballon', [play('balloon')]],
  [16, 'Je tikt erop en draait de zon terug', [
    play('balloonTap'), ...[0, 1, 2, 3, 4, 5].map((i) => () => setTimeout(play('sun', { at: 500 - i * 60 }), 900 + i * 150)),
  ]],
  [20, 'Je zet een ijskraam neer', [play('build'), () => setTimeout(play('icecream'), 1700), () => setTimeout(play('animal', { animal: 'rabbit' }), 2600)]],
  [24, 'Een bui', [set({ rain: true, t: 700 }), ride('teacups')]],
  [29, "'s Avonds: krekels en hartjes", [
    set({ rain: false, t: 1150, animals: false }), ride('carousel', false), ride('teacups', false), play('evening'),
    ...[1, 2, 3, 4].map((i) => () => setTimeout(play('heart', { count: i }), 1600 + i * 450)),
  ]],
  [34, 'De wolken waaien weg', [play('cloud')]],
  [37, 'Vuurwerk', [play('firework'), () => setTimeout(play('firework'), 700)]],
  [40, '', [set({ t: HOURS.quiet, sea: false })]],
];
let timers = [];
button('day', 'Speel de dag', () => {
  for (const timer of timers) clearTimeout(timer);
  rides.clear();
  for (const node of document.querySelectorAll('[aria-pressed]')) node.setAttribute('aria-pressed', 'false');
  timers = DAY.map(([at, words, actions]) => setTimeout(() => {
    byId('now').textContent = words;
    for (const action of actions) action();
  }, at * 1000 + 200));
});

for (const [label, mood, text] of [
  ['Pip praat', 'talk', 'Kies een attractie.'], ['Pip juicht', 'cheer', 'Wat een mooi park!'], ['Pip schrikt', 'oops', 'Daar is geen plek.'],
]) button('pip', label, () => audio.pipSay(text, mood));

for (const id of ['master', 'sfx']) {
  byId(id).value = mix[id];
  byId(id).addEventListener('input', (event) => audio.setMix({ [id]: Number(event.target.value) }));
}
const musicToggle = toggle('music', 'Muziek erbij', (on) => audio.setMix({ music: on ? DEFAULT_VOLUMES.music : 0 }));

/* The music: the start tune, or a park with so many rides at one of the places. */
function exclusive(buttons, chosen) {
  for (const other of buttons) other.setAttribute('aria-pressed', String(other === chosen));
}
function listen() {
  if (musicToggle.getAttribute('aria-pressed') !== 'true') musicToggle.click();
  audio.scene(state.music === null ? 'menu' : 'park');
  tell();
}
const counts = [['Begindeuntje', null], ['Leeg park', 0], ['1 attractie', 1], ['3 attracties', 3], ['10 attracties', 10]].map(([label, count]) => {
  const node = button('musicRides', label, () => {
    exclusive(counts, node);
    state.music = count;
    listen();
  });
  return node;
});
const places = [['Weide', 'meadow'], ['Bloementuin', 'garden'], ['Strand', 'beach'], ['Bos', 'forest'], ['Rode rotsen', 'rocks'],
  ['Sneeuwberg', 'snow'], ['Avondlied', 'evening']].map(([label, place]) => {
  const node = button('musicPlace', label, () => {
    exclusive(places, node);
    state.evening = place === 'evening';
    if (place !== 'evening') state.area = place;
    state.music ??= 3;
    listen();
  });
  return node;
});

document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));
tell();
