/** The buttons that say a line again, with sound on and off, with a voice and without one: none of them is ever dead. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createReader } from '../../../src/audio/read-aloud.js';
import { createVoice } from '../../../src/app/voice.js';
import { setLocale, t } from '../../../src/i18n/index.js';
import { createEveningCard } from '../../../src/ui/play/evening.js';
import { createGuestCard } from '../../../src/ui/play/guest.js';
import { createPlayUi } from '../../../src/ui/play/index.js';
import { createSay } from '../../../src/ui/play/say.js';
import '../../../src/ui/names/index.js';
import { installPlayDom, keyed, recorder, under } from './dom.js';

const LINE = { key: 'play.say.nice' };
const VISITOR = { n: 1, animal: 'duck', look: 0, paint: 0, now: { key: 'play.follow.walk' }, to: 'carousel', book: [], done: 0 };
const EVENING = { happy: 1, visitors: 2, hearts: 3, next: null, opens: null, letters: ['plain'] };

/** The device and the save: what was read, what Pip chirped, and whether the sound is off. */
function device(context, { muted, voice }) {
  let clock = 1000;
  context.mock.method(performance, 'now', () => clock);
  context.mock.timers.enable({ apis: ['setTimeout'] });
  installPlayDom();
  setLocale('nl');
  const read = [];
  const chirped = [];
  const save = { muted };
  const changes = [];
  const reader = createReader({ getLocale: () => 'nl', isEnabled: () => true, isMuted: () => save.muted }, {
    synth: {
      getVoices: () => [{ name: 'v', lang: voice ? 'nl-NL' : 'fr-FR', localService: true }],
      speak: (utterance) => read.push(utterance.text),
      cancel() {},
    },
    Utterance: function Utterance(text) { this.text = text; },
    setTimer: () => 0,
    clearTimer() {},
  });
  const speaker = createVoice({
    reader,
    state: () => ({ save, change: (patch) => { changes.push(patch); Object.assign(save, patch); } }),
    audio: { unlock() {}, pipSay: (words) => chirped.push(words) },
  });
  const { callbacks } = recorder({ speaker, onRead: (line) => reader.speak(t(line.key, line.vars)) });
  return { callbacks, read, chirped, save, changes, later: (ms) => { clock += ms; } };
}

/**
 * The three places with such a button: each with its button, the box the offer comes in, the words it says, and how it
 * goes and comes back.
 */
const PLACES = {
  'Pip\u2019s words': (callbacks) => {
    const say = createSay(callbacks, globalThis.document.body);
    say.show(LINE, { stay: true });
    const [box] = say.nodes;
    const again = () => { say.show(null); say.show(LINE, { stay: true }); };
    return { box, button: () => keyed(box, 'read'), words: () => t(LINE.key), again };
  },
  'the evening card': (callbacks) => {
    const card = createEveningCard(callbacks);
    card.show(EVENING);
    card.ask(LINE);
    const again = () => { card.show(null); card.show(EVENING); card.ask(LINE); };
    return { box: card.node, button: () => keyed(card.node, 'evening-read'), words: () => t(LINE.key), again };
  },
  'a visitor\u2019s card': (callbacks) => {
    const card = createGuestCard(callbacks);
    card.show(VISITOR);
    const says = () => under(card.node).find((one) => one.className === 'play-unseen').textContent;
    const again = () => { card.show(null); card.show(VISITOR); };
    return { box: card.node, button: () => keyed(card.node, 'guest-to'), words: says, again };
  },
};

const offered = (box) => under(box).find((one) => one.className === 'play-sound-offer' && one.children.length > 0) ?? null;

for (const [name, place] of Object.entries(PLACES)) {
  test(`${name}: with sound and a voice a tap reads the line`, (context) => {
    const { callbacks, read, chirped } = device(context, { muted: false, voice: true });
    const { box, button, words } = place(callbacks);
    button().click();
    assert.deepEqual([read, chirped], [[words()], []]);
    assert.equal(offered(box), null);
  });

  test(`${name}: with sound and no voice Pip chirps the line`, (context) => {
    const { callbacks, read, chirped } = device(context, { muted: false, voice: false });
    const { button, words } = place(callbacks);
    button().click();
    assert.deepEqual([read, chirped], [[], [words()]]);
  });

  test(`${name}: with sound off the first tap offers it, and the next puts it on and reads`, (context) => {
    const { callbacks, read, changes, later } = device(context, { muted: true, voice: true });
    const { box, button, words } = place(callbacks);
    button().click();
    assert.deepEqual([read, changes], [[], []]);
    const offer = offered(box);
    assert.ok(offer, 'the offer stands there');
    assert.ok(under(offer).some((one) => one.textContent === t('play.soundOn')));
    // A jumpy finger is the same tap.
    later(100);
    offer.click();
    assert.deepEqual(changes, []);
    later(600);
    offer.click();
    assert.deepEqual(changes, [{ muted: false, soundChosen: true }]);
    assert.deepEqual(read, [words()]);
    assert.equal(offered(box), null);
  });

  test(`${name}: an offer goes with what it stood under, and comes back only after a tap`, (context) => {
    const { callbacks } = device(context, { muted: true, voice: true });
    const { box, button, again } = place(callbacks);
    assert.equal(offered(box), null, 'no offer before a tap');
    button().click();
    assert.ok(offered(box));
    again();
    assert.equal(offered(box), null);
  });

  test(`${name}: with sound off and no voice there is no button`, (context) => {
    const { callbacks } = device(context, { muted: true, voice: false });
    const { box, button } = place(callbacks);
    const node = button();
    assert.ok(!node || node.hidden || node.disabled, 'nothing to tap');
    assert.equal(offered(box), null);
  });
}

test('the offer under one visitor is not there for the next one', (context) => {
  const { callbacks } = device(context, { muted: true, voice: true });
  const card = createGuestCard(callbacks);
  card.show(VISITOR);
  keyed(card.node, 'guest-to').click();
  assert.ok(offered(card.node));
  card.show({ ...VISITOR, n: 2, animal: 'mouse' });
  assert.equal(offered(card.node), null);
});

test('the screen of the park is made before the save is read, and learns of the sound when it is', (context) => {
  device(context, { muted: false, voice: true });
  let loaded = null;
  const reader = createReader({ getLocale: () => 'nl', isEnabled: () => true, isMuted: () => loaded.save.muted }, {
    synth: { getVoices: () => [], speak() {}, cancel() {} }, Utterance: function Utterance() {},
  });
  const speaker = createVoice({ reader, state: () => loaded, audio: { unlock() {} } });
  const { callbacks } = recorder({ speaker, onRead() {} });
  const ui = createPlayUi(globalThis.document.body, callbacks);
  ui.say(LINE, { stay: true });
  assert.equal(keyed(ui.root, 'read').hidden, true);
  loaded = { save: { muted: false } };
  speaker.changed();
  assert.equal(keyed(ui.root, 'read').hidden, false);
  ui.dispose();
});
