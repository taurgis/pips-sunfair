/** The play screen as a whole: which buttons are there, run and stop, Escape, and leaving nothing behind. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayUi } from '../../../src/ui/play/index.js';
import { drawings, installPlayDom, keyed, recorder, under } from './dom.js';

function screen() {
  const page = installPlayDom();
  const { asked, callbacks } = recorder();
  const ui = createPlayUi(page.document.body, callbacks);
  return { page, ui, asked, key: (name) => keyed(ui.root, name) };
}

test('the buttons that come later are not there at the start', () => {
  const { ui, key } = screen();
  assert.deepEqual(['help', 'undo', 'photo', 'album'].map((name) => key(name).hidden), [false, true, true, true]);
  ui.buttons(['help', 'undo', 'photo']);
  assert.deepEqual(['undo', 'photo', 'album'].map((name) => key(name).hidden), [false, false, true]);
});

test('after an undo there is a redo, and Undo stays where it was, dimmed when nothing is left to take back', () => {
  const { ui, key, asked } = screen();
  ui.buttons(['help', 'undo']);
  assert.equal(key('redo').hidden, true);
  ui.buttons(['help', 'redo']);
  assert.deepEqual([key('undo').hidden, key('undo').disabled, key('redo').hidden], [false, true, false]);
  assert.ok(!key('undo').classList.contains('play-undo--rest'), 'it does not rest while there is a way forward');
  assert.equal(key('redo').getAttribute('aria-label'), 'Opnieuw doen');
  ui.buttons(['help', 'undo', 'redo']);
  key('undo').click();
  key('redo').click();
  assert.deepEqual(asked.filter(([name]) => name === 'onStep').map(([, way]) => way), ['undo', 'redo']);
});

test('every button has words for a screen reader', () => {
  const { ui } = screen();
  ui.buttons(['help', 'undo', 'photo', 'album']);
  ui.strip('rides', [{ kind: 'carousel', name: 'Draaimolen', picture: '', ready: true, left: 3 }], null);
  ui.evening({ happy: 1, visitors: 2, hearts: 3, next: null, opens: null, letters: ['plain'] });
  const seen = (node) => !node || (!node.hidden && seen(node.parent));
  const buttons = under(ui.root).filter((one) => one.tagName === 'BUTTON' && seen(one));
  assert.ok(buttons.length > 11);
  for (const button of buttons) {
    const words = button.getAttribute('aria-label') ?? under(button).map((one) => one.textContent).join('');
    assert.ok(words.length > 1, `words for ${button.getAttribute('data-key')}`);
  }
});

test('run turns into stop, with its own drawing and words', () => {
  const { ui, key, asked } = screen();
  key('run').click();
  ui.running(true);
  assert.equal(key('run').getAttribute('aria-label'), 'Zet de zon stil');
  assert.deepEqual(drawings(key('run')), ['pause']);
  key('run').click();
  assert.deepEqual(asked, [['onRun', true], ['onRun', false]]);
});

test('Escape closes the tray and keeps the keyboard on Build', () => {
  const { ui, key, asked, page } = screen();
  ui.strip('stalls', [], null);
  ui.root.dispatch('keydown', { key: 'Escape' });
  assert.deepEqual(asked, [['onTab', null]]);
  assert.equal(page.document.activeElement, key('build'));
  ui.strip(null, [], null);
  ui.root.dispatch('keydown', { key: 'Escape' });
  assert.equal(asked.length, 1);
});

test('closing the screen takes it off the page', () => {
  const { ui, page } = screen();
  assert.ok(page.document.body.contains(ui.root));
  ui.dispose();
  assert.ok(!page.document.body.contains(ui.root));
});

test('the backpack opens with words, and a choice, Escape or a tap beside it closes it', () => {
  const { page, ui, key, asked } = screen();
  ui.buttons(['help', 'photo', 'album', 'round']);
  const sack = under(ui.root).find((node) => node.className === 'play-sack');
  assert.equal(sack.hidden, true);
  key('pack').click();
  assert.equal(sack.hidden, false);
  const words = under(sack).filter((node) => node.className === 'play-label').map((node) => node.textContent);
  assert.deepEqual(words, ['Album', 'Zo werkt het', 'Draaien', 'Instellingen']);
  key('album').click();
  assert.equal(sack.hidden, true);
  assert.deepEqual(asked, [['onAlbum']]);
  key('pack').click();
  ui.root.dispatch('keydown', { key: 'Escape', stopPropagation: () => {} });
  assert.equal(sack.hidden, true);
  assert.equal(page.document.activeElement, key('pack'));
});

test('while the view is turned, the button that turns it stands outside the backpack too', () => {
  const { ui, key } = screen();
  ui.buttons(['help', 'round']);
  assert.equal(key('turned').hidden, true);
  ui.side(1, 1);
  assert.equal(key('turned').hidden, false);
  ui.side(0, 0);
  assert.equal(key('turned').hidden, true);
});

test('the button for a faster day: pressed while it is on, three arrows at the fastest, and words with the speed', () => {
  const { ui, key, asked } = screen();
  const fast = key('fast');
  assert.deepEqual([fast.getAttribute('aria-label'), fast.getAttribute('aria-pressed'), drawings(fast)], ['Sneller', 'false', ['fast']]);
  fast.click();
  assert.deepEqual(asked.at(-1), ['onSpeed']);
  ui.speed(3);
  assert.deepEqual([fast.getAttribute('aria-label'), fast.getAttribute('aria-pressed'), drawings(fast)], ['Sneller: 3 keer', 'true', ['fast']]);
  ui.speed(6);
  assert.deepEqual([fast.getAttribute('aria-label'), drawings(fast)], ['Sneller: 6 keer', ['faster']]);
  ui.speed(1);
  assert.deepEqual([fast.getAttribute('aria-pressed'), drawings(fast)], ['false', ['fast']]);
});
