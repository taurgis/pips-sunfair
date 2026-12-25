/** Pieces of real coasters in a track (docs/loops.md): read from the line, laid, changed and saved. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTrack } from '../../../src/core/coaster/index.js';
import { makeField } from '../../../src/core/coaster/field.js';
import { pieceFaults } from '../../../src/core/coaster/pieced.js';
import { packPiece, readPiece } from '../../../src/core/coaster/pieces.js';
import { readSigns } from '../../../src/core/coaster/signs.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { hillWays } from '../../../src/core/park/index.js';
import { makePark } from '../../../tools/coaster/parks.mjs';
import { withSigns } from '../../../tools/coaster/signs.mjs';

const round = (signs) => withSigns(32, 46, 11, 7, signs, { from: Math.PI * 0.75 });
const DRAWN = /** @type {const} */ ({ loop: 'loop', curls: 'eee', helix: 'snail', hops: 'zig', drop: 'peak' });

function laid(signs) {
  const park = makePark(1, 0, 0);
  const answer = park.ask({ do: 'track', line: round(signs) }, 0);
  assert.ok(answer.ok);
  const ride = () => park.state.rides.find((one) => one.track && one.until === undefined);
  return { park, ride, track: () => readTrack(ride().track) };
}

/** What a generator gives in the end. */
function all(steps) {
  let got;
  do got = steps.next(); while (!got.done);
  return got.value;
}

/** What a train could not drive over: a gap, or a sudden turn of the rails. */
function broken(track) {
  const { n, x, y, h, frames, step } = track;
  const wrong = [];
  for (let i = 1; i < n; i++) {
    const gone = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1], h[i] - h[i - 1]);
    if (gone > step * 1.35) wrong.push(`a gap of ${gone.toFixed(3)} at ${i}`);
    for (const row of [frames.turn, frames.pitch, frames.roll]) {
      const by = row[i] - row[i - 1];
      if (Math.abs(Math.atan2(Math.sin(by), Math.cos(by))) > 0.3) wrong.push(`turned by ${by.toFixed(2)} at ${i}`);
    }
  }
  return wrong;
}

test('a small sign in the line is read as its piece, and a plain round has none', () => {
  for (const [piece, kind] of Object.entries(DRAWN)) {
    assert.deepEqual(readSigns(round([{ t: 0.5, kind }])).signs.map((one) => one.kind), [piece]);
  }
  assert.deepEqual(readSigns(round([])).signs, []);
});

test('each piece that was drawn stands in the track, whole and with speed enough', () => {
  for (const [piece, kind] of Object.entries(DRAWN)) {
    const { park, ride, track } = laid([{ t: 0.5, kind }]);
    assert.deepEqual(track().pieces.map((one) => one.kind), [piece]);
    assert.deepEqual(broken(track()), [], piece);
    const site = siteOf({ state: { ...park.state, rides: [] }, world: park.world });
    const field = makeField(site);
    field.setHome(track().station);
    assert.deepEqual(all(pieceFaults(track(), field)), [], piece);
    assert.equal(track().stalls, false);
    assert.ok(ride().track.pieces.every((text) => packPiece(readPiece(text)) === text), 'saved in whole numbers');
  }
});

test('a line without signs is saved as it always was', () => {
  const { ride, track } = laid([]);
  assert.equal('pieces' in ride().track, false);
  assert.equal(track().frames, undefined);
});

test('a piece grows, becomes another one with a tap, and goes when it is pulled far down', () => {
  const { park, ride, track } = laid([{ t: 0.5, kind: 'loop' }]);
  const pull = (what) => park.ask({ do: 'hill', id: ride().id, hill: track().hills.findIndex((one) => one.piece !== undefined), by: 0, ...what }, 0);
  const size = track().pieces[0].size;
  assert.ok(pull({ by: 0.5 }).ok);
  assert.ok(track().pieces[0].size > size);
  assert.ok(pull({ next: true }).ok);
  assert.notEqual(track().pieces[0].kind, 'loop');
  assert.ok(pull({ by: -4 }).ok);
  assert.equal(ride().track.pieces, undefined);
});

test('a point drawn falls nearly straight the way the train goes, and climbs easily', () => {
  const { track } = laid([{ t: 0.5, kind: 'peak' }]);
  const { frames, pieces } = track();
  const [drop] = pieces;
  const slopes = frames.pitch.slice(drop.from, drop.to + 1);
  assert.ok(Math.min(...slopes) < -1.25, 'down at more than 70 degrees');
  assert.ok(Math.max(...slopes) < 0.65, 'up at less than 37 degrees');
});

test('as many hills and as many curls as were drawn, where there is room', () => {
  for (const n of [3, 4]) assert.deepEqual(readSigns(round([{ t: 0.5, kind: 'zig', n }])).signs.map((one) => one.count), [n]);
  assert.deepEqual(laid([{ t: 0.5, kind: 'eee', n: 2 }]).track().pieces.map((one) => [one.kind, one.count]), [['curls', 2]]);
});

test('every piece that a tap gives has a handle: it can be pulled one way or the other', () => {
  const { park, ride, track } = laid([{ t: 0.5, kind: 'loop' }]);
  const at = () => track().hills.findIndex((one) => one.piece !== undefined);
  const seen = [];
  for (let k = 0; k < 8 && at() >= 0; k++) {
    const [{ kind }] = track().pieces;
    seen.push(kind);
    const way = all(hillWays(park, ride().id))[at()];
    assert.ok(way.up || way.down, kind);
    assert.ok(park.ask({ do: 'hill', id: ride().id, hill: at(), by: 0, next: true }, 0).ok);
  }
  assert.ok(seen.includes('curls'), seen.join(' '));
});
