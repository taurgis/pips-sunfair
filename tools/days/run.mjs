/**
 * @file `npm run days`: parks played by a program. It puts down rides, then does what a patient child does:
 * looks at the largest balloon, puts the right thing near it, and keeps it when that helps. It prints how
 * many are happy, how long they wait, how often they ride and the hearts of the day. `-- --gifts` also builds
 * with the rides that are a gift, one on an island.
 */
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { planDay } from '../../src/core/day/index.js';
import { createPark, newState } from '../../src/core/park/index.js';
import { rnd } from '../../src/core/day/rnd.js';
import { RIDES } from '../../src/shared/catalog/index.js';

const KINDS = Object.keys(RIDES).filter((kind) => !RIDES[kind].giant && kind !== 'coaster' && (process.argv.includes('--gifts') || !RIDES[kind].once));
/** What helps against what somebody misses. */
const FIX = { hungry: ['icecream', 'chips'], thirsty: ['drinks'], toilet: ['toilet'], paper: ['bin'], hot: ['tree'], wet: ['shelter'], waiting: ['bench'] };
const TRIES = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [3, 3]];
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

function dayOf(park, kind, day) {
  const plan = planDay({ ...park.dayInput(), day, kind }).result();
  const sad = new Set(plan.troubles.map((trouble) => trouble.visitor));
  const missed = (need) => plan.troubles.filter((trouble) => trouble.need === need).length;
  return { plan, glad: plan.count ? 1 - sad.size / plan.count : 0, missed };
}

/** Who missed the same thing near each other: already two are worth a try, as the reference's player has it. */
function heaps(plan) {
  const found = [];
  for (const { need, tile } of plan.troubles) {
    const x = (tile % 64) + 0.5;
    const y = Math.floor(tile / 64) + 0.5;
    let heap = found.find((h) => h.need === need && (h.x / h.count - x) * (h.x / h.count - x) + (h.y / h.count - y) * (h.y / h.count - y) <= 42);
    if (!heap) found.push((heap = { need, x: 0, y: 0, count: 0 }));
    heap.x += x;
    heap.y += y;
    heap.count++;
  }
  for (const heap of found) {
    heap.x /= heap.count;
    heap.y /= heap.count;
  }
  return found.filter((heap) => heap.count > 1).sort((a, b) => b.count - a.count);
}

/** The patient player: at most `most` things, each kept only when the day gets better by it. */
function play(park, kind, day, most) {
  let now = dayOf(park, kind, day);
  const no = new Set();
  const spot = (balloon) => `${balloon.need} ${Math.round(balloon.x / 4)} ${Math.round(balloon.y / 4)}`;
  let put = 0;
  for (let looked = 0; put < most && looked < most * 3; looked++) {
    const balloon = heaps(now.plan).find((b) => FIX[b.need] && !no.has(spot(b)));
    if (!balloon) break;
    const thing = FIX[balloon.need][looked % FIX[balloon.need].length];
    let kept = false;
    for (const [dx, dy] of TRIES) {
      if (!park.ask({ do: 'thing', kind: thing, x: Math.floor(balloon.x) + dx, y: Math.floor(balloon.y) + dy }, 0).ok) continue;
      const then = dayOf(park, kind, day);
      /* While much is still missing, one thing put right brings other wants with it (a drink, then a toilet). */
      if (then.glad >= now.glad - 0.03 && then.missed(balloon.need) < now.missed(balloon.need) - 1) {
        now = then;
        put++;
        kept = true;
        break;
      }
      park.undo();
    }
    if (kept) no.clear();
    else no.add(spot(balloon));
  }
  return { ...now, put };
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

/* One park in a process of its own, as many at a time as there are cores. `npm run days -- 3` plays the fourth alone. */
const asked = process.argv[2];
if (asked !== undefined && asked !== '--gifts') console.log(row(...rows[Number(asked)]));
else {
  const run = promisify(execFile);
  const lines = rows.map(() => null);
  let next = 0;
  let printed = 0;
  const work = async () => {
    while (next < rows.length) {
      const i = next++;
      lines[i] = (await run(process.execPath, [fileURLToPath(import.meta.url), String(i), ...process.argv.slice(2)])).stdout.trimEnd();
      while (lines[printed]) console.log(lines[printed++]);
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, work));
}
