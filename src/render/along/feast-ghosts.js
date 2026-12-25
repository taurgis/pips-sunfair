/**
 * @file The ghosts of an evening, in the ride. In the park they are little pictures that float up over the screen; from
 * a seat that would be a sticker on the glass, which lies over Pip and turns with the head. Here they are things of the
 * park: a few float round the pumpkins, over the heads, each in a slow circle that it faces along, bobbing, its hem
 * waving. None where the ride goes. Pure.
 */

// A corner as `Painter.lines` takes it: place, an offset that stays zero, colour, and no direction: it shines.
const SIDES = 10;
/** Its outline from the hem to the crown: how wide and how high, in tiles. */
const OUTLINE = [[0.17, 0], [0.165, 0.14], [0.155, 0.24], [0.125, 0.33], [0.07, 0.39], [0, 0.41]];
const BODY = [0.93, 0.93, 1];
const SHADE = [0.82, 0.82, 0.96];
const EYE = [0.14, 0.14, 0.3];
const CHEEK = [1, 0.62, 0.72];
/** So many at most, and no two nearer than this to each other. */
const MOST = 14;
const APART = 5;

/**
 * Where ghosts may float: round some of the places where a feast has put something on the ground.
 * @param {number[][]} places [x, height, y] of those @param {{ meets: Function }|null} room of the way that is ridden
 */
export function hauntsOf(places, room) {
  const out = /** @type {{ x: number, h: number, y: number, phase: number }[]} */ ([]);
  for (const [x, , y] of places) {
    if (out.length === MOST) break;
    if (out.some((one) => Math.hypot(x - one.x, y - one.y) < APART)) continue;
    const phase = ((Math.round(x * 8) * 37 + Math.round(y * 8) * 91) % 628) / 100;
    const h = 1.5 + (phase % 1) * 0.9;
    // Its circle and its bobbing stay clear of the ride.
    if (room?.meets(x, h, y, 0.8, -0.25, 0.65)) continue;
    out.push({ x, h, y, phase });
  }
  return out;
}

/**
 * The triangles of all of them at this second. @param {ReturnType<typeof hauntsOf>} haunts @param {number} seconds
 */
export function ghostMesh(haunts, seconds) {
  const out = [];
  for (const { x, h, y, phase } of haunts) {
    // Round in half a minute or so, and up and down more quickly.
    const round = phase + seconds * 0.22;
    const at = [x + Math.cos(round) * 0.55, h + Math.sin(seconds * 1.3 + phase) * 0.12, y + Math.sin(round) * 0.55];
    const ahead = [-Math.sin(round), Math.cos(round)];
    const side = [-ahead[1], ahead[0]];
    const corner = (p, colour) => out.push(p[0], p[1], p[2], 0, 0, 0, colour[0], colour[1], colour[2], 0, 0, 0);
    /** A point of its skin: `k` of the way round from its face, ring `i` of the outline. */
    const skin = (k, i) => {
      const a = (k / SIDES) * Math.PI * 2;
      const [wide, up] = OUTLINE[i];
      // The hem waves, and trails behind as it goes.
      const wave = i === 0 ? Math.sin(seconds * 3.1 + phase + k * 1.9) * 0.035 - 0.02 * (1 - Math.cos(a)) : 0;
      const forth = Math.cos(a) * wide - (i === 0 ? 0.035 : 0);
      const aside = Math.sin(a) * wide;
      return [at[0] + ahead[0] * forth + side[0] * aside, at[1] + up + wave, at[2] + ahead[1] * forth + side[1] * aside];
    };
    for (let k = 0; k < SIDES; k++) {
      const colour = k % 2 ? BODY : SHADE;
      for (let i = 0; i + 1 < OUTLINE.length; i++) {
        for (const [dk, di] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) corner(skin(k + dk, i + di), i < 1 ? colour : BODY);
      }
    }
    /** A small four-cornered spot on its face, a hair before the skin. */
    const spot = (aside, up, half, tall, colour) => {
      const forth = Math.sqrt(Math.max(0, 0.16 * 0.16 - aside * aside)) + 0.012;
      const p = (dx, dy) => [at[0] + ahead[0] * forth + side[0] * (aside + dx), at[1] + up + dy, at[2] + ahead[1] * forth + side[1] * (aside + dx)];
      for (const c of [p(-half, 0), p(0, -tall), p(half, 0), p(-half, 0), p(half, 0), p(0, tall)]) corner(c, colour);
    };
    for (const hand of [-1, 1]) {
      spot(hand * 0.055, 0.26, 0.022, 0.034, EYE);
      spot(hand * 0.098, 0.19, 0.022, 0.012, CHEEK);
    }
    spot(0, 0.165, 0.02, 0.022, EYE);
  }
  return Float32Array.from(out);
}
