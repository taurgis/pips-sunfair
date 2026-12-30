import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSaves } from '../../src/app/merge-saves.js';

const today = (day, patch = {}) => ({ day, seconds: 0, bonus: 0, days: 0, sinceBreak: 0, ...patch });
const island = (park, more = {}) => ({ park, yesterday: null, free: null, album: [], help: {}, guests: {}, face: 0, ...more });
const save = (patch = {}) => ({ islands: [null, null, null], last: 0, muted: true, playToday: today('2026-12-22'), playLog: {}, ...patch });
const photos = (...ids) => ids.map((id) => ({ id }));

test('nothing changed here: the other tab’s save comes over whole', () => {
  const base = save({ islands: [island('a'), null, null] });
  const theirs = save({ islands: [null, island('b'), null], muted: false });
  assert.deepEqual(mergeSaves(base, base, theirs), theirs);
});

test('each tab’s own island stays: brother and sister at once', () => {
  const base = save({ islands: [island('a'), null, null] });
  const ours = save({ islands: [island('a2'), null, null] });
  const theirs = save({ islands: [island('a'), island('b'), null] });
  assert.deepEqual(mergeSaves(base, ours, theirs).islands.map((one) => one?.park ?? null), ['a2', 'b', null]);
});

test('one island changed in both tabs: each field that changed here, and the photos of both', () => {
  const base = save({ islands: [island('a', { album: photos('1', '2') }), null, null] });
  const ours = save({ islands: [island('a2', { album: photos('1', '3') }), null, null] });
  const theirs = save({ islands: [island('a', { free: 'f', album: photos('1', '2', '4') }), null, null] });
  const merged = mergeSaves(base, ours, theirs).islands[0];
  assert.deepEqual([merged.park, merged.free], ['a2', 'f']);
  assert.deepEqual(merged.album.map((photo) => photo.id), ['1', '4', '3'], 'what was thrown away here stays away');
});

test('a later day wins over an earlier one', () => {
  const base = save({ playToday: today('2026-12-21', { seconds: 500 }) });
  const later = today('2026-12-22', { seconds: 9 });
  const older = today('2026-12-21', { seconds: 700 });
  assert.deepEqual(mergeSaves(base, save({ playToday: later }), save({ playToday: older })).playToday, later);
  assert.deepEqual(mergeSaves(base, save({ playToday: older }), save({ playToday: later })).playToday, later);
});

test('a break reminder given here starts the count again', () => {
  const at = (sinceBreak, days) => save({ playToday: today('2026-12-22', { sinceBreak, days }) });
  assert.equal(mergeSaves(at(2, 2), at(0, 3), at(2, 4)).playToday.sinceBreak, 0);
  assert.equal(mergeSaves(at(2, 2), at(0, 3), at(2, 4)).playToday.days, 5);
});

test('counts are merged name by name, and what a later version added comes through', () => {
  const at = (more) => save({ islands: [island('a', more), null, null] });
  const base = at({ help: { sun: 2, ride: 1 }, guests: { mole: 1 } });
  const ours = at({ help: { sun: 1, ride: 1 }, guests: { mole: 1 }, themes: { meadow: 'winter' } });
  const theirs = at({ help: { sun: 2, ride: 2 }, guests: { mole: 1, mouse: 1 }, visits: 3 });
  const merged = mergeSaves(base, { ...ours, seasons: 1 }, { ...theirs, feasts: 2 });
  assert.deepEqual(merged.islands[0].help, { sun: 1, ride: 2 });
  assert.deepEqual(merged.islands[0].guests, { mole: 1, mouse: 1 });
  assert.deepEqual([merged.islands[0].themes, merged.islands[0].visits], [{ meadow: 'winter' }, 3]);
  assert.deepEqual([merged.seasons, merged.feasts], [1, 2]);
});

test('both tabs began the same empty island: the photos of both stay', () => {
  const ours = save({ islands: [island('mine', { album: photos('1') }), null, null] });
  const theirs = save({ islands: [island('theirs', { free: 'f', album: photos('2') }), null, null] });
  const merged = mergeSaves(save(), ours, theirs).islands[0];
  assert.deepEqual([merged.park, merged.free], ['mine', 'f']);
  assert.deepEqual(merged.album.map((photo) => photo.id), ['2', '1']);
});

test('both tabs add to the days before today', () => {
  const base = save({ playLog: { '2026-12-20': [300, 1] } });
  const ours = save({ playLog: { '2026-12-20': [300, 1], '2026-12-21': [600, 2] } });
  const theirs = save({ playLog: { '2026-12-20': [300, 1], '2026-12-19': [120, 0] } });
  assert.deepEqual(mergeSaves(base, ours, theirs).playLog, { '2026-12-19': [120, 0], '2026-12-20': [300, 1], '2026-12-21': [600, 2] });
});
