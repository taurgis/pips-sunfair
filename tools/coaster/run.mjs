/**
 * `node tools/coaster/run.mjs [count]`: draws that many strokes on parks that are empty, half full, full and
 * stuffed, and says for each how many became a coaster, how long it took and what the others were told.
 */
import { trackOf } from '../../src/core/coaster/index.js';
import { FILLS, makePark, openTiles } from './parks.mjs';
import { KINDS, stroke } from './strokes.mjs';

const count = Number(process.argv[2] ?? 500);
const each = Math.ceil(count / FILLS.length);
let refused = 0;
for (const [f, fill] of FILLS.entries()) {
  const parks = [1, 2, 3, 4, 5].map((seed) => makePark(seed, fill.rides, fill.things));
  const tiles = parks.map(openTiles);
  const times = [];
  const no = {};
  const byKind = {};
  for (let i = 0; i < each; i++) {
    const kind = KINDS[i % KINDS.length];
    const line = stroke(f * each + i, tiles[i % 5], kind);
    const from = process.cpuUsage();
    const answer = trackOf(line, parks[i % 5]);
    const used = process.cpuUsage(from);
    times.push((used.user + used.system) / 1000);
    if (answer.ok === false) {
      no[answer.why] = (no[answer.why] ?? 0) + 1;
      byKind[kind] = (byKind[kind] ?? 0) + 1;
    }
  }
  times.sort((a, b) => a - b);
  const lost = Object.values(no).reduce((a, b) => a + b, 0);
  refused += lost;
  const at = (part) => times[Math.floor(part * (times.length - 1))].toFixed(0);
  console.log(`${fill.name}: ${each - lost} of ${each} became a coaster; ms median ${at(0.5)}, 95% ${at(0.95)}, worst ${at(1)}`);
  if (lost) console.log('  refused', JSON.stringify(no), JSON.stringify(byKind));
}
console.log(`refused ${refused} of ${each * FILLS.length}`);
