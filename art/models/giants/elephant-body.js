/**
 * @file The body of the giant elephant in any pose, from the first pixel park (docs/reference/park/bake/).
 * What it does was looked up first:
 * - It mostly sleeps standing: eyes closed, head low, ears flopped forward and still, the end of the trunk on the ground.
 *   (elephantvoices.org ethogram "resting"; Gravett and others 2017, PMC5382951)
 * - It breathes about ten times a minute standing, four or five when lying or very calm. (sanparks.org, Kruger, biology)
 * - It yawns when it gets up: the mouth opens slowly, stays open for a moment and snaps shut, about six seconds in all.
 *   (Rossman and others 2017, PMC5328991) They say nothing about the trunk. Ours goes up, so that you can see the mouth.
 */
import * as THREE from 'three';
import { INK, ball, both, cyl, group, mesh, nub, tube } from '../../kit/index.js';
import { POSE, TRUNK } from './elephant-poses.js';

const SKIN = '#a9b7cc',
  FOLD = '#8595ae',
  PALE = '#bfcadb',
  PINK = '#ffb9c6',
  NAIL = '#fff3dc',
  CLOTH = '#ff8f7d',
  GOLD = '#ffd23e';
const B = (c, r, col, x = {}) => ball(c, r, col, { seg: [20, 14], ...x });
const lerp = (a, b, u) => a + (b - a) * u;
const mix = (P, Q, u) => P.map((p, i) => p.map((v, k) => lerp(v, Q[i][k], u)));
/** A fold in the skin: a thin dark line over a round shape. */
const fold = (path, r = 0.013) =>
  tube({ path, steps: 14, ring: 5, radius: (t) => r * (0.35 + Math.sin(t * Math.PI) * 0.9), color: (t, th, c) => c.set(FOLD) });
const hoop = (rx, rz, y, x, z, a0, a1, r) =>
  fold(
    Array.from({ length: 7 }, (_, i) => {
      const a = lerp(a0, a1, i / 6);
      return [x + Math.sin(a) * rx, y - Math.sin((i / 6) * Math.PI) * 0.025, z + Math.cos(a) * rz];
    }),
    r,
  );
