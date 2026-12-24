/** @file The train in the park: drawing, changing and taking away its rails, what keeps off them, and saving. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, newState, packPark, readPark, standingWild } from '../../../src/core/park/index.js';
import { gridOf } from '../../../src/core/park/grid.js';
import { rideTiles, thingTiles } from '../../../src/core/park/stays.js';
import { readTrack } from '../../../src/core/coaster/index.js';
import { onRails } from '../../../src/core/train/mend.js';
import { cleanStroke } from '../../../src/core/train/stroke.js';
import { MOST_TRAINS, UNDER } from '../../../src/core/train/constants.js';
import { crossingPlaces, straightAt, tileIn, tilesOf } from '../../../src/core/train/way.js';
import { N, xyOf } from '../../../src/shared/iso.js';
import { chance, richState } from '../park/parks.js';
import { partOnly } from '../../helpers/part.mjs';
import { broken, parkWith, railsOf, strokeOf } from './strokes.js';

const DAY = 8;
/** `npm run quick` takes fewer of the random games while nothing that they measure changed. */
const PART = partOnly(import.meta.url);
const GAMES = PART ? 2 : 10;
/** So many lines that a full park refuses are looked at. */
const REFUSALS = PART ? 1 : 3;
const inPark = (seed, rides) => createPark({ ...parkWith(seed, rides).state, day: DAY });
const live = (park) => (park.state.trains ?? []).filter((train) => train.until === undefined);
const middle = (tile) => /** @type {[number, number]} */ ([xyOf(tile)[0] + 0.5, xyOf(tile)[1] + 0.5]);
/** An oval round the middle of the meadow and the garden. */
const oval = (cx, cy, rx, ry) => Array.from({ length: 60 }, (_, i) => {
  const a = (i / 59) * 6.2;
  return /** @type {[number, number]} */ ([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
});
const column = (x, from, to) => Array.from({ length: to - from + 1 }, (_, i) => /** @type {[number, number]} */ ([x + 0.5, from + i + 0.5]));

/** Nothing stands or grows where the rails and platforms are, and no path runs along them. */
function clear(park) {
  const covered = new Set(live(park).flatMap((train) => Object.values(tilesOf(train)).flat()));
  for (const ride of park.state.rides.filter((stay) => stay.until === undefined)) {
    const { lot, gate, out } = rideTiles(ride.kind, ride.x, ride.y);
    for (const tile of [...lot, gate, out]) assert.ok(!covered.has(tile), `a ride on the rails at ${tile}`);
  }
  for (const thing of park.state.things.filter((stay) => stay.until === undefined)) {
    for (const tile of thingTiles(thing.kind, thing.tile)) assert.ok(!covered.has(tile), `a thing on the rails at ${tile}`);
  }
  // What grows where a train comes later in the day makes way at that tick.
  for (const grows of standingWild(park.world, park.state)) assert.ok(!covered.has(grows.tile) || grows.until !== undefined, 'something grows on the rails');
  const grid = gridOf(park.state, park.world);
  for (let tile = 0; tile < N * N; tile++) {
    if (!grid.rail[tile] || !grid.path[tile]) continue;
    const step = grid.rail[tile] === 1 ? 1 : N;
    let n = 1;
    for (const way of [-step, step]) for (let k = 1; grid.rail[tile + way * k] === grid.rail[tile] && grid.path[tile + way * k]; k++) n++;
    assert.ok(n <= 3, `a path along the rails at ${tile}`);
  }
}

/** The park comes back from its text with the same trains. */
function back(park) {
  const read = readPark(packPark(park.state));
  assert.ok(read, 'the park is read');
  const plain = (trains) => (trains ?? []).map((train) => Object.fromEntries(Object.entries(train).sort()))
    .map((train) => ({ ...train, stops: train.stops.map((stop) => [stop.at, stop.side, stop.gate]) })).sort((a, b) => a.id - b.id);
  assert.deepEqual(plain(read.trains), plain(park.state.trains));
  assert.equal(packPark(read), packPark(park.state));
}

test('the train comes on day eight, on the free island at once', () => {
  const early = createPark(richState());
  assert.deepEqual(early.ask({ do: 'train', line: oval(32, 45, 9, 11) }, 0), { ok: false, why: 'clouds' });
  const later = createPark({ ...richState(), day: DAY });
  assert.equal(later.ask({ do: 'train', line: oval(32, 45, 9, 11) }, 0).ok, true);
  assert.equal(createPark(newState('free')).ask({ do: 'train', line: oval(32, 45, 9, 11) }, 0).ok, true);
});

test('a line becomes rails that keep every rule, are saved in few characters and can be undone', () => {
  let made = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const park = inPark(seed, 2 + (seed % 3) * 4);
    const before = packPark(park.state);
    const answer = park.ask({ do: 'train', line: strokeOf(seed) }, 100);
    if (!answer.ok) continue;
    made++;
    assert.equal(broken(railsOf(park, answer.train), answer.train), null);
    clear(park);
    back(park);
    assert.ok(JSON.parse(packPark(park.state)).L.length <= 200);
    assert.equal(park.undo(), true);
    assert.equal(packPark(park.state), before);
  }
  assert.ok(made >= 21, `${made} of 24 lines`);
});

test('asking first gives the same rails in small steps and changes nothing', () => {
  const park = inPark(3, 6);
  const line = strokeOf(3);
  const before = packPark(park.state);
  const steps = park.trying({ do: 'train', line });
  let breaths = 0;
  let last = steps.next();
  while (!last.done) {
    breaths++;
    last = steps.next();
  }
  assert.ok(breaths > 10, `${breaths} breaths`);
  assert.equal(packPark(park.state), before);
  const said = park.ask({ do: 'train', line }, 0);
  assert.deepEqual(said.ok && said.train.way, last.value.ok && last.value.train.way);
});

test('a line from rail to rail changes that piece and leaves the rest', () => {
  const park = createPark({ ...richState(), day: DAY });
  const first = park.ask({ do: 'train', line: oval(32, 45, 8, 11) }, 0);
  assert.ok(first.ok);
  const { way } = first.train;
  const east = onRails(way, [42, 41]).k;
  const south = onRails(way, [42, 49]).k;
  const [a, b] = [middle(tileIn(way[east])), middle(tileIn(way[south]))];
  const bulge = Array.from({ length: 21 }, (_, i) => {
    const u = i / 20;
    return /** @type {[number, number]} */ ([a[0] + (b[0] - a[0]) * u + 4 * 4 * u * (1 - u), a[1] + (b[1] - a[1]) * u]);
  });
  const second = park.ask({ do: 'train', line: bulge }, 300);
  assert.ok(second.ok, second.ok ? '' : second.why);
  assert.equal(live(park).length, 1);
  // What was there until now stays for the day so far.
  assert.equal(park.state.trains?.find((train) => train.id === first.train.id)?.until, 300);
  assert.equal(second.train.opens, 300);
  const kept = way.filter((value) => second.train.way.includes(value)).length;
  assert.ok(kept > way.length / 2 && kept < way.length, `${kept} of ${way.length} tiles kept`);
  assert.equal(broken(railsOf(park, second.train), second.train), null);
  clear(park);
  back(park);
});

test('a line from an end makes a line that is no loop longer', () => {
  const park = createPark({ ...richState(), day: DAY });
  const first = park.ask({ do: 'train', line: column(24, 30, 56) }, 0);
  assert.ok(first.ok && !first.train.closed, 'a line');
  const end = middle(tileIn(first.train.way[first.train.way.length - 1]));
  const on = [end, ...Array.from({ length: 12 }, (_, i) => /** @type {[number, number]} */ ([end[0] + i + 1, end[1] + (end[1] > 43 ? 1 : -1)]))];
  const second = park.ask({ do: 'train', line: on }, 0);
  assert.ok(second.ok, second.ok ? '' : second.why);
  assert.equal(second.train.id, first.train.id);
  assert.ok(second.train.way.length > first.train.way.length + 6);
  assert.equal(broken(railsOf(park, second.train), second.train), null);
  clear(park);
  back(park);
});

test('a stop is pulled along the rails, and a train is taken away', () => {
  const park = createPark({ ...richState(), day: DAY });
  const first = park.ask({ do: 'train', line: oval(32, 45, 9, 11) }, 0);
  assert.ok(first.ok);
  const stop = first.train.stops[0];
  const far = first.train.way[(stop.at + Math.floor(first.train.way.length / 4)) % first.train.way.length];
  const [x, y] = middle(tileIn(far));
  const pulled = park.ask({ do: 'stop', id: first.train.id, stop: 0, x, y }, 0);
  assert.ok(pulled.ok);
  assert.notDeepEqual(pulled.train.stops, first.train.stops);
  assert.deepEqual(pulled.train.way, first.train.way);
  assert.equal(broken(railsOf(park, pulled.train), pulled.train), null);
  assert.equal(park.ask({ do: 'move', id: pulled.train.id, x: 30, y: 40 }, 0).ok, false);
  assert.equal(park.ask({ do: 'paint', id: pulled.train.id, paint: 2 }, 0).ok, true);
  back(park);
  assert.equal(park.ask({ do: 'remove', id: pulled.train.id }, 500).ok, true);
  assert.equal(live(park).length, 0);
  assert.equal(park.state.trains?.[0].until, 500);
  park.morning('plain');
  assert.equal(park.state.trains, undefined);
  assert.ok(!packPark(park.state).includes('"L"'));
});

test('at most three trains', () => {
  const park = createPark({ ...newState('free') });
  const rounds = [[20, 45, 6, 8], [34, 45, 6, 8], [48, 45, 6, 8], [34, 22, 8, 6]];
  const said = rounds.map(([cx, cy, rx, ry]) => park.ask({ do: 'train', line: oval(cx, cy, rx, ry) }, 0));
  assert.equal(live(park).length, MOST_TRAINS);
  assert.equal(said[3].ok, false);
  clear(park);
  back(park);
});

test('a path crosses straight rails only straight, and nothing else comes on them', () => {
  const park = createPark({ ...richState(), day: DAY });
  const first = park.ask({ do: 'train', line: oval(32, 45, 9, 11) }, 0);
  assert.ok(first.ok);
  const [tile, axis] = crossingPlaces(first.train).find(([at]) => !park.state.paths.has(at) && !park.world.road[at]) ?? [0, 0];
  assert.ok(tile);
  const along = axis === 1 ? 1 : N;
  const halt = first.train.way.findIndex((_, k) => straightAt(first.train, k));
  assert.ok(halt >= 0);
  // A path drawn along the rails is not laid on them.
  park.ask({ do: 'path', tiles: Array.from({ length: 8 }, (_, k) => tile + along * (k - 4)) }, 0);
  clear(park);
  // Rides and things that are asked for on the rails come beside them.
  const [x, y] = xyOf(tile);
  park.ask({ do: 'ride', kind: 'carousel', x, y }, 0);
  for (const kind of /** @type {const} */ (['bench', 'chips'])) park.ask({ do: 'thing', kind, x: x + 0.5, y: y + 0.5 }, 0);
  clear(park);
});

test('a train that something stands on is left out, never the park', () => {
  const park = createPark({ ...richState(), day: DAY });
  const first = park.ask({ do: 'train', line: oval(32, 45, 9, 11) }, 0);
  assert.ok(first.ok);
  const text = JSON.parse(packPark(park.state));
  // As after a version without trains: something put down where the rails run.
  const state = park.state;
  const tile = tileIn(first.train.way[3]);
  const crowded = packPark({ ...state, things: [...state.things, { id: 90, kind: 'bench', tile, opens: 0, since: 1 }] });
  const read = readPark(crowded);
  assert.ok(read && read.trains === undefined && read.things.some((thing) => thing.id === 90));
  for (const bad of ['', 'zz', `${text.L};x,w,q`, text.L.replace(/,w[^,]*/, ',w00z.0'), text.L.replace(/,q.*/, ',q0.1.0')]) {
    assert.ok(readPark(JSON.stringify({ ...text, L: bad })), bad);
  }
  // What a later version adds to a train is written back.
  const newer = readPark(JSON.stringify({ ...text, L: `${text.L},z7` }));
  assert.equal(JSON.parse(packPark(newer)).L.endsWith('z7') || packPark(newer).includes('z7'), true);
});

test('a thousand asks with trains between the others: nothing on the rails, no park lost', () => {
  const pick = chance(91);
  let drawn = 0;
  for (let game = 0; game < GAMES; game++) {
    const park = createPark({ ...richState(), day: DAY });
    for (let i = 0; i < 100; i++) {
      const at = i * 11;
      const [x, y] = [20 + pick(26), 30 + pick(28)];
      const trains = live(park);
      /** A line from the start of the first train, past the finger, to the middle of its way. */
      const detour = () => {
        const { way } = trains[0];
        return [middle(tileIn(way[0])), /** @type {[number, number]} */ ([x, y]), middle(tileIn(way[way.length >> 1]))];
      };
      const what = [
        () => park.ask({ do: 'train', line: strokeOf(pick(1000)) }, at),
        () => park.ask({ do: 'ride', kind: ['carousel', 'teacups', 'swan-pond'][pick(3)], x, y }, at),
        () => park.ask({ do: 'thing', kind: ['chips', 'bench', 'bin', 'tree'][pick(4)], x, y }, at),
        () => park.ask({ do: 'path', tiles: Array.from({ length: 2 + pick(12) }, (_, k) => y * N + x + k * (pick(2) ? 1 : N)) }, at),
        () => trains.length && park.ask({ do: 'remove', id: trains[pick(trains.length)].id }, at),
        () => trains.length && park.ask({ do: 'stop', id: trains[0].id, stop: pick(2), x, y }, at),
        () => trains.length && park.ask({ do: 'train', line: detour() }, at),
        () => park.undo(),
        () => park.turnedTo(Math.max(0, at - 200)),
      ][pick(9)];
      const said = what();
      if (said && typeof said === 'object' && said.ok && said.train) drawn++;
      if (i % 10 === 9) {
        clear(park);
        back(park);
      }
    }
    park.morning('plain');
    back(park);
  }
  assert.ok(drawn > 30, `${drawn} railways`);
});

test('a coaster passes high over the rails, also when it is moved', () => {
  let over = 0;
  for (let row = 36; row <= 52; row += 4) {
    const park = createPark({ ...richState(), day: DAY });
    const first = park.ask({ do: 'train', line: oval(32, 45, 9, 11) }, 0);
    assert.ok(first.ok);
    const rails = new Set(Object.values(tilesOf(first.train)).flat());
    const high = () => {
      for (const ride of park.state.rides) {
        if (!ride.track) continue;
        for (const [tile, height] of readTrack(ride.track.points).room) {
          if (!rails.has(tile)) continue;
          assert.ok(height >= UNDER, `${height} over the rails at ${tile}`);
          over++;
        }
      }
    };
    const answer = park.ask({ do: 'track', line: oval(36, row, 9, 5) }, 0);
    if (!answer.ok) continue;
    high();
    const coaster = park.state.rides.find((ride) => ride.kind === 'coaster');
    assert.ok(coaster);
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 4], [0, -4]]) park.ask({ do: 'move', id: coaster.id, x: coaster.x + dx, y: coaster.y + dy }, 0);
    high();
  }
  assert.ok(over > 0, 'no coaster came over the rails');
});


