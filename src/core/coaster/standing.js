/**
 * @file What a line is taken for while it is still being drawn: each sign in it stands up as the piece that it asks for, on
 * the spot, long before there is a whole track. A child sees at once that a curl is a looping.
 */
import { length } from './maths.js';
import { LOW, wantedFor } from './marks.js';
import { footOf } from './pieces.js';
import { STEP } from './rules.js';
import { readSigns } from './signs.js';
import { woven } from './weave.js';

/** The line without its signs, for whoever compares it with rails. @param {[number, number][]} line */
export const plainWay = (line) => readSigns(line).way;

/**
 * @param {[number, number][]} line of the finger
 * @returns {import('../../contracts.js').Track[]} short open bits of rail, only to be drawn (`open`)
 */
export function standing(line) {
  const { way, signs } = readSigns(line);
  if (!signs.length || way.length < 2) return [];
  const pieces = wantedFor(signs, 1, 1);
  return signs.map((sign, k) => {
    const piece = pieces[k];
    let i = 1;
    let gone = 0;
    while (i < way.length - 1 && gone < sign.at) {
      gone += length(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
      i++;
    }
    const [a, b] = [way[Math.max(0, i - 6)], way[Math.min(way.length - 1, i + 5)]];
    const far = length(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
    const foot = footOf(piece);
    const n = Math.ceil(foot / STEP) + 6;
    const [mx, my] = way[Math.min(i, way.length - 1)];
    const along = Float64Array.from({ length: n }, (_, q) => (q - 2) * STEP - foot / 2);
    const x = along.map((s) => mx + ux * s);
    const y = along.map((s) => my + uy * s);
    const h = new Float64Array(n).fill(LOW);
    const made = woven({ n, step: STEP, x, y, h, bank: new Float64Array(n), lift: { to: 0 } }, [{ ...piece, at: 2 * STEP }]);
    // the row is no round: its two ends have no neighbour, so they are left out
    const cut = (row) => Float64Array.from(row.slice(1, -1));
    return /** @type {any} */ ({
      open: true, n: made.x.length - 2, step: STEP, length: (made.x.length - 2) * STEP, x: cut(made.x), y: cut(made.y), h: cut(made.h),
      frames: { turn: cut(made.turn), pitch: cut(made.pitch), roll: cut(made.roll) },
    });
  });
}
