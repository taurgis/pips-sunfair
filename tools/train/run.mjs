/**
 * @file `node tools/train/run.mjs [count]`: lays rails along so many strokes of a program child, on empty, half full and
 * full islands, and holds every railway to the rules of the sheet. Exits with 1 when one of them breaks a rule.
 */
import { register } from 'node:module';

register('../../tests/helpers/vite-stubs.mjs', import.meta.url);
const { RIDES, one } = await import('./strokes.mjs');

const count = Number(process.argv[2] ?? 2000);
const given = new Map(RIDES.map((rides) => [rides, { tried: 0, made: 0, loops: 0 }]));
const faults = [];
const began = performance.now();
for (let k = 0; k < count; k++) {
  const { rides, made, broken } = one(k);
  const row = given.get(rides);
  row.tried++;
  if (made.ok) row.made++;
  if (made.ok && made.closed) row.loops++;
  if (broken) faults.push(`stroke ${k}: ${broken}`);
}
for (const [rides, { tried, made, loops }] of given) {
  console.log(`${String(rides).padStart(2)} rides: ${made} of ${tried} strokes gave rails (${Math.round((100 * made) / tried)}%), ${loops} of them a loop`);
}
console.log(`${count} strokes in ${Math.round((performance.now() - began) / 1000)} s, ${faults.length} railways break a rule`);
for (const fault of faults.slice(0, 20)) console.log(`  ${fault}`);
process.exitCode = faults.length ? 1 : 0;
