/**
 * @file `node tools/train/hearts.mjs [parks]`: what a train does to a day. So many small parks are played twice, with
 * a train there all day and without it, both with the paths that the train grew. It prints the hearts, the balloons
 * and the rides; it holds nothing to a limit.
 */
import { register } from 'node:module';

register('../../tests/helpers/vite-stubs.mjs', import.meta.url);
const { planDay } = await import('../../src/core/day/index.js');
const { trainPark } = await import('./parks.mjs');

function run(input) {
  const plan = planDay(input).result();
  const troubles = {};
  for (const { need } of plan.troubles) troubles[need] = (troubles[need] ?? 0) + 1;
  let rides = 0;
  for (let n = 0; n < plan.count; n++) rides += plan.visitor(n).legs.filter((leg) => leg.kind === 'ride' || leg.kind === 'train').length;
  return { hearts: plan.score().hearts, troubles, rides, visitors: plan.count };
}

const parks = Number(process.argv[2] ?? 150);
const sum = { parks: 0, more: 0, same: 0, fewer: 0, visitors: 0, hearts: [0, 0], rides: [0, 0] };
const needs = {};
for (let seed = 1; seed <= parks; seed++) {
  const days = trainPark(seed);
  if (days.length < 2) continue;
  const laid = days[1].input;
  const paths = laid.paths.map(([tile, , until]) => /** @type {[number, number, number]} */ ([tile, 0, until]));
  const without = run({ ...laid, paths, trains: [] });
  const withIt = run({ ...laid, paths, trains: laid.trains.map((train) => ({ ...train, opens: 0 })) });
  sum.parks++;
  sum[withIt.hearts > without.hearts ? 'more' : withIt.hearts < without.hearts ? 'fewer' : 'same']++;
  sum.visitors += withIt.visitors;
  [without, withIt].forEach((day, k) => {
    sum.hearts[k] += day.hearts;
    sum.rides[k] += day.rides;
  });
  for (const need of new Set([...Object.keys(without.troubles), ...Object.keys(withIt.troubles)])) {
    needs[need] ??= [0, 0];
    needs[need][0] += without.troubles[need] ?? 0;
    needs[need][1] += withIt.troubles[need] ?? 0;
  }
}
console.log(`${sum.parks} parks, ${sum.visitors} visitors; without a train -> with one`);
console.log(`  hearts ${sum.hearts[0]} -> ${sum.hearts[1]}; parks with more ${sum.more}, as many ${sum.same}, fewer ${sum.fewer}`);
console.log(`  rides ${sum.rides[0]} -> ${sum.rides[1]}`);
for (const [need, [a, b]] of Object.entries(needs)) console.log(`  balloons for ${need}: ${a} -> ${b}`);
