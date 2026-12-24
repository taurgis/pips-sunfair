/**
 * @file `node tools/train/days.mjs [games]`: five days in each of so many parks (1,000 days with the 200 of a full
 * run; `31,34` runs those parks only). Trains are laid, changed and taken away between other asks, with undo, the sun turned back and saving.
 * After every ask nothing is on the rails and the park comes back from its text. At the end of every day the day
 * of before the last change and the one with it are the same up to that tick, nobody touches anybody or a train, and
 * nobody is left aboard. Exits with 1 when one of this fails.
 */
import { availableParallelism } from 'node:os';
import { isDeepStrictEqual } from 'node:util';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { register } from 'node:module';

register('../../tests/helpers/vite-stubs.mjs', import.meta.url);
const { createPark, newState, packPark, readPark } = await import('../../src/core/park/index.js');
const { planDay } = await import('../../src/core/day/index.js');
const { changedBefore, measure } = await import('../clip/measure.mjs');
const { inTheWay, strokeOf } = await import('../../tests/core/train/strokes.js');
const { chance, richState, sketchPark } = await import('../../tests/core/park/parks.js');
const { tileIn } = await import('../../src/core/train/way.js');
const { N, xyOf } = await import('../../src/shared/iso.js');

const DAYS = 5;
const ASKS = 14;
const middle = (tile) => [xyOf(tile)[0] + 0.5, xyOf(tile)[1] + 0.5];
const live = (park) => (park.state.trains ?? []).filter((train) => train.until === undefined);
const trains = (state) => (state.trains ?? []).map((t) => [t.id, t.way.join(), t.opens, t.until, t.stops.map((s) => [s.at, s.side, s.gate])]).sort();

/** One thing that a child might do at tick `at`. */
function act(park, pick, at) {
  const [x, y] = [20 + pick(26), 26 + pick(32)];
  const own = live(park);
  const some = () => own[pick(own.length)];
  const stays = [...park.state.rides, ...park.state.things].filter((stay) => stay.until === undefined);
  const train = () => park.ask({ do: 'train', line: strokeOf(pick(5000)) }, at);
  const what = [
    train, train, train,
    () => park.ask({ do: 'ride', kind: ['carousel', 'teacups', 'swan-pond', 'giraffe-slide'][pick(4)], x, y }, at),
    () => park.ask({ do: 'thing', kind: ['chips', 'bench', 'bin', 'tree', 'icecream'][pick(5)], x, y }, at),
    () => park.ask({ do: 'path', tiles: Array.from({ length: 2 + pick(12) }, (_, k) => y * N + x + k * (pick(2) ? 1 : N)) }, at),
    () => stays.length > 0 && park.ask({ do: 'remove', id: stays[pick(stays.length)].id }, at),
    () => own.length > 0 && park.ask({ do: 'remove', id: some().id }, at),
    () => own.length > 0 && park.ask({ do: 'stop', id: some().id, stop: pick(3), x, y }, at),
    () => {
      if (!own.length) return false;
      const { way } = some();
      return park.ask({ do: 'train', line: [middle(tileIn(way[0])), [x, y], middle(tileIn(way[way.length >> 1]))] }, at);
    },
    () => park.undo(),
    () => park.turnedTo(Math.max(0, at - 150)),
  ];
  return what[pick(what.length)]();
}

/** What is wrong with the park as it stands, or null. */
function held(park) {
  const wrong = inTheWay(park);
  if (wrong) return wrong;
  const text = packPark(park.state);
  const read = readPark(text);
  if (!read) return 'the park is lost';
  if (!isDeepStrictEqual(trains(read), trains(park.state))) return 'a train is lost in the save';
  if (packPark(read) !== text) return 'the park is saved differently the second time';
  return isDeepStrictEqual(createPark(read).dayInput(), park.dayInput()) ? null : 'the saved park gives another day';
}

