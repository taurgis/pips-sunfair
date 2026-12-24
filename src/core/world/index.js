/**
 * @file The fixed land (contracts.js, `World`): one island with six areas, the roads, the wonders, the lots of
 * the giants and what grows by itself. It is worked out from a few numbers, always the same, and never saved.
 * A test holds it to a fingerprint: ids and tiles may not change once children play.
 */
import { AREAS, GIANTS, GROUNDS, GROWTH, WONDERS } from '../../shared/catalog/index.js';
import { N, TILES, tileOf } from '../../shared/iso.js';
import { rnd, wobble } from './noise.js';

/**
 * Where Pip waits in the morning: beside the avenue, in front of the gate, where the child sees him. It is kept
 * free: nothing is put down on it and nothing grows there. It is paved, so that one sees why.
 */
export const PIP_HOME = tileOf(30, 58);

/** What the ground of each area looks like, in the order of AREAS. */
const LOOKS = ['meadow', 'garden', 'sand', 'forest', 'rock', 'snow'].map((name) => GROUNDS.indexOf(/** @type {any} */ (name)));
const SAND = GROUNDS.indexOf('sand');
const BEACH = AREAS.findIndex((area) => area.name === 'beach');

/** The roads, as rectangles of tiles `[x0, y0, x1, y1]`, ends included. The first is the avenue from the gate. */
const ROADS = [
  [31, 32, 33, 63], [27, 29, 37, 37],
  [18, 55, 46, 56], [18, 47, 19, 56], [45, 44, 46, 56], // meadow
  [5, 33, 27, 34], [37, 33, 54, 34], [31, 14, 32, 29], // garden, to the west, the east and the north
  [12, 34, 13, 50], [12, 47, 19, 48], // forest
  [53, 22, 54, 48], [46, 45, 54, 46], // beach
  [32, 14, 54, 15], [53, 12, 54, 23], [43, 8, 44, 15], // red rocks
  [12, 17, 32, 18], [12, 17, 13, 34], [20, 9, 21, 18], // snow mountain
];
/** The fountain stands in the middle of the square: no road there. */
const FOUNTAIN = [30, 31, 34, 35];

/** Is this tile in the rectangle `[x0, y0, x1, y1]`, the far ends not included? @param {number} x @param {number} y @param {number[]} r */
const within = (x, y, r) => x >= r[0] && y >= r[1] && x < r[2] && y < r[3];

/** @returns {[number, number]} the number of the area of a tile, and of its ground */
function landAt(x, y) {
  let nearest = 1e9;
  let area = 0;
  AREAS.forEach(({ middle }, i) => {
    const dx = (x + 0.5 - middle[0]) * 0.92;
    const dy = y + 0.5 - middle[1];
    const far = Math.sqrt(dx * dx + dy * dy) + wobble(x / 6, y / 6, i) * 7 - (i === 0 ? 2 : 0);
    if (far < nearest) {
      nearest = far;
      area = i;
    }
  });
  const cx = Math.max(0, Math.abs(x + 0.5 - N / 2) - 22);
  const cy = Math.max(0, Math.abs(y + 0.5 - N / 2) - 22);
  const bay = area === BEACH && x > 40 ? 2.6 : 0;
  const edge = 9.6 - Math.sqrt(cx * cx + cy * cy) + wobble(x / 4, y / 4, 20) * 1.8 - bay;
  if (edge < 0) return [area, 0];
  return [area, area === BEACH || edge < 1 ? SAND : LOOKS[area]];
}

/** What grows by itself on a tile of this area, or null. */
function growth(x, y, area, ground) {
  const { thick, kinds } = GROWTH[area];
  if (rnd(x, y, 7) > thick * (0.45 + 1.5 * Math.max(0, wobble(x / 5, y / 5, 33) + 0.5))) return null;
  let left = rnd(x, y, 8) * kinds.reduce((sum, [, often]) => sum + Number(often), 0);
  let [kind] = kinds[0];
  for (const [name, often] of kinds) {
    left -= Number(often);
    if (left <= 0) {
      kind = name;
      break;
    }
  }
  // On the sand at the edge only small things grow.
  if (ground === SAND && area !== BEACH) kind = rnd(x, y, 11) < 0.3 ? 'rock' : 'tulip';
  return { kind: String(kind), x: x + 0.5 + (rnd(x, y, 9) - 0.5) * 0.4, y: y + 0.5 + (rnd(x, y, 10) - 0.5) * 0.4 };
}

function build(name) {
  const ground = new Uint8Array(TILES);
  const area = new Uint8Array(TILES);
  const road = new Uint8Array(TILES);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) [area[tileOf(x, y)], ground[tileOf(x, y)]] = landAt(x, y);
  }
  for (const [x0, y0, x1, y1] of ROADS) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (within(x, y, FOUNTAIN)) continue;
        road[tileOf(x, y)] = 1;
        ground[tileOf(x, y)] ||= SAND;
      }
    }
  }
  const lots = [...WONDERS.map((wonder) => wonder.lot), ...GIANTS.map((g) => [g.x, g.y, g.x + g.w, g.y + g.h])];
  // A giant and the path in front of her are on land, also where the wobble of the coast would say otherwise.
  for (const giant of GIANTS) {
    for (let y = giant.y; y <= giant.y + giant.h; y++) {
      for (let x = giant.x; x < giant.x + giant.w; x++) ground[tileOf(x, y)] ||= SAND;
    }
  }
  const wild = new Map();
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const tile = tileOf(x, y);
      if (road[tile] || tile === PIP_HOME || !ground[tile] || lots.some((lot) => within(x, y, lot))) continue;
      const grows = growth(x, y, area[tile], ground[tile]);
      if (grows) wild.set(tile, grows);
    }
  }
  return {
    name, ground, area, road, wild,
    gates: [tileOf(31, 63), tileOf(32, 63), tileOf(33, 63)],
    areas: AREAS.map((a) => ({ ...a, middle: /** @type {[number, number]} */ ([...a.middle]) })),
    wonders: WONDERS.map(({ kind, x, y }) => ({ kind, x, y })),
    giants: GIANTS.map(({ kind, area: of, x, y }) => ({ kind, area: of, x, y })),
  };
}

const made = new Map();

/**
 * @param {import('../../contracts.js').IslandName} name
 * @returns {import('../../contracts.js').World} the land of that island. It is shared: nobody changes it.
 */
export function worldOf(name) {
  if (!made.has(name)) made.set(name, build(name));
  return made.get(name);
}
