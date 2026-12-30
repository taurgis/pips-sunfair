/**
 * @file `npm run days -- weeks`: the own park played day after day by three children (docs/plan.md, D2). One helps
 * every day, one puts down what the cart brings and never helps, one builds on the first day and then only watches.
 * It prints the evening on which the flower garden opens, and over sixty days when there is nothing left to help:
 * a morning on which no balloon hangs before the child has done anything. That number is what version 2 has to better.
 */
import { createPark, newState } from '../../src/core/park/index.js';
import { RIDES } from '../../src/shared/catalog/index.js';
import { N } from '../../src/shared/iso.js';
import { FIX, TRIES, dayOf } from './player.mjs';

/** Where the rides go: the meadow by the gate, then the garden behind it and to its sides. */
const MIDDLES = [[32, 52], [26, 50], [38, 50], [32, 44], [32, 38], [24, 33], [40, 33], [31, 24], [20, 33], [46, 33]];
const ROUND = [0, 3, 6, 9, 12].flatMap((far) => (far
  ? [[-far, 0], [0, far], [far, 0], [0, -far], [-far, far], [far, far], [-far, -far], [far, -far]] : [[0, 0]]));
/** The stall or thing that a new need asks for, from its day on. */
const NEW = { 1: 'icecream', 2: 'chips', 3: 'drinks', 4: 'bin', 5: 'parasol', 6: 'toilet' };
const KINDS_OF_DAY = ['plain', 'warm', 'plain', 'rain'];

export const CHILDREN = {
  helps: { build: true, help: true },
  builds: { build: true, help: false },
  watches: { build: false, help: false },
};

/** The nearest free place near one of the middles. @returns {boolean} whether it stands */
function put(park, what, from = 0) {
  for (let m = 0; m < MIDDLES.length; m++) {
    const [mx, my] = MIDDLES[(from + m) % MIDDLES.length];
    for (const [dx, dy] of ROUND) if (park.ask({ ...what, x: mx + dx, y: my + dy }, 0).ok) return true;
  }
  return false;
}

/** A round of rails, as a finger draws one, somewhere on the open land. */
function coaster(park) {
  /* A few places: what has no room there has none today. */
  for (const [x, y] of MIDDLES) {
    for (const [dx, dy] of ROUND.slice(0, 5)) {
      const line = Array.from({ length: 33 }, (_, i) => {
        const turn = (i / 32) * Math.PI * 2;
        return /** @type {[number, number]} */ ([Math.max(1, Math.min(N - 2, x + dx + Math.sin(turn) * 5)), y + dy - Math.cos(turn) * 3.5]);
      });
      if (park.ask({ do: 'track', line }, 0).ok) return true;
    }
  }
  return false;
}

/**
 * What a child that helps does: it looks at each balloon that hangs, puts the right thing there, and keeps it when
 * fewer miss that. @returns {ReturnType<typeof dayOf>} the day as it is then
 */
function answer(park, kind, day, now) {
  for (const balloon of now.plan.balloons(3)) {
    let fixed = false;
    for (const thing of FIX[balloon.need] ?? []) {
      for (const [dx, dy] of TRIES.slice(0, 3)) {
        if (!park.ask({ do: 'thing', kind: thing, x: Math.floor(balloon.x) + dx, y: Math.floor(balloon.y) + dy }, 0).ok) continue;
        const then = dayOf(park, kind, day);
        fixed = then.missed(balloon.need) < now.missed(balloon.need);
        if (fixed) now = then;
        else park.undo();
        break;
      }
      if (fixed) break;
    }
  }
  return now;
}

/** What the cart brought, and what came as a gift, is put down. */
function fill(park) {
  const { state } = park;
  const there = (kind) => park.state.rides.some((ride) => ride.kind === kind && ride.until === undefined);
  for (const kind of state.known) if (RIDES[kind]?.once && !there(kind)) put(park, { do: 'ride', kind }, 2);
  if (state.known.includes('coaster') && !there('coaster')) coaster(park);
  const kinds = state.known.filter((kind) => RIDES[kind] && !RIDES[kind].once && !RIDES[kind].giant && kind !== 'coaster');
  /* Until the cart is empty, or nothing of any kind goes anywhere: the island is full. */
  for (let failed = 0; park.state.cart > 0 && failed < kinds.length;) {
    const count = park.state.rides.length;
    if (put(park, { do: 'ride', kind: kinds[(count + failed) % kinds.length] }, Math.floor(count / 3))) failed = 0;
    else failed++;
  }
}