function build(q) {
  const g = group();
  const b = (q.breath - 0.3) * 0.045; // the flanks go out and in, the back hardly moves
  const legs = both((s) =>
    both((e) => {
      const x = 0.4 * s,
        z = -0.2 + 0.5 * e;
      return [
        cyl(0.2, 0.235, 0.62, SKIN, [x, 0.31, z], 18),
        ...[-0.5, 0, 0.5].map((a) => nub([x + Math.sin(a + 0.15 * s) * 0.215, 0.05, z + Math.cos(a) * 0.215], [0.055, 0.05, 0.035], NAIL)),
        hoop(0.212, 0.212, 0.36, x, z, -1.1, 1.3, 0.012),
        hoop(0.208, 0.208, 0.43, x, z, -0.8, 1.1, 0.012),
        hoop(0.224, 0.224, 0.17, x, z, -0.7, 0.9, 0.01),
      ];
    }),
  );
  const side = (z, y0, y1, k) =>
    both((s) =>
      fold(
        Array.from({ length: 6 }, (_, i) => {
          const y = lerp(y0, y1, i / 5),
            v = (y - 0.95) / 0.68,
            w = (z + 0.2) / 0.85;
          const r = Math.sqrt(Math.max(0, 1 - v * v - w * w));
          return [s * (0.72 + b) * r * 1.005, y, z + Math.sin(i) * k];
        }),
        0.012,
      ),
    );
  g.add(
    mesh([
      ...legs,
      B([0, 0.95, -0.2], [0.72 + b, 0.68 + b * 0.35, 0.85 + b * 0.5], SKIN),
      B([0, 0.72, -0.2], [0.6 + b, 0.5 + b * 0.5, 0.74], PALE),
      ...side(-0.62, 1.2, 0.62, 0.03),
      ...side(-0.42, 0.98, 0.52, 0.02),
      ...side(0.12, 0.95, 0.5, 0.02),
      ...side(0.24, 1.12, 0.7, 0.03),
      B([0, 1.5, -0.25], [0.5, 0.13 + b * 0.35, 0.5], CLOTH),
      ...Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        return nub([Math.sin(a) * 0.5, 1.49 + b * 0.35, -0.25 + Math.cos(a) * 0.5], [0.045, 0.06, 0.045], GOLD);
      }),
      tube({
        path: [
          [0, 1.05, -1.0],
          [0.05, 0.85, -1.14],
          [0.03, 0.6, -1.14],
        ],
        steps: 8,
        ring: 7,
        radius: (t) => 0.05 - t * 0.022,
        color: (t, th, c) => c.set(SKIN),
      }),
      nub([0.03, 0.52, -1.14], [0.05, 0.1, 0.05], FOLD),
    ]),
  );
  // ---- the head ----
  const head = group();
  head.position.set(0, 1.45 - Math.max(0, q.droop) * 0.13, 0.7 + Math.max(0, q.droop) * 0.03);
  head.rotation.x = q.droop * 0.36;
  const bits = [
    B([0, 0, 0], [0.5, 0.48, 0.45], SKIN),
    B([0, 0.16, -0.03], [0.44, 0.38, 0.4], SKIN),
    ...both((s) => nub([0.33 * s, -0.1, 0.3], [0.1, 0.07, 0.05], PINK)),
    ...[0.2, 0.28].map((y) =>
      fold(
        [
          [-0.13, y, 0.415 - (y - 0.2) * 0.4],
          [0, y + 0.025, 0.43 - (y - 0.2) * 0.4],
          [0.13, y, 0.415 - (y - 0.2) * 0.4],
        ],
        0.011,
      ),
    ),
  ];
  for (const s of [1, -1]) {
    const [x, y, z] = [0.24 * s, 0.1, 0.385];
    if (q.lid < 1)
      bits.push(nub([x, y, z], [0.058, 0.07, 0.036], INK), nub([x + 0.016, y + 0.026, z + 0.03], [0.018, 0.02, 0.01], '#ffffff'));
    if (q.lid >= 1)
      bits.push(
        tube({
          path: [
            [x - 0.068, y + 0.012, z + 0.018],
            [x - 0.036, y - 0.024, z + 0.038],
            [x + 0.036, y - 0.024, z + 0.038],
            [x + 0.068, y + 0.012, z + 0.018],
          ],
          steps: 8,
          ring: 5,
          radius: () => 0.013,
          color: (t, th, c) => c.set(INK),
        }),
      );
    else if (q.lid > 0) bits.push(nub([x, y + 0.078 - q.lid * 0.05, z + 0.012], [0.075, 0.062, 0.042], SKIN));
    bits.push(
      fold(
        [
          [x - 0.06, y - 0.1, z + 0.005],
          [x, y - 0.115, z + 0.012],
          [x + 0.06, y - 0.1, z + 0.005],
        ],
        0.009,
      ),
    );
  }
  const j = Math.max(0, q.jaw);
  bits.push(nub([0, -0.36 - j * 0.2, 0.2 + j * 0.02], [0.17, 0.1, 0.2], PALE));
  if (j > 0.05)
    bits.push(
      nub([0, -0.27 - j * 0.07, 0.3], [0.17, 0.03 + j * 0.15, 0.14], '#c9485f'),
      nub([0, -0.33 - j * 0.13, 0.36], [0.09, 0.03 + j * 0.02, 0.1], '#ff9db0'),
    );
  bits.push(
    ...both((s) =>
      tube({
        path: [
          [0.19 * s, -0.2, 0.32],
          [0.23 * s, -0.33, 0.46],
          [0.22 * s, -0.33, 0.6],
        ],
        steps: 8,
        ring: 8,
        radius: (t) => 0.05 - t * 0.03,
        color: (t, th, c) => c.set(NAIL),
      }),
    ),
  );
  head.add(mesh(bits));
  for (const s of [1, -1]) {
    const e = mesh([
      B([0.3 * s, -0.02, 0], [0.36, 0.42, 0.055], SKIN),
      B([0.24 * s, -0.26, 0], [0.25, 0.27, 0.05], SKIN),
      nub([0.29 * s, -0.03, 0.036], [0.26, 0.31, 0.035], PINK),
      nub([0.23 * s, -0.24, 0.032], [0.17, 0.19, 0.035], PINK),
      ...[-0.12, 0.05, 0.2].map((y) =>
        tube({
          path: [
            [0.06 * s, y * 0.5, 0.055],
            [0.26 * s, y * 0.9, 0.082],
            [0.44 * s, y * 1.2, 0.06],
          ],
          steps: 6,
          ring: 4,
          radius: () => 0.009,
          color: (t, th, c) => c.set('#e88fa2'),
        }),
      ),
    ]);
    e.position.set(0.36 * s, 0.13, -0.02);
    e.rotation.set(0, -s * q.ear, -s * q.earDown);
    head.add(e);
  }
  g.add(head);
  // ---- the trunk hangs from the head, but its own way ----
  head.updateMatrix();
  const o = new THREE.Vector3(0, -0.06, 0.36).applyMatrix4(head.matrix);
  const [f, to, u] = q.trunk;
  const path = mix(TRUNK[f], TRUNK[to], u).map(([x, y, z], i) => [x + q.sway * i * 0.17, y, z]);
  const t = mesh([
    tube({
      path,
      steps: 44,
      ring: 12,
      radius: (k) => 0.165 - k * 0.085,
      color: (k, th, c) => c.set(k > 0.1 && k < 0.96 && Math.floor(k * 44) % 4 === 0 ? FOLD : SKIN),
    }),
    nub(path[5], [0.075, 0.075, 0.075], PINK),
  ]);
  t.position.copy(o);
  g.add(t);
  return g;
}
/** One body in the pose with these values; what is left out is the pose of standing still. */
export const elephantBody = (pose = {}) => build({ ...POSE, ...pose });