/** The share of the points of a line with a rail within three tiles of them. */
function followed(train, line) {
  const points = cleanStroke(line).points;
  const rails = train.way.map((value) => middle(tileIn(value)));
  return points.filter(([x, y]) => rails.some(([a, b]) => (a - x) * (a - x) + (b - y) * (b - y) <= 9)).length / points.length;
}

test('the rails lie along the line of the finger where there is room, and a ring stays a ring', () => {
  let [made, rings, drawn, along] = [0, 0, 0, 0];
  for (let seed = 0; seed < 20; seed++) {
    const park = inPark(seed, 2);
    const line = strokeOf(seed);
    const answer = park.ask({ do: 'train', line }, 0);
    if (cleanStroke(line).closed) drawn++;
    if (!answer.ok) continue;
    made++;
    along += followed(answer.train, line);
    if (answer.train.closed && cleanStroke(line).closed) rings++;
  }
  assert.ok(made >= 19, `${made} of 20 lines gave rails`);
  // Strokes over the roads cannot be followed: rails only cross them.
  assert.ok(along / made >= 0.7, `rails along ${(along / made).toFixed(2)} of each line`);
  assert.ok(rings >= drawn * 0.7, `${rings} of ${drawn} rings stayed rings`);
});

test('a full park never leaves the child with nothing: a line that does fit is offered, and rails lie there on the way', () => {
  let [refused, offered] = [0, 0];
  for (let seed = 0; seed < 30 && refused < REFUSALS; seed++) {
    const park = inPark(seed, 16);
    const answer = park.ask({ do: 'train', line: strokeOf(seed) }, 0);
    if (answer.ok) continue;
    refused++;
    assert.ok(answer.where, 'it says where');
    if (!answer.instead) continue;
    offered++;
    const steps = park.trying({ do: 'train', line: answer.instead });
    let rough = null;
    for (let step = steps.next(); ; step = steps.next()) {
      if (step.done) {
        assert.ok(step.value.ok, 'the line that was offered gives rails');
        break;
      }
      rough ??= step.value?.rough ?? null;
    }
    assert.ok(rough?.way.length > 0, 'rails lie there before the answer');
  }
  assert.ok(refused > 0, 'a full park refuses a line now and then');
  assert.equal(offered, refused);
});
