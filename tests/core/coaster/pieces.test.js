/** Pieces of real coasters in a track (docs/loops.md): read from the line, laid, changed and saved. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTrack } from '../../../src/core/coaster/index.js';
import { hillTiles, hillsFree } from '../../../src/core/coaster/hill.js';
import { makeField } from '../../../src/core/coaster/field.js';
import { refitSteps } from '../../../src/core/coaster/refit.js';
import { pieceFaults } from '../../../src/core/coaster/pieced.js';
import { fitting, packPiece, readPiece } from '../../../src/core/coaster/pieces.js';
import { readSigns } from '../../../src/core/coaster/signs.js';
import { GRAVITY } from '../../../src/core/coaster/rules.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { hillWays } from '../../../src/core/park/index.js';
import { frameAt } from '../../../src/render/track/frame.js';
import { N } from '../../../src/shared/iso.js';
import { makePark } from '../../../tools/coaster/parks.mjs';
import { withSigns } from '../../../tools/coaster/signs.mjs';

const round = (signs) => withSigns(32, 46, 11, 7, signs, { from: Math.PI * 0.75 });
const DRAWN = /** @type {const} */ ({ loop: 'loop', corkscrew: 'eee', helix: 'snail', hops: 'zig', drop: 'peak' });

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

const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
const halfway = (a, b) => {
  const sum = a.map((v, i) => v + b[i]);
  const long = Math.hypot(...sum) || 1;
  return sum.map((v) => v / long);
};

/**
 * What a train could not drive over: a gap, a sudden turn of the rails (their way or what is up on them, as the car is
 * drawn: the three angles that are kept may each turn further where the rails twist near the upright), or angles from
 * which the way between two samples would not be found.
 */
function broken(track) {
  const { n, x, y, h, step } = track;
  const wrong = [];
  let last = frameAt(track, 0);
  for (let i = 1; i < n; i++) {
    const gone = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1], h[i] - h[i - 1]);
    if (gone > step * 1.35) wrong.push(`a gap of ${gone.toFixed(3)} at ${i}`);
    const here = frameAt(track, i * step);
    const middle = frameAt(track, (i - 0.5) * step);
    for (const row of ['along', 'up']) {
      const by = angle(last[row], here[row]);
      if (by > 0.3) wrong.push(`${row} turned by ${by.toFixed(2)} at ${i}`);
      if (angle(middle[row], halfway(last[row], here[row])) > 0.05) wrong.push(`${row} swings between ${i - 1} and ${i}`);
    }
    last = here;
  }
  return wrong;
}