/**
 * @param {keyof typeof CHILDREN} who @param {number} days
 * @returns {{ day: number, kind: string, rides: number, visitors: number, happy: number, before: number,
 *   brought: number, balloons: number, hearts: number, total: number, opened: string|null }[]}
 */
export function weeks(who, days, onRow = () => {}) {
  const child = CHILDREN[who];
  const park = createPark(newState('home'));
  const rows = [];
  let kind = /** @type {import('../../src/contracts.js').DayKind} */ ('plain');
  for (let n = 0; n < days; n++) {
    const { day } = park.state;
    /* How the park does this morning, before anything is done. */
    const left = dayOf(park, kind, day);
    const balloons = day === 1 ? 1 : left.plan.balloons(3).length;
    const before = Math.round(left.glad * 100);
    let alone = null;
    if (day === 1) {
      for (const ride of ['carousel', 'caterpillar-train', 'teacups']) put(park, { do: 'ride', kind: ride });
      put(park, { do: 'thing', kind: 'icecream' });
    } else {
      if (child.build) fill(park);
      /* The same park without today's help, to tell what the help brings. */
      if (child.help) alone = dayOf(park, kind, day);
      if (child.help && NEW[day]) put(park, { do: 'thing', kind: NEW[day] });
    }
    let end = dayOf(park, kind, day);
    if (child.help) end = answer(park, kind, day, end);
    const brought = alone ? Math.round(end.glad * 100) - Math.round(alone.glad * 100) : 0;
    const score = end.plan.score();
    const said = park.evening(score);
    const opened = said.opens && park.ask({ do: 'open', area: said.opens }, 1199).ok ? said.opens : null;
    const row = {
      day, kind, rides: park.state.rides.filter((ride) => ride.until === undefined).length, visitors: end.plan.count,
      happy: Math.round(end.glad * 100), before, brought, balloons, hearts: said.hearts, total: park.state.hearts, opened,
    };
    rows.push(row);
    onRow(row, end.plan);
    kind = /** @type {any} */ (day + 1 > 5 ? KINDS_OF_DAY[day % KINDS_OF_DAY.length] : 'plain');
    park.morning(kind);
  }
  return rows;
}

/** The first day from which on so many mornings in a row no balloon hangs, or null. */
export function nothingLeft(rows, inARow = 7) {
  for (let i = 1; i + inARow <= rows.length; i++) {
    if (rows.slice(i, i + inARow).every((row) => !row.balloons)) return rows[i].day;
  }
  return null;
}

export function report(days = 60) {
  for (const who of /** @type {(keyof typeof CHILDREN)[]} */ (Object.keys(CHILDREN))) {
    console.log(`\n# The child that ${who}`);
    const rows = weeks(who, who === 'helps' ? days : Math.min(days, 14), (row) => {
      if (row.day > 14 && row.day % 5 && !row.opened) return;
      const size = `${String(row.rides).padStart(2)} rides ${String(row.visitors).padStart(3)} visitors`;
      const head = `day ${String(row.day).padStart(2)} ${row.kind.padEnd(5)} ${size}`;
      const morning = `morning ${row.before} happy, ${row.balloons} balloons`;
      const figures = `${morning}; evening ${row.happy} happy, help +${row.brought}, +${row.hearts} hearts = ${row.total}`;
      console.log(`${head}: ${figures}${row.opened ? `, opens the ${row.opened}` : ''}`);
    });
    const opens = rows.find((row) => row.opened === 'garden');
    console.log(`The flower garden opens on the evening of day ${opens?.day ?? '-'}.`);
    if (who === 'helps') {
      const quiet = rows.filter((row, i) => i && !row.balloons).length;
      const from = nothingLeft(rows) ?? `- (not within ${days} days)`;
      console.log(`Mornings without a balloon: ${quiet} of ${rows.length - 1}. Nothing left to help from day ${from}.`);
    }
  }
}
