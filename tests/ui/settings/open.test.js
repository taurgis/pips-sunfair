/** The settings open with this game's own parts and words; the dialog itself is pips-engine's. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BREAK_CHOICES } from '../../../src/shared/play-time.js';
import { QUALITY_CHOICES } from '../../../src/shared/settings.js';
import messages from '../../../src/ui/settings/messages.js';
import { setUp } from './harness.js';

const keys = (ui) => ui.all().map((node) => node.getAttribute('data-key')).filter(Boolean);
const switches = (ui) => ui.all().filter((node) => node.getAttribute('role') === 'switch').map((node) => node.getAttribute('data-key'));
const SWITCHES = ['sound', 'readAloud', 'calm', 'leftHanded', 'balloons'];

test('the balloons stand after the other switches, lead no further and reach the game', () => {
  const ui = setUp();
  ui.settings.open('settings');
  const firstPage = ['sound', 'readAloud', 'volume', 'calm', 'leftHanded', 'balloons', 'language', 'grownups'];
  assert.deepEqual(keys(ui), firstPage);
  assert.ok(ui.text().includes(messages.en.balloonsHelp));
  ui.press('balloons');
  assert.deepEqual(ui.app.changes.at(-1), { balloons: false });
  assert.equal(ui.find('balloons').getAttribute('aria-checked'), 'false');
  assert.equal(ui.document.activeElement, ui.find('balloons'), 'the focus stays on the switch');
  assert.deepEqual(keys(ui), firstPage);
  ui.enterCorner('access');
  assert.deepEqual(switches(ui), SWITCHES);
  assert.equal(ui.find('balloons').getAttribute('aria-checked'), 'false');
});

test('the corner offers this game’s picture qualities and counts breaks in park days', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner();
  assert.deepEqual(keys(ui).filter((key) => key.startsWith('break-')), BREAK_CHOICES.map((count) => `break-${count}`));
  assert.ok(ui.text().includes(messages.en.breaks));
  ui.press('tab-game');
  assert.deepEqual(keys(ui).filter((key) => key.startsWith('quality-')), QUALITY_CHOICES.map((id) => `quality-${id}`));
  assert.ok(ui.text().includes(messages.en.qualityLow));
});

test('a save of a newer version and starting again are said in the words of this game', () => {
  const ui = setUp({ stores: false, newer: true });
  ui.settings.open('settings');
  ui.enterCorner('saves');
  assert.equal(ui.all().find((node) => node.className === 'settings-warning').textContent, messages.en.newerSave);
  ui.press('reset');
  ui.answerRight();
  assert.ok(ui.text().includes(messages.en.resetQuestion));
});
