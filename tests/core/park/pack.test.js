import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, packPark, readPark, MOST_RIDES } from '../../../src/core/park/index.js';
import { AREAS } from '../../../src/shared/catalog/index.js';
import { chance, newState, richState, sketchPark } from './parks.js';

const comesBack = (state) => {
  const text = packPark(state);
  const back = readPark(text);
  assert.ok(back, text);
  assert.equal(packPark(back), text);
  return back;
};

test('a park comes back as it was', () => {
  const park = sketchPark();
  park.ask({ do: 'thing', kind: 'tree', x: 36, y: 50 }, 600);
  park.ask({ do: 'remove', id: park.state.things[0].id }, 700);
  park.ask({ do: 'theme', theme: 'a, b; c' }, 700);
  const back = comesBack(park.state);
  const again = createPark(back);
  assert.deepEqual(again.dayInput(), park.dayInput());
  const byId = (a, b) => a.id - b.id;
  assert.deepEqual([...again.state.rides].sort(byId), [...park.state.rides].sort(byId));
  assert.deepEqual([...again.state.things].sort(byId), [...park.state.things].sort(byId));
  assert.deepEqual(again.state.paths, park.state.paths);
  comesBack(newState());
  comesBack(newState('free'));
});

test('a full island is under 6 KB', () => {
  // All six areas, as the last version will have them.
  const park = createPark({ ...richState(), open: AREAS.map((area) => area.name), cart: MOST_RIDES });
  const pick = chance(7);
  const kinds = ['carousel', 'teacups', 'sunflower-wheel', 'giraffe-slide'];
  const small = ['tree', 'tulip', 'bush', 'sun', 'flag', 'fence'];
  const place = (what) => park.ask({ ...what, x: pick(64), y: pick(64) }, 0);
  for (let i = 0; i < 2000 && park.state.rides.length < MOST_RIDES; i++) place({ do: 'ride', kind: kinds[pick(4)] });
  for (let i = 0; i < 20000 && park.state.things.length < 400; i++) place({ do: 'thing', kind: small[pick(6)] });
  for (const ride of park.state.rides) park.ask({ do: 'paint', id: ride.id, paint: 4 }, 0);
  assert.equal(park.state.rides.length, MOST_RIDES);
  assert.equal(park.state.things.length, 400);
  const text = packPark(park.state);
  assert.ok(text.length < 6000, `${text.length} characters`);
  console.log(`# a full island: ${text.length} characters`);
  comesBack(park.state);
});

test('what a later version made is skipped, and written back unchanged', () => {
  const data = JSON.parse(packPark(sketchPark().state));
  const rides = data.K.push('water-slide') - 1;
  const things = data.K.push('popcorn') - 1;
  data.R += `;${rides.toString(36)},1ab,iz,j9`;
  data.T += `;${things.toString(36)},1cd`;
  data.T = data.T.replace(/^([^;]*)/, '$1,y7');
  data.w = 'snow';
  data.pets = [{ name: 'a new part' }];
  const state = readPark(JSON.stringify(data));
  assert.ok(state);
  assert.equal(state.kind, 'plain');
  assert.ok(!state.rides.some((ride) => ride.kind === 'water-slide'));
  // Changing the park keeps it all, and nothing gets the number of what was skipped.
  const park = createPark(state);
  const answer = park.ask({ do: 'thing', kind: 'tree', x: 36, y: 50 }, 0);
  assert.ok(answer.ok && answer.made[0] > 35, JSON.stringify(answer));
  const saved = JSON.parse(packPark(park.state));
  assert.equal(saved.w, 'snow');
  assert.deepEqual(saved.pets, data.pets);
  assert.match(saved.R, /,1ab,j9,iz,s/);
  assert.match(saved.T, /,1cd,i/);
  assert.match(saved.T, /,y7/);
  comesBack(park.state);
  park.morning('rain');
  assert.equal(JSON.parse(packPark(park.state)).w, 'rain');
});

test('nonsense is no park', () => {
  const good = JSON.parse(packPark(sketchPark().state));
  const bad = [
    '', 'x', '{}', '[1]', 'null',
    ...[
      { v: 2 }, { i: 'moon' }, { d: 0 }, { o: ['nowhere'] }, { k: -1 }, { h: 'many' }, { n: 3 }, { R: 1 }, { P: 'x' },
      { P: '0~=zzzz' }, { R: '0,zzzz' }, { R: `${good.R};${good.R.split(';')[1]},i5k` }, { R: '0,!' }, { T: '99,1' }, { K: null },
    ].map((wrong) => JSON.stringify({ ...good, ...wrong })),
  ];
  for (const text of bad) assert.equal(readPark(text), null, text);
});

/** The tiles and the hours of what stands there, to compare. */
const stretchesOf = (state) => [...state.rides, ...state.things].map(({ id, opens, until }) => [id, opens, until]).sort((a, b) => a[0] - b[0]);

test('the sun between two ticks: the park keeps whole ones, and comes back', () => {
  const park = sketchPark();
  const made = park.ask({ do: 'thing', kind: 'tree', x: 36, y: 50 }, 612.7);
  assert.ok(made.ok, JSON.stringify(made));
  assert.equal(park.state.things.find((thing) => thing.id === made.made[0]).opens, 612);
  comesBack(park.state);
  park.ask({ do: 'remove', id: park.state.things[0].id }, 700.2);
  park.ask({ do: 'path', tiles: [50 * 64 + 34, 50 * 64 + 35] }, 700.9);
  comesBack(park.state);
  park.turnedTo(650.5);
  comesBack(park.state);
  assert.ok(stretchesOf(park.state).flat().every((n) => n === undefined || Number.isInteger(n)));
});

test('a park that an earlier version saved between two ticks is read, not thrown away', () => {
  const { state } = sketchPark();
  const [first, second, third] = state.things;
  const [a, b] = [...state.paths.keys()];
  const paths = new Map(state.paths);
  // Taken up and laid again within one tick, and laid and taken up within one.
  paths.set(a, { opens: 12.7, before: [[2.5, 12.2]] });
  paths.set(b, { opens: 40.1, until: 40.8 });
  const things = [
    { ...first, opens: 612.7 }, { ...second, until: 700.4 }, { ...third, opens: 12.2, until: 12.9 }, ...state.things.slice(3),
  ];
  const back = readPark(packPark({ ...state, paths, things }));
  assert.ok(back);
  const thing = (id) => back.things.find((other) => other.id === id);
  assert.equal(thing(first.id).opens, 612);
  assert.equal(thing(second.id).until, 700);
  assert.equal(thing(third.id), undefined, 'there and gone within one tick');
  assert.equal(back.things.length, state.things.length - 1);
  assert.deepEqual(back.paths.get(a), { opens: 2 });
  assert.equal(back.paths.has(b), false);
  comesBack(back);
});
