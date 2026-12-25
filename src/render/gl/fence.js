/**
 * @file The fence of a turned ride. A shape has too few triangles for thin posts and rails, so a picture of another side
 * draws them from the shared piece (`fence-piece`), where the runs of the ride's shape say: as sharp as the baked ones.
 */
import { turnDir } from '../../shared/catalog/facing.js';
import { FENCE_POSTS } from '../../shared/shape.js';
import { poseOf } from './live-poses.js';

/** The model of the piece: its shapes `post` and `rail`, one tile of the two rails along +z. */
export const PIECE = 'fence-piece';

/**
 * The pose of one piece into the pose texture of a drawing, stretched along its own +z: a tile of rails as long as its
 * run. @param {Float32Array} poses @param {number} at
 */
export function posePiece(poses, at, { x, y, turn, stretch, up = 0 }, height = 0) {
  poseOf(poses, at, { turn, pitch: 0, roll: 0, x, y, height: height + up });
  for (const k of [2, 6, 10]) poses[at + k] *= stretch;
}

/**
 * The posts and rails of these runs, turned `face` quarters about the middle of the ride.
 * @param {number[][]} runs each [x, y, turn, length] as the shape holds it, and `up` for one above the ground
 * @returns {{ name: 'post'|'rail', x: number, y: number, up: number, turn: number, stretch: number }[]}
 */
export function piecesOf(runs, face) {
  return runs.flatMap(([x0, y0, turn, length, up = 0]) => {
    const [x, y] = turnDir([x0, y0], face);
    const [dx, dy] = turnDir([Math.sin(turn * 2 * Math.PI), Math.cos(turn * 2 * Math.PI)], face);
    const way = turn + face / 4;
    const posts = Math.max(1, Math.round(length / FENCE_POSTS));
    return [
      { name: /** @type {const} */ ('rail'), x, y, up, turn: way, stretch: length },
      ...Array.from({ length: posts + 1 }, (_, i) => {
        const along = (length * i) / posts;
        return { name: /** @type {const} */ ('post'), x: x + dx * along, y: y + dy * along, up, turn: way, stretch: 1 };
      }),
    ];
  });
}
