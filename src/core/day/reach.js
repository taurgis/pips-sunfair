/**
 * @file What something reaches, as tiles where animals walk: from where they still go to a stall or a bench, and past where a
 * bin takes their paper. It goes by the numbers of the day itself, so what a child sees lit up is what will be so.
 * It says how far, not how busy: a stall that is near can still have too long a line.
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N, TILES } from '../../shared/iso.js';
import { frontOf, rideTiles, yardTiles } from '../park/stays.js';
import { createBench } from './benches.js';
import { T } from './constants.js';
import { createFields } from './fields.js';
import { createGround } from './ground.js';
import { firstDay } from './needs.js';
import { BENCH_REACH, FIRST_DAY_PATIENCE, PATIENCE } from './rules.js';
import { createStall } from './stalls.js';

/** What a kind is near enough for: the need that a stall serves, `sit` for a bench, `paper` for a bin. Null for all else. */
export function reachesFor(kind) {
  const spec = THINGS[kind];
  if (kind === 'bench') return 'sit';
  return spec?.serves ?? (spec?.helps?.includes('paper') ? 'paper' : null);
}

const there = (stay, t) => t >= stay.opens && t < (stay.until ?? T);

/**
 * @param {import('../../contracts.js').DayInput} input @param {import('../../contracts.js').World} world
 * @returns {(thing: import('../../contracts.js').Thing, t: number, ways?: number[]) => Uint8Array} what this thing reaches at
 * tick t: 1 for a tile where animals walk or wait, 2 for one that is only near enough. `ways`: path that grows along with it
 */
export function createReach(input, world) {
  const steps = (firstDay(input) ? FIRST_DAY_PATIENCE : PATIENCE).reach;
  const own = createGround(input, world);

  /** Where one waits beside the paths at tick t: the yards of the rides and the places before the stalls, each with the path tile it leaves by. */
  const waits = (thing, t) => [
    ...input.rides.filter((ride) => RIDES[ride.kind] && there(ride, t))
      .map((ride) => ({ tiles: yardTiles(ride), all: rideTiles(ride).lot, out: rideTiles(ride).out })),
    ...input.things.filter((stall) => stall.id !== thing.id && there(stall, t)).concat(thing).filter((stall) => THINGS[stall.kind]?.friend).map((stall) => {
      const { outCell } = createStall(stall, THINGS[stall.kind]);
      const front = stall.front ?? frontOf(stall.tile, stall.face);
      return { tiles: [front], all: [front], out: outCell >> 2 };
    }),
  ];

  /** As the crow flies, from the middle of the tile. */
  function round(ground, thing, t) {
    const out = new Uint8Array(TILES);
    const far = THINGS[thing.kind].reach ?? 2;
    const [u, v] = [thing.tile % N, Math.floor(thing.tile / N)];
    for (let y = Math.max(0, v - far); y <= Math.min(N - 1, v + far); y++) {
      for (let x = Math.max(0, u - far); x <= Math.min(N - 1, u + far); x++) {
        if ((x - u) * (x - u) + (y - v) * (y - v) <= far * far) out[y * N + x] = ground.open(y * N + x, t) ? 1 : 2;
      }
    }
    for (const { tiles } of waits(thing, t)) for (const tile of tiles) if (out[tile]) out[tile] = 1;
    return out;
  }

  /** Over the paths, from every quarter of the tile. */
  function walk(ground, thing, t) {
    const out = new Uint8Array(TILES);
    const sit = reachesFor(thing.kind) === 'sit';
    const cells = sit ? createBench(thing).seats.map((seat) => seat.cell) : [createStall(thing, THINGS[thing.kind]).inCell];
    const field = createFields(ground).near(cells, t, -1);
    const far = sit ? BENCH_REACH : steps;
    for (let tile = 0; tile < TILES; tile++) {
      const c = tile * 4;
      if (field[c] <= far && field[c + 1] <= far && field[c + 2] <= far && field[c + 3] <= far) out[tile] = 1;
    }
    for (const { tiles, all, out: from } of waits(thing, t)) {
      if (!out[from]) continue;
      for (const tile of all) if (tile >= 0) out[tile] ||= 2;
      for (const tile of tiles) if (tile >= 0) out[tile] = 1;
    }
    return out;
  }

  return (thing, t, ways = []) => {
    const grown = ways.map((tile) => /** @type {[number, number, number]} */ ([tile, 0, T]));
    const ground = grown.length ? createGround({ ...input, paths: [...input.paths, ...grown] }, world) : own;
    return (reachesFor(thing.kind) === 'paper' ? round : walk)(ground, thing, t);
  };
}