/** One park over five days. */
function game(seed) {
  const pick = chance(seed * 31 + 5);
  const start = [() => ({ ...richState(), day: 8 }), () => ({ ...sketchPark().state, day: 8 }), () => newState('free')][seed % 3]();
  const park = createPark(start);
  const sum = { days: 0, asks: 0, railways: 0, gone: 0, rides: 0, faults: [] };
  for (let day = 0; day < DAYS; day++) {
    let at = pick(3) ? 0 : pick(200);
    for (let i = 0; i < ASKS; i++) {
      at = Math.min(1150, at + pick(90));
      const before = live(park).length;
      const said = act(park, pick, at);
      sum.asks++;
      if (said?.ok && said.train) sum.railways++;
      if (live(park).length < before) sum.gone++;
      const wrong = held(park);
      if (wrong) sum.faults.push(`game ${seed}, day ${day}, ask ${i}: ${wrong}`);
    }
    // The last change of the day: a train taken away, or laid.
    const then = park.dayInput();
    const last = Math.min(1180, at + 1 + pick(200));
    let changed = false;
    for (let k = 0; k < 8 && !changed; k++) {
      const own = live(park);
      const said = own.length && pick(2)
        ? park.ask({ do: 'remove', id: own[pick(own.length)].id }, last)
        : park.ask({ do: 'train', line: strokeOf(pick(5000)) }, last);
      changed = said.ok;
    }
    const name = `game ${seed}, day ${day}`;
    const before = planDay(then).result();
    const now = planDay(park.dayInput()).result();
    const list = [];
    if (changedBefore(before, now, changed ? last : 1200, list)) sum.faults.push(`${name}: changed before ${last}: ${list[0]}`);
    const found = measure(now);
    sum.faults.push(...found.examples.slice(0, 2).map((text) => `${name}: ${text}`));
    for (let n = 0; n < now.count; n++) {
      const { legs } = now.visitor(n);
      sum.rides += legs.filter((leg) => leg.kind === 'train').length;
      if (legs.at(-1)?.kind === 'train' || legs.at(-1)?.kind === 'platform') sum.faults.push(`${name}: visitor ${n} is left on a train`);
    }
    sum.days++;
    park.morning('plain');
    const wrong = held(park);
    if (wrong) sum.faults.push(`${name}, the next morning: ${wrong}`);
  }
  return sum;
}

if (!isMainThread) {
  parentPort?.on('message', (seed) => parentPort?.postMessage(game(seed)));
} else {
  // A number of parks, or, to look into a fault, the parks themselves: `31,34`.
  const asked = process.argv[2] ?? '200';
  const seeds = asked.includes(',') ? asked.split(',').filter(Boolean).map(Number) : [...Array(Number(asked)).keys()];
  const total = { days: 0, asks: 0, railways: 0, gone: 0, rides: 0, faults: [] };
  const began = Date.now();
  let next = 0;
  const serve = (worker) => new Promise((done, failed) => {
    const hand = () => {
      if (next < seeds.length) {
        worker.postMessage(seeds[next++]);
        return;
      }
      worker.terminate();
      done(undefined);
    };
    worker.on('message', (sum) => {
      for (const key of ['days', 'asks', 'railways', 'gone', 'rides']) total[key] += sum[key];
      total.faults.push(...sum.faults);
      hand();
    });
    worker.on('error', failed);
    hand();
  });
  const count = Math.min(availableParallelism(), seeds.length);
  await Promise.all(Array.from({ length: count }, () => serve(new Worker(new URL(import.meta.url)))));
  console.log(`${total.days} days, ${total.asks} asks, ${total.railways} times rails, ${total.gone} trains gone, ${total.rides} rides on a train`);
  console.log(`${total.faults.length} faults, in ${Math.round((Date.now() - began) / 1000)} s`);
  for (const text of total.faults.slice(0, 30)) console.log(`  ${text}`);
  process.exitCode = total.faults.length ? 1 : 0;
}
