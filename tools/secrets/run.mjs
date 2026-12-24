/**
 * @file `node tools/secrets/run.mjs`: a hundred parks, each built over thirty days by a program that draws paths, adds
 * a ride now and then, decorates a corner along a path each morning and lays a train. Which thing it puts down is
 * chance; as a child might, it puts a bench by a new pond and a tree by each station. Prints on which day each secret
 * could first happen. A program is not a child: it shows that the conditions can be met and are spread out, not when
 * a child will find them.
 */
import { createPark, newState } from '../../src/core/park/index.js';
import { findRoute, comesOn, DUCK_DAY, DUCK_TURN } from '../../src/core/day/passers.js';
import { rnd } from '../../src/core/day/rnd.js';
import { readTrain, timetable, trainAt } from '../../src/core/train/index.js';
import { worldOf } from '../../src/core/world/index.js';
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { N } from '../../src/shared/iso.js';
import { freeGrass, inSight } from '../../src/render/secrets/ground.js';
import { FROM, catOf, firefliesOf, owlOf, peacockOf, squirrelOf } from '../../src/render/secrets/when.js';

const PARKS = 100;
const DAYS = 30;
/** The garden opens on this day, on average. */
const GARDEN = 9;
const NAMES = Object.keys(FROM);
const world = worldOf('home');

const trainOf = (state) => state.trains?.[0];

/** Whether each secret can happen on this day in this park. */
function canHappen(park) {
  const state = park.state;
  const { day, open } = state;
  const input = park.dayInput();
  const paths = new Set(input.paths.map(([tile]) => tile));
  const paved = (tile) => paths.has(tile) || Boolean(world.road[tile]);
  const train = trainOf(state);
  let squirrel = null;
  if (train) {
    const rails = readTrain(train, state.paths);
    const times = timetable(rails, 0, 1200);
    const engine = (id, stop) => trainAt(rails, times, times.visits.find((one) => one.stop === stop && one.from >= 300)?.from ?? 0, {}).parts[0];
    squirrel = squirrelOf(state, day, [rails], engine, () => times);
  }
  return {
    fireflies: Boolean(firefliesOf(state, day)),
    ducklings: day >= DUCK_DAY && comesOn(DUCK_TURN, day) && Boolean(findRoute({ world, park: input, open: input.open, paved }, 0)),
    cat: Boolean(catOf(state, day)),
    owl: Boolean(owlOf(state, day)),
    peacock: peacockOf(state, day, freeGrass(state, open, new Set(), 700), inSight(state, 700)) !== null,
    squirrel: Boolean(squirrel),
  };
}

/** One morning of building. */
function build(state, seed) {
  const { day } = state;
  const park = createPark(state);
  let asked = 0;
  const roll = (of) => Math.floor(rnd(seed, day, ++asked) * of);
  const near = (spread) => [32 + roll(2 * spread + 1) - spread, 50 + roll(2 * spread + 1) - spread];
  const spread = Math.min(16, 6 + Math.floor(day / 2));
  /* A path now and then, straight on from somewhere in the park. */
  if (day === 1 || roll(3) === 0) {
    const [x, y] = near(spread - 2);
    const long = 4 + roll(8);
    const down = roll(2);
    park.ask({ do: 'path', tiles: Array.from({ length: long }, (_, k) => (y + (down ? k : 0)) * N + x + (down ? 0 : k)) }, 0);
  }
  const rides = park.state.known.filter((kind) => RIDES[kind] && !RIDES[kind].giant && kind !== 'coaster');
  if (day === 1 || roll(3) === 0) {
    const [x, y] = near(spread);
    park.ask({ do: 'ride', kind: rides[roll(rides.length)], x, y }, 0);
  }
  const kinds = Object.values(THINGS).filter((spec) => !spec.area || park.state.open.includes(spec.area)).map((spec) => spec.kind).sort();
  /* A child decorates a corner along one of its paths: a few things close together. A bench often goes by a new pond. */
  const paths = [...park.state.paths.keys()].sort((a, b) => a - b);
  const tile = paths.length ? paths[roll(paths.length)] : 0;
  const corner = paths.length ? [tile % N, Math.floor(tile / N)] : near(spread);
  const put = (kind) => {
    const [x, y] = [corner[0] + roll(7) - 3, corner[1] + roll(7) - 3];
    return park.ask({ do: 'thing', kind, x, y }, 0).ok;
  };
  for (let i = 0, made = 0, want = 3 + roll(3); i < 14 && made < want; i++) {
    const kind = kinds[roll(kinds.length)];
    if (!put(kind)) continue;
    made++;
    for (let j = 0; kind === 'pond' && j < 6 && !put('bench'); j++);
  }
  if (day >= 8 && !trainOf(park.state) && roll(4) === 0) {
    for (let i = 0; i < 6; i++) {
      const [x, y] = near(6);
      const [w, h] = [8 + roll(8), 8 + roll(6)];
      const [left, top, right, bottom] = [x - w / 2, y - h / 2, x + w / 2, y + h / 2].map(Math.floor);
      if (!park.ask({ do: 'train', line: [[left, top], [right, top], [right, bottom], [left, bottom], [left, top]] }, 0).ok) continue;
      /* And a tree by its stations, to make it pretty. */
      for (const { rails: [rail] } of readTrain(trainOf(park.state), park.state.paths).stops.slice(0, 2)) {
        const tree = () => ({ do: /** @type {const} */ ('thing'), kind: 'tree', x: (rail % N) + roll(7) - 3, y: Math.floor(rail / N) + roll(7) - 3 });
        for (let j = 0; j < 12 && !park.ask(tree(), 0).ok; j++);
      }
      break;
    }
  }
  return park;
}

const first = [];
for (let seed = 0; seed < PARKS; seed++) {
  let state = newState('home');
  const found = {};
  for (let day = 1; day <= DAYS; day++) {
    const open = day >= GARDEN ? ['meadow', 'garden'] : ['meadow'];
    for (const area of open) if (area === 'garden' && !state.known.includes('sunflower-wheel')) state.known = [...state.known, 'sunflower-wheel'];
    const park = build({ ...state, day, open, cart: 12 }, seed);
    state = park.state;
    const can = canHappen(park);
    for (const name of NAMES) if (can[name]) found[name] ??= day;
  }
  first.push(found);
}

console.log(`Of ${PARKS} parks, ${DAYS} days: the first day on which each secret can happen.`);
for (const name of NAMES) {
  const days = first.map((found) => found[name]).filter(Boolean).sort((a, b) => a - b);
  const at = (share) => days[Math.floor((days.length - 1) * share)] ?? '-';
  const spread = `${at(0.25)} / ${at(0.5)} / ${at(0.75)} for a quarter, half and three quarters, ${at(1)} at the latest`;
  console.log(`${name.padEnd(10)} in ${String(days.length).padStart(3)} parks; day ${at(0)} at the earliest, ${spread}`);
}
const together = first.filter((found) => new Set(Object.values(found)).size < Object.values(found).length).length;
console.log(`Two new ones on the same day: in ${together} of ${PARKS} parks.`);
