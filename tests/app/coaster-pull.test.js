/** @file A finger on the top of a hill: what it asks, what it lights, and that a finger elsewhere draws as before. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPull } from '../../src/app/coaster-pull.js';
import { readTrack, trackOf } from '../../src/core/coaster/index.js';
import { fromPixel, toPixel } from '../../src/shared/iso.js';
import { FILLS, makePark, openTiles } from '../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../tools/coaster/strokes.mjs';

/** A park with one drawn coaster, and the desk as the pull needs it: the screen is the flat picture itself. */
function setUp() {
  const [, fill] = FILLS.entries().next().value;
  const park = makePark(1, fill.rides, fill.things);
  let drawn = null;
  for (let i = 0; i < 40 && !drawn?.ok; i++) drawn = trackOf(stroke(i, openTiles(park), KINDS[i % KINDS.length]), park);
  assert.ok(drawn.ok);
  const ride = { id: 7, kind: 'coaster', track: { points: drawn.points } };
  const said = { ghosts: [], asked: [], wanted: [], finished: [], paused: 0, resumed: 0, dark: 0 };
  const waiting = [];
  const desk = {
    park: { state: { rides: [ride] } },
    painter: { toScreen: toPixel },
    view: { ghost: (what) => said.ghosts.push(what) },
    plan: null,
    t: 0,
  };
  const [hill] = readTrack(drawn.points).hills;
  /** One handle, on the top of the first hill. */
  const top = { id: ride.id, hill: 0, x: hill.x, y: hill.y, height: hill.height };
  const held = [];
  const pull = createPull(/** @type {any} */ (desk), {
    handles: {
      under: (sx, sy) => (Math.hypot(sx - toPixel(top.x, top.y, top.height)[0], sy - toPixel(top.x, top.y, top.height)[1]) < 30 ? top : null),
      hold: (what, track) => held.push(what ? [what.hill, track ?? null] : null),
    },
    steps: /** @type {any} */ ({
      want: (what, tell) => said.wanted.push({ what, tell }),
      finish: (what, tell) => said.finished.push({ what, tell }),
    }),
    ask: (what) => said.asked.push(what) > 0,
    pause: () => said.paused++,
    resume: () => said.resumed++,
    dark: () => said.dark++,
    frame: (call) => waiting.push(call),
  });
  /** The point of the ground that lies on the screen `up` tiles of height above the top of the first hill. */
  const spot = (up = 0, across = 0) => {
    const [x, y] = toPixel(hill.x, hill.y, hill.height + up);
    return fromPixel(x + across, y);
  };
  const next = () => waiting.splice(0).forEach((call) => call());
  return { pull, said, spot, next, desk, ride, held };
}

test('a finger that comes down on the top of a hill asks for the height that it is dragged to', () => {
  const { pull, said, spot, next, held } = setUp();
  assert.equal(pull.stroke([spot(), spot(0.1)], false), true);
  assert.equal(said.wanted.length, 0, 'it has hardly moved');
  assert.equal(pull.stroke([spot(), spot(0.6)], false), true);
  assert.equal(pull.stroke([spot(), spot(0.62)], false), true);
  assert.deepEqual(said.wanted.map(({ what }) => what), [{ do: 'hill', id: 7, hill: 0, by: 0.5 }], 'asked once for one height');
  const coaster = {};
  said.wanted[0].tell({ ok: true, coaster });
  assert.deepEqual(said.ghosts, [{ coaster }]);
  assert.equal(pull.stroke([spot(), spot(-1)], true), true);
  assert.deepEqual(said.finished.map(({ what }) => what), [{ do: 'hill', id: 7, hill: 0, by: -1 }]);
  said.finished[0].tell({ ok: true, coaster });
  next();
  assert.deepEqual(said.asked, [{ do: 'hill', id: 7, hill: 0, by: -1 }]);
  assert.deepEqual(held.slice(0, 2), [[0, null], [0, coaster]], 'the handle is held, and goes with the new rails');
  assert.equal(held.at(-1), null, 'and is let go');
});

test('an answer that comes after the finger left is not lit', () => {
  const { pull, said, spot } = setUp();
  pull.stroke([spot(), spot(1)], false);
  pull.drop();
  said.wanted[0].tell({ ok: true, coaster: {} });
  assert.deepEqual(said.ghosts, []);
});

test('a tap on a hill changes nothing, and a finger elsewhere draws', () => {
  const { pull, said, spot } = setUp();
  assert.equal(pull.stroke([spot()], true), true);
  assert.deepEqual([said.finished, said.asked], [[], []]);
  assert.equal(pull.stroke([spot(0, 90)], false), false);
  assert.equal(pull.stroke([spot(0, 90), spot()], true), false, 'and passes over the hill as a line');
  assert.equal(pull.stroke([spot()], true), true, 'the next finger is new');
});

test('while the old coaster is still ridden the new rails stay lit, and undo puts them out', () => {
  for (const undo of [false, true]) {
    const { pull, said, spot, next, desk, ride } = setUp();
    desk.park.state.rides = [ride];
    const coaster = {};
    const add = () => desk.park.state.rides.push({ ...ride, id: 8 });
    pull.stroke([spot(), spot(-1)], true);
    said.asked.push = (what) => {
      add();
      return Array.prototype.push.call(said.asked, what);
    };
    said.finished[0].tell({ ok: true, coaster });
    next();
    assert.deepEqual(said.ghosts, [{ coaster }]);
    const dark = said.dark;
    next();
    assert.equal(said.dark, dark, 'the day does not know it yet');
    desk.plan = /** @type {any} */ ({ input: { rides: [{ id: 8 }] }, stands: () => [50, 1200] });
    next();
    assert.equal(said.dark, dark, 'its riders are not off yet');
    if (undo) desk.park.state.rides.pop();
    else desk.t = 50;
    next();
    assert.equal(said.dark, dark + 1);
    next();
    assert.equal(said.dark, dark + 1, 'and it looks no more');
  }
});
