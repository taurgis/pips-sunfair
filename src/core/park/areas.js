/** @file An area opens: its rides may come, and its giant wakes and is a ride from then on. */
import { RIDES } from '../../shared/catalog/index.js';
import { gridOf, ridesOf } from './grid.js';
import { layPath } from './paths.js';
import { rideTiles } from './stays.js';
import { wayTo } from './ways.js';

/**
 * @param {import('../../contracts.js').ParkState} draft
 * @param {import('../../contracts.js').World} world
 * @param {import('../../contracts.js').AreaName} area
 * @returns {{ giant: import('../../contracts.js').Ride|null, ways: number[] }}
 */
export function openArea(draft, world, area, at, id) {
  if (!draft.open.includes(area)) draft.open.push(area);
  for (const kind of ridesOf(area)) if (!draft.known.includes(kind)) draft.known.push(kind);
  const lies = world.giants.find((other) => other.area === area);
  const spec = lies && RIDES[lies.kind];
  if (!spec || draft.rides.some((ride) => ride.kind === lies.kind)) return { giant: null, ways: [] };
  const { lot, row, gate, out } = rideTiles(lies.kind, lies.x, lies.y);
  const grid = gridOf(draft, world);
  const net = grid.network();
  const barred = new Set(lot);
  const way = wayTo(grid, net, row, barred) ?? [];
  const ways = [...new Set([...row, ...way])].filter((tile) => grid.walk(tile) && !grid.path[tile]);
  const giant = { id, kind: lies.kind, x: lies.x, y: lies.y, gate, out, opens: at, since: draft.day };
  draft.rides.push(giant);
  for (const tile of ways) layPath(draft.paths, tile, at);
  return { giant, ways };
}
