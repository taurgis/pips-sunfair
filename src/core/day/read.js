/** @file The calls of a `DayPlan` on the packed day, the same in the worker and on the page. */
import { ANIMALS } from '../../shared/animals.js';
import { createAnswers } from './answer.js';
import { balloonsOf } from './balloons.js';
import { firstDay } from './needs.js';
import { T } from './constants.js';
import { createReader } from './where.js';
import { BODY, KINDS, LEG, MOODS, WHYS } from './words.js';

function legOf(data, i) {
  const row = i * LEG;
  const table = data.legs;
  /** @type {import('../../contracts.js').Leg} */
  const leg = { kind: /** @type {any} */ (KINDS[table[row]]), from: table[row + 1], to: table[row + 2] };
  if (table[row + 3] >= 0) leg.why = /** @type {any} */ (WHYS[table[row + 3]]);
  if (table[row + 4] >= 0) leg.at = table[row + 4];
  if (table[row + 5] >= 0) leg.round = table[row + 5];
  if (table[row + 6] >= 0) leg.place = table[row + 6];
  if (table[row + 10]) leg.cells = data.cells.subarray(table[row + 9], table[row + 9] + table[row + 10]);
  if (table[row + 12]) {
    leg.steps = [];
    for (let s = table[row + 11]; s < table[row + 11] + table[row + 12]; s++) leg.steps.push([data.steps[s * 2], data.steps[s * 2 + 1]]);
  }
  return leg;
}

function body(data, n) {
  const row = n * BODY;
  const legs = [];
  for (let i = data.table[row + 4]; i < data.table[row + 4] + data.table[row + 5]; i++) legs.push(legOf(data, i));
  return { animal: /** @type {import('../../contracts.js').Animal} */ (ANIMALS[data.table[row]]), legs };
}

/** @returns {import('../../contracts.js').DayPlan & { packed: any }} */
export function readPlan(data) {
  const { input, count, table, troubles } = data;
  const where = createReader(data);
  const friends = data.friends.map((at, n) => ({ n, at, ...body(data, count + n) }));
  const missed = (n) => MOODS.filter((need, bit) => table[n * BODY + 8] & (1 << bit));
  const stands = new Map(data.stands);
  const lies = new Map(data.lies);
  const late = new Map(data.late);
  const trains = new Map(data.trains);
  const whole = /** @type {[number, number]} */ ([0, T]);
  const guests = new Map(data.guests);
  /** @type {import('../../contracts.js').DayPlan & { packed: any }} */
  const plan = {
    packed: data,
    stands: (id) => stands.get(id) ?? whole,
    lies: (tile) => [late.get(tile) ?? input.paths.find(([at]) => at === tile)?.[1] ?? 0, lies.get(tile) ?? T],
    input,
    count,
    friends,
    passers: data.passers.length,
    passerAt: (n, t, out) => (n >= 0 && n < data.passers.length ? where(count + friends.length + 1 + n, t, out) : null),
    visitor(n) {
      const row = n * BODY;
      return /** @type {any} */ ({
        n, ...body(data, n), look: table[row + 1], party: table[row + 2], umbrella: table[row + 3] === 1, missed: missed(n), book: data.books[n],
        ...(guests.has(n) ? { guest: guests.get(n) } : {}),
      });
    },
    where: (n, t, out) => (n >= 0 && n < count ? where(n, t, out) : null),
    friendAt: (n, t, out) => (n >= 0 && n < friends.length ? where(count + n, t, out) : null),
    pip: (t, out) => where(count + friends.length, t, out),
    train: (id) => trains.get(id) ?? null,
    rounds: (ride) => data.rounds.filter((round) => round.ride === ride).sort((a, b) => a.from - b.from),
    troubles,
    balloons: (most) => balloonsOf(plan, data.visitors, most, firstDay(input)),
    answer: (balloon, since) => createAnswers(plan)(balloon, since),
    litter: data.litter,
    score() {
      const sad = new Set(troubles.map((trouble) => trouble.visitor));
      const happy = data.rode.filter((n) => !sad.has(n)).length;
      return { visitors: data.visitors, rode: data.rode.length, happy, hearts: data.rode.length + 2 * happy, wishes: [] };
    },
  };
  return plan;
}
