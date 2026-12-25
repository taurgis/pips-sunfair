/**
 * @file The parks that are measured, one job each: full parks, twelve of a fair's size, and two hundred
 * thrown together with things put down, moved and taken away during the day.
 */
import { planDay } from '../../src/core/day/index.js';
import { changedBefore, measure } from './measure.mjs';
import { makePark } from './parks.mjs';
import { throwPark } from './thrown.mjs';
import { trainPark } from '../train/parks.mjs';

const KINDS = ['plain', 'warm', 'rain'];
const FULL = { icecream: 14, drinks: 14, toilet: 8, bin: 14, bench: 6, tree: 6, shelter: 3 };

export const JOBS = [
  ...KINDS.map((kind) => ({ part: 'full', name: `full park, ${kind}`, kind })),
  ...Array.from({ length: 12 }, (_, seed) => ({ part: 'fairs', name: `fair ${seed}`, seed })),
  ...Array.from({ length: 200 }, (_, seed) => ({ part: 'thrown', name: `thrown ${seed}`, seed })),
  ...Array.from({ length: 60 }, (_, seed) => ({ part: 'trains', name: `train ${seed}`, seed })),
];

const plan = (input) => planDay(input).result();

/** The days of a job, each with the tick from which it differs from the one before. */
function daysOf(job) {
  if (job.part === 'full') return [{ at: 0, input: makePark({ rides: 24, things: FULL, day: 8, kind: job.kind, water: job.kind !== 'warm' }) }];
  if (job.part === 'thrown') return throwPark(job.seed);
  if (job.part === 'trains') return trainPark(job.seed);
  const { seed } = job;
  const things = { icecream: 1 + (seed >> 1), drinks: 1 + (seed >> 2), toilet: 1 + (seed >> 3), bin: seed, bench: 2, tree: 3 };
  return [{ at: 0, input: makePark({ rides: 2 + seed, things, seed, kind: KINDS[seed % 3], water: seed % 2 === 1 }) }];
}

/** Measures one job and gives back what it found. */
export function run(job) {
  const sum = { parks: 0, visitors: 0, looks: 0, near: 0, inside: 0, step: 0, line: 0, changed: 0, closest: 9, examples: /** @type {string[]} */ ([]) };
  let before = null;
  for (const day of daysOf(job)) {
    const now = plan(day.input);
    const name = day.at ? `${job.name} after ${day.at}` : job.name;
    if (before) {
      const list = [];
      sum.changed += changedBefore(before, now, day.at, list);
      if (list.length) sum.examples.push(`${name}: ${list[0]}`);
    }
    const found = measure(now, before ? day.at : 0);
    sum.parks++;
    sum.visitors += now.count;
    for (const key of ['looks', 'near', 'inside', 'step', 'line']) sum[key] += found[key];
    sum.closest = Math.min(sum.closest, found.closest);
    sum.examples.push(...found.examples.slice(0, 3).map((text) => `${name}: ${text}`));
    before = now;
  }
  return sum;
}