/** The most that the riders are pressed into their seats in the pieces, in times their own weight. */
function presses(track) {
  const { step, speed } = track;
  let most = 0;
  for (const { from, to } of track.pieces) {
    for (let i = from; i < to; i++) {
      const [a, b] = [frameAt(track, (i - 2) * step), frameAt(track, (i + 2) * step)];
      const felt = a.along.map((v, k) => (b.along[k] - v) / (4 * step) * speed[i] * speed[i] + (k === 1 ? GRAVITY : 0));
      most = Math.max(most, frameAt(track, i * step).up.reduce((sum, v, k) => sum + v * felt[k], 0) / GRAVITY);
    }
  }
  return most;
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
    assert.ok(presses(track()) <= 3, `${piece} presses ${presses(track()).toFixed(2)} g`);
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
  assert.deepEqual(laid([{ t: 0.5, kind: 'eee', n: 2 }]).track().pieces.map((one) => [one.kind, one.count]), [['corkscrew', 2]]);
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

test('a tap on a looping gives the leaning one and then the sea serpent, never with a corner in the rails', () => {
  for (const [from, hill] of [[0.75, 1], [1.25, 1], [1.75, 2]]) {
    const park = makePark(1, 0, 0);
    assert.ok(park.ask({ do: 'track', line: withSigns(30, 48, 10, 7, [], { from: Math.PI * from }) }, 0).ok);
    const ride = () => park.state.rides.find((one) => one.track);
    let at = hill;
    for (const kind of ['loop', 'lean', 'serpent']) {
      assert.ok(park.ask({ do: 'hill', id: ride().id, hill: at, by: 0, next: true }, 0).ok);
      const track = readTrack(ride().track);
      assert.equal(track.pieces[0].kind, kind, `${from} ${hill}`);
      at = track.hills.findIndex((one) => one.piece !== undefined);
      if (kind === 'loop') continue;
      assert.deepEqual(broken(track), [], `${kind} ${from} ${hill}`);
      assert.ok(presses(track) <= 3, `${kind} ${from} ${hill}: ${presses(track)} g`);
    }
  }
});

test('an overbanked turn leans past upright into its bend, with no corner in the rails', () => {
  for (const [from, hill] of [[0.75, 1], [1.25, 2], [1.75, 2]]) {
    const park = makePark(1, 0, 0);
    assert.ok(park.ask({ do: 'track', line: withSigns(30, 48, 10, 7, [], { from: Math.PI * from }) }, 0).ok);
    const ride = () => park.state.rides.find((one) => one.track);
    let at = hill;
    let track;
    for (let tap = 0; tap < 12 && track?.pieces[0].kind !== 'overbank'; tap++) {
      assert.ok(park.ask({ do: 'hill', id: ride().id, hill: at, by: 0, next: true }, 0).ok);
      track = readTrack(ride().track);
      at = track.hills.findIndex((one) => one.piece !== undefined);
    }
    assert.equal(track.pieces[0].kind, 'overbank', `${from} ${hill}`);
    assert.deepEqual(broken(track), [], `${from} ${hill}`);
    assert.ok(presses(track) <= 3, `${from} ${hill}: ${presses(track)} g`);
    const middle = (track.pieces[0].from + track.pieces[0].to) / 2 * track.step;
    const [before, here, after] = [-3, 0, 3].map((off) => frameAt(track, middle + off));
    // its floor is past upright, and leans the way that the rails turn
    assert.ok(here.up[1] < 0, `${from} ${hill}: ${here.up[1]}`);
    assert.ok((after.along[0] - before.along[0]) * here.up[0] + (after.along[2] - before.along[2]) * here.up[2] > 0, `${from} ${hill}: outwards`);
  }
});

test('a leaning looping that would show a corner, lying over to the other side, is not laid', () => {
  const park = makePark(1, 0, 0);
  assert.ok(park.ask({ do: 'track', line: withSigns(30, 48, 10, 7, [], { from: Math.PI * 0.75 }) }, 0).ok);
  const ride = () => park.state.rides.find((one) => one.track);
  let at = 2;
  for (let tap = 0; tap < 2; tap++) {
    assert.ok(park.ask({ do: 'hill', id: ride().id, hill: at, by: 0, next: true }, 0).ok);
    at = readTrack(ride().track).hills.findIndex((one) => one.piece !== undefined);
  }
  const [lean] = ride().track.pieces.map(readPiece);
  const field = makeField(siteOf({ state: { ...park.state, rides: [] }, world: park.world }));
  // the same looping the same place, over to its other side: there the way bends under it
  assert.ok(all(refitSteps(ride().track, { pieces: [lean] }, field)));
  assert.equal(all(refitSteps(ride().track, { pieces: [fitting({ ...lean, side: lean.side === 1 ? -1 : 1 })] }, field)), null);
});

/** An oval with a straight enough side on free grass, and its taps on every hill until a tunnel comes. */
function tapped(park) {
  assert.ok(park.ask({ do: 'track', line: withSigns(30, 48, 10, 7, [], { from: Math.PI * 0.75 }) }, 0).ok);
  const ride = () => park.state.rides.find((one) => one.track && one.until === undefined);
  const missed = [];
  for (let hill = 1; hill < readTrack(ride().track).hills.length; hill++) {
    let at = hill;
    for (let tap = 0; tap < 9; tap++) {
      const answer = park.ask({ do: 'hill', id: ride().id, hill: at, by: 0, next: true }, 0);
      if (!answer.ok) break;
      if (answer.missed) missed.push(answer.missed);
      const track = readTrack(ride().track);
      if (track.pieces?.some((one) => one.kind === 'tunnel')) return { ride, track, missed };
      at = track.hills.findIndex((one) => one.piece !== undefined);
      if (at < 0) break;
    }
  }
  return { ride, track: readTrack(ride().track), missed };
}

test('a tap gives a tunnel on free grass: its hill takes its tiles, and nothing is put down under it', () => {
  const park = makePark(1, 0, 0);
  const { ride, track } = tapped(park);
  assert.deepEqual(track.pieces?.map((one) => one.kind), ['tunnel']);
  assert.deepEqual(broken(track), []);
  const without = siteOf({ state: { ...park.state, rides: [] }, world: park.world });
  assert.ok(hillsFree(track, makeField(without)));
  const under = hillTiles(track);
  assert.ok(under.length > 10 && under.every((tile) => ride().track.low.includes(tile)), 'the hill takes its tiles');
  // a finger over the hill: what it puts down comes beside it, never under it
  for (const tile of under) park.ask({ do: 'thing', kind: 'bush', x: (tile % N) + 0.5, y: Math.floor(tile / N) + 0.5 }, 0);
  assert.ok(park.state.things.every((thing) => !under.includes(thing.tile)));
});

test('where the child has put things, no hill covers them: the tap says that the tunnel was passed by', () => {
  const free = tapped(makePark(1, 0, 0));
  const park = makePark(1, 0, 0);
  // bushes all over the ground where the hills came in the empty park, and round it
  for (const tile of hillTiles(free.track)) park.ask({ do: 'thing', kind: 'bush', x: (tile % N) + 0.5, y: Math.floor(tile / N) + 0.5 }, 0);
  const bushes = park.state.things.length;
  const { track, missed } = tapped(park);
  const bare = () => makeField(siteOf({ state: { ...park.state, rides: [] }, world: park.world }));
  assert.ok(!track.pieces?.some((one) => one.kind === 'tunnel') || hillsFree(track, bare()));
  assert.ok(track.pieces?.some((one) => one.kind === 'tunnel') || missed.includes('tunnel'));
  assert.equal(park.state.things.length, bushes, 'nothing of the child is gone');
});

test('no hill of a tunnel comes on water that was drawn', () => {
  const free = tapped(makePark(1, 0, 0));
  const park = makePark(1, 0, 0);
  assert.ok(park.ask({ do: 'water', tiles: hillTiles(free.track) }, 0).ok);
  const wet = makeField(siteOf({ state: { ...park.state, rides: [] }, world: park.world })).site.wet;
  const { track } = tapped(park);
  assert.ok(hillTiles(track).every((tile) => !wet(tile % N, Math.floor(tile / N))));
});

test('no water is drawn under the hill of a tunnel that is there: it stops at the hill', () => {
  const park = makePark(1, 0, 0);
  const { track } = tapped(park);
  const under = hillTiles(track);
  park.ask({ do: 'water', tiles: under }, 0);
  const wet = makeField(siteOf({ state: { ...park.state, rides: [] }, world: park.world })).site.wet;
  assert.ok(under.every((tile) => !wet(tile % N, Math.floor(tile / N))));
});
