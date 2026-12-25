/**
 * @file `npm run days`: parks played by a program. It puts down rides, then does what a patient child does:
 * looks at the largest balloon, puts the right thing near it, and keeps it when that helps. It prints how
 * many are happy, how long they wait, how often they ride and the hearts of the day. `-- --gifts` also builds
 * with the rides that are a gift, one on an island. At the end: the own park over sixty days (weeks.mjs).
 */
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createPark, newState } from '../../src/core/park/index.js';
import { rnd } from '../../src/core/day/rnd.js';
import { RIDES } from '../../src/shared/catalog/index.js';
import { FIX, play } from './player.mjs';
import { report } from './weeks.mjs';

const KINDS = Object.keys(RIDES).filter((kind) => !RIDES[kind].giant && kind !== 'coaster' && (process.argv.includes('--gifts') || !RIDES[kind].once));
/** Where the rides of a park go: the meadow by the gate, then the garden behind it. */
const MIDDLES = [[32, 52], [32, 46], [32, 38], [31, 32]];
const SIZES = [3, 8, 16, 24];
const DAYS = [['plain', 8], ['warm', 8], ['rain', 8]];

function build(rides, seed) {
  const park = createPark(newState('free'));
  let made = 0;
  for (let i = 0; made < rides && i < rides * 30; i++) {
    const [mx, my] = MIDDLES[Math.min(MIDDLES.length - 1, Math.floor((made * MIDDLES.length) / Math.max(rides, 12)))];
    const spread = (salt) => Math.floor((rnd(seed, i, salt) - 0.5) * 2 * (8 + i / 8));
    /* A gift is on an island only once. */
    const kinds = KINDS.filter((kind) => !RIDES[kind].once || !park.state.rides.some((ride) => ride.kind === kind));
    const answer = park.ask({ do: 'ride', kind: kinds[(seed + made) % kinds.length], x: mx + spread(1), y: my + spread(2) }, 0);
    if (answer.ok) made++;
  }
  return park;
}

/** Ticks in a line, at the middle of all who stood in one; and rides for each visitor. */
function numbers(plan) {
  const waits = [];
  let rides = 0;
  for (let n = 0; n < plan.count; n++) {
    for (const leg of plan.visitor(n).legs) {
      if (leg.kind === 'queue') waits.push(leg.to - leg.from);
      if (leg.kind === 'ride') rides++;
    }
  }
  waits.sort((a, b) => a - b);
  return { wait: waits[waits.length >> 1] ?? 0, rides: plan.count ? rides / plan.count : 0 };
}

function row(rides, kind, day) {
  const park = build(rides, rides);
  const made = park.state.rides.length;
  const end = play(park, kind, day, made * 4 + 8);
  const { wait, rides: each } = numbers(end.plan);
  const left = Object.keys(FIX).map((need) => [need, end.missed(need)]).filter(([, count]) => count);
  const figures = `happy ${Math.round(end.glad * 100)} wait ${wait} rides ${each.toFixed(1)} hearts ${end.plan.score().hearts}`;
  return `${String(made).padStart(2)} rides, ${kind.padEnd(5)}: ${end.plan.count} visitors, ${end.put} things, ${figures}, missed ${left.join(' ')}`;
}

const rows = SIZES.flatMap((rides) => DAYS.map((day) => [rides, ...day]));

/*
 * One park in a process of its own, as many at a time as there are cores, and after them the sixty days of the own
 * park (weeks.mjs). `npm run days -- 3` plays the fourth park alone, `npm run days -- weeks` only the sixty days.
 */
const asked = process.argv[2];
if (asked === 'weeks') report();
else if (asked !== undefined && asked !== '--gifts') console.log(row(...rows[Number(asked)]));
else {
  const run = promisify(execFile);
  const alone = async (...args) => (await run(process.execPath, [fileURLToPath(import.meta.url), ...args])).stdout.trimEnd();
  /* The longest first: the sixty days run beside the parks, and are printed last. */
  const sixty = alone('weeks');
  const lines = rows.map(() => null);
  let next = 0;
  let printed = 0;
  const work = async () => {
    while (next < rows.length) {
      const i = next++;
      lines[i] = await alone(String(i), ...process.argv.slice(2));
      while (lines[printed]) console.log(lines[printed++]);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, work));
  console.log(await sixty);
}
